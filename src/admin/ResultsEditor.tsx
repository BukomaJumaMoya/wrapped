import { useMemo, useState } from 'react';
import { AWARDS, type Act, type Award } from '../content/awards';
import { usePhotos } from '../content/photos';
import { hasOverride, isPlaceholder, resultFor, type AwardResult } from '../content/results';
import aliasesFile from '../content/aliases.json';
import { backend } from '../lib/backend';
import { tallyCsv } from '../lib/nominations';
import * as XLSX from 'xlsx';

interface Row { names: string[]; counts: Record<string, number>; tie: boolean }
const ACTS: { id: Act; label: string }[] = [
  { id: 'act1', label: 'Act one' }, { id: 'act2', label: 'Act two' }, { id: 'hall', label: 'Hall of Fame' }, { id: 'finale', label: 'Finale' }
];
const SLOTS = (a: Award) => (a.format === 'live' ? 4 : 3);
const LABELS = (a: Award) =>
  a.format === 'live' ? ['Option 1', 'Option 2', 'Option 3', 'Option 4']
    : a.format === 'headline' ? ['#1 Winner', '#2', '#3']
      : ['Winner', 'Runner-up', 'Runner-up'];

function fromResult(a: Award, r: AwardResult): Row {
  const names = [r.winner, ...r.nominees.map(n => n.name).filter(n => n !== r.winner)].filter(n => !isPlaceholder(n));
  while (names.length < SLOTS(a)) names.push('');
  return { names: names.slice(0, SLOTS(a)), counts: Object.fromEntries(r.nominees.map(n => [n.name, n.count])), tie: r.tie };
}

function workbookResults(workbook: XLSX.WorkBook): Record<string, AwardResult> {
  const out: Record<string, AwardResult> = {};
  const fullName = workbook.SheetNames.find(name => name.toLowerCase().includes('full ranking'));
  const fullSheet = fullName ? workbook.Sheets[fullName] : undefined;

  if (fullSheet) {
    const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(fullSheet, { header: 1, defval: '' });

    for (let i = 0; i < rows.length; i++) {
      const categoryTitle = String(rows[i]?.[0] ?? '').trim();
      if (!categoryTitle) continue;
      const award = AWARDS.find(a => a.title === categoryTitle || a.formTitle === categoryTitle);
      if (!award) continue;

      const nominees: { name: string; count: number }[] = [];
      for (let j = i + 2; j < rows.length; j++) {
        const row = rows[j];
        const rank = Number(row?.[0]);
        const name = String(row?.[1] ?? '').trim();
        const count = Number(row?.[2]);
        if (!Number.isFinite(rank) || rank < 1 || !name) break;
        if (!Number.isFinite(count)) continue;
        nominees.push({ name, count });
        if (nominees.length >= SLOTS(award)) break;
      }

      if (nominees.length) {
        const tie = nominees.length > 1 && nominees[0].count === nominees[1].count;
        out[award.id] = { winner: nominees[0].name, nominees, tie, photo: null };
      }
    }
  }

  if (Object.keys(out).length) return out;

  const summaryName = workbook.SheetNames.find(name => name.toLowerCase().includes('summary'));
  const summarySheet = summaryName ? workbook.Sheets[summaryName] : undefined;
  if (!summarySheet) return out;

  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(summarySheet, { header: 1, defval: '' });
  for (const row of rows.slice(2)) {
    const categoryTitle = String(row?.[0] ?? '').trim();
    const winner = String(row?.[1] ?? '').trim();
    const winnerVotes = Number(row?.[2]);
    const runnerUp = String(row?.[3] ?? '').trim();
    const runnerVotes = Number(row?.[4]);
    if (!categoryTitle || !winner) continue;
    const award = AWARDS.find(a => a.title === categoryTitle || a.formTitle === categoryTitle);
    if (!award) continue;

    const nominees = [{ name: winner, count: Number.isFinite(winnerVotes) ? winnerVotes : 0 }];
    if (runnerUp) nominees.push({ name: runnerUp, count: Number.isFinite(runnerVotes) ? runnerVotes : 0 });
    out[award.id] = {
      winner,
      nominees,
      tie: nominees.length > 1 && nominees[0].count === nominees[1].count,
      photo: null
    };
  }
  return out;
}

