import { useMemo, useState } from 'react';
import { AWARDS, type Act, type Award } from '../content/awards';
import { usePhotos } from '../content/photos';
import { hasOverride, isPlaceholder, resultFor, type AwardResult } from '../content/results';
import aliasesFile from '../content/aliases.json';
import { backend } from '../lib/backend';
import { tallyCsv } from '../lib/nominations';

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

/** Type winners and nominees, or fill them from the Google Form CSV, then save for the whole app. */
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
        <label className="pill-btn ghost file">Import form CSV<input type="file" accept=".csv,text/csv" onChange={e => { const f = e.target.files?.[0]; if (f) importCsv(f); e.target.value = ''; }} /></label>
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