/** Type winners and nominees, or fill them from CSV/XLSX results, then save for the whole app. */
export function ResultsEditor() {
  const { refresh } = usePhotos();
  const [draft, setDraft] = useState<Record<string, Row>>(() => Object.fromEntries(AWARDS.map(a => [a.id, fromResult(a, resultFor(a.id))])));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const saved = AWARDS.filter(a => hasOverride(a.id)).length;
  const filled = AWARDS.filter(a => draft[a.id].names[0].trim()).length;

  const allNames = useMemo(() => {
    const s = new Set<string>();
    for (const r of Object.values(draft)) for (const n of r.names) if (n.trim()) s.add(n.trim());
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [draft]);

  const set = (id: string, i: number, v: string) => {
    setDraft(d => ({ ...d, [id]: { ...d[id], names: d[id].names.map((n, k) => (k === i ? v : n)) } }));
    setDirty(true);
  };

  const clear = (award: Award) => {
    if (!confirm(`Clear the winner and nominees for “${award.title}”?`)) return;
    setDraft(d => ({ ...d, [award.id]: { names: Array(SLOTS(award)).fill(''), counts: {}, tie: false } }));
    setDirty(true);
  };

  const importWorkbook = async (file: File) => {
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const imported = workbookResults(workbook);
      if (!Object.keys(imported).length) {
        setMsg('No recognised award columns were found in that workbook. Use Summary - Winners or Full Rankings.');
        return;
      }
      setDraft(d => {
        const next = { ...d };
        for (const a of AWARDS) if (imported[a.id]) next[a.id] = fromResult(a, imported[a.id]);
        return next;
      });
      setDirty(true);
      setMsg(`Read ${Object.keys(imported).length} awards from the workbook. Review, then Save all.`);
    } catch (error) {
      setMsg(error instanceof Error ? `Could not read workbook: ${error.message}` : 'Could not read workbook.');
    }
  };

  const importCsv = async (file: File) => {
    const t = tallyCsv(await file.text(), (aliasesFile as { aliases: Record<string, string> }).aliases);
    if (!Object.keys(t.awards).length) { setMsg('No award columns found in that file. Download the CSV from the form’s Google Sheet and try again.'); return; }
    setDraft(d => {
      const next = { ...d };
      for (const a of AWARDS) if (t.awards[a.id]) next[a.id] = fromResult(a, t.awards[a.id]);
      return next;
    });
    setDirty(true);
    setMsg(`Read ${t.responses} responses and filled ${Object.keys(t.awards).length} awards with the most-nominated names.${t.ties.length ? ` ${t.ties.length} ties to check (marked TIE).` : ''}${t.missing.length ? ` No column for: ${t.missing.join(', ')}.` : ''} Review, then Save.`);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const out: Record<string, AwardResult> = {};
      for (const a of AWARDS) {
        const row = draft[a.id];
        const names = row.names.map(n => n.trim()).filter(Boolean);
        if (!names.length) continue;
        out[a.id] = { winner: names[0], nominees: names.map(n => ({ name: n, count: row.counts[n] ?? 0 })), tie: row.tie && (row.counts[names[0]] ?? 0) === (row.counts[names[1]] ?? -1), photo: null };
      }
      await backend.saveAwardResults(out);
      await refresh('all');
      setDirty(false);
      setMsg('Winners and nominees saved. The show and cards have been refreshed.');
    } catch (e) {
      setDirty(true);
      setMsg(e instanceof Error ? `Could not save winners: ${e.message}` : 'Could not save winners.');
    } finally { setBusy(false); }
  };

  const match = (a: Award) =>
    (!q || a.title.toLowerCase().includes(q.toLowerCase()) || draft[a.id].names.some(n => n.toLowerCase().includes(q.toLowerCase()))) &&
    (!onlyEmpty || !draft[a.id].names[0].trim());

  return (
    <section className="results-editor">
      <h2>Winners & nominees ({filled} of {AWARDS.length} filled{saved ? `, ${saved} saved` : ''})</h2>
      <p>Type names, or import the form responses to fill everything at once. The show, the polls and the cards all use what you save here. Names must be spelled the same everywhere so photos match.</p>
      <div className="row">
        <label className="pill-btn ghost file">Import CSV or XLSX<input type="file" accept=".csv,.xlsx,.xls,text/csv" onChange={e => { const f = e.target.files?.[0]; if (!f) return; if (/\.xlsx?$|\.xls$/i.test(f.name)) void importWorkbook(f); else void importCsv(f); e.target.value = ''; }} /></label>
        <button className="pill-btn" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : dirty ? 'Save all' : 'Saved'}</button>
      </div>
      <div className="row">
        <input type="search" placeholder="Search awards or names" value={q} onChange={e => setQ(e.target.value)} aria-label="Search awards or names" />
        <label className="chk"><input type="checkbox" checked={onlyEmpty} onChange={e => setOnlyEmpty(e.target.checked)} /> Only empty</label>
      </div>
      {msg && <p className="msg" role="status">{msg}</p>}
      <datalist id="people-names">{allNames.map(n => <option key={n} value={n} />)}</datalist>
      {ACTS.map(act => {
        const list = AWARDS.filter(a => a.act === act.id && match(a));
        if (!list.length) return null;
        return (
          <div key={act.id} className="act">
            <h3>{act.label}</h3>
            {list.map(a => {
              const row = draft[a.id];
              return (
                <div key={a.id} className="award-row">
                  <div className="award-name">
                    <b>{a.title}</b>
                    <small>{a.format === 'headline' ? 'Top 3 reveal' : a.format === 'live' ? 'Live vote: the room picks from these' : a.format === 'rapid' ? 'Hall of Fame' : 'Card reveal'}{row.tie ? ' · TIE' : ''}</small>
                    <button type="button" className="pill-btn ghost clear-award" onClick={() => clear(a)}>Clear winner</button>
                  </div>
                  <div className="slots">
                    {row.names.map((n, i) => (
                      <label key={i}>
                        <span>{LABELS(a)[i]}{n && row.counts[n] ? ` · ${row.counts[n]}` : ''}</span>
                        <input list="people-names" value={n} placeholder={i === 0 ? 'Name' : 'Optional'} onChange={e => set(a.id, i, e.target.value)} />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      {dirty && <div className="savebar"><span>Unsaved changes</span><button className="pill-btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save all'}</button></div>}
    </section>
  );
}
