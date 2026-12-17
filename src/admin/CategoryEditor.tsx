import { useState } from 'react';
import { AWARDS, DEFAULT_AWARDS, type Act, type Award, type Format, type PaletteName } from '../content/awards';
import { usePhotos } from '../content/photos';
import { backend } from '../lib/backend';

const ACTS: { id: Act; label: string }[] = [
  { id: 'act1', label: 'Act one' },
  { id: 'act2', label: 'Act two' },
  { id: 'hall', label: 'Hall of Fame' },
  { id: 'finale', label: 'Finale' },
];

const FORMATS: Format[] = ['headline', 'reveal', 'rapid', 'live'];
const PALETTES: PaletteName[] = ['violet', 'rose', 'lime', 'ocean', 'gold'];

const slugifyId = (value: string) => value
  .normalize('NFKD')
  .replace(/[^\w\s-]/g, '')
  .trim()
  .toLowerCase()
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-');

const blankAward = (index: number): Award => ({
  id: `new-award-${index + 1}`,
  formTitle: 'New award',
  title: 'New award',
  blurb: '',
  line: '',
  citation: '',
  format: 'reveal',
  act: 'act1',
  palette: 'violet',
});

export function CategoryEditor() {
  const { refresh } = usePhotos();
  const [draft, setDraft] = useState<Award[]>(() => AWARDS.map(a => ({ ...a })));
  const [expanded, setExpanded] = useState<number | null>(draft.length ? 0 : null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const patch = (index: number, patch: Partial<Award>) => {
    setDraft(list => list.map((a, i) => i === index ? { ...a, ...patch } : a));
    setDirty(true);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setDraft(list => {
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  };

  const add = () => {
    const award = blankAward(draft.length);
    setDraft(list => [...list, award]);
    setExpanded(draft.length);
    setDirty(true);
  };

  const remove = (award: Award) => {
    if (!confirm(`Delete “${award.title}” and remove it from the show?`)) return;
    setDraft(list => list.filter(a => a.id !== award.id));
    if (draft[expanded ?? -1]?.id === award.id) setExpanded(null);
    setDirty(true);
  };

  const restoreDefaults = () => {
    if (!confirm(`Replace the current custom categories with the built-in ${DEFAULT_AWARDS.length} defaults?`)) return;
    setDraft(DEFAULT_AWARDS.map(a => ({ ...a })));
    setExpanded(DEFAULT_AWARDS.length ? 0 : null);
    setDirty(true);
  };

  const save = async () => {
    if (busy) return;
    const ids = draft.map(a => a.id.trim()).filter(Boolean);
    if (!draft.length) {
      setMsg('Add at least one category, or restore the defaults.');
      return;
    }
    if (new Set(ids).size !== ids.length) {
      setMsg('Every category needs a unique ID.');
      return;
    }
    if (draft.some(a => !a.id.trim() || !a.title.trim() || !a.formTitle.trim())) {
      setMsg('ID, title and form title are required.');
      return;
    }

    setBusy(true);
    setMsg('');
    try {
      const saved = draft.map(a => ({ ...a, id: a.id.trim(), title: a.title.trim(), formTitle: a.formTitle.trim() }));
      await backend.saveAwardCategories(saved);
      await refresh('all');
      setDirty(false);
      setMsg('Categories saved. The show, results, votes and cards have been refreshed.');
    } catch (error) {
      setDirty(true);
      setMsg(error instanceof Error ? `Could not save categories: ${error.message}` : 'Could not save categories.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="category-editor">
      <h2>Award categories ({draft.length})</h2>
      <p>Edit names and presentation settings, add categories, reorder the show or delete categories. The form title must match a column in the Google Form CSV exactly.</p>
      <div className="row">
        <button className="pill-btn" type="button" onClick={add}>Add category</button>
        <button className="pill-btn ghost" type="button" onClick={restoreDefaults}>Restore defaults</button>
        <button className="pill-btn" type="button" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : dirty ? 'Save categories' : 'Saved'}</button>
      </div>
      {msg && <p className="msg" role="status">{msg}</p>}

      <div className="category-list">
        {draft.map((award, index) => {
          const open = expanded === index;
          return (
            <article className="category-item" key={`category-${index}`}>
              <div className="category-summary">
                <button
                  className="category-toggle"
                  type="button"
                  aria-expanded={open}
                  onClick={() => setExpanded(open ? null : index)}
                >
                  <b>{index + 1}. {award.title || 'Untitled category'}</b>
                  <small>{award.act} · {award.format} · {award.palette}</small>
                </button>
                <div className="category-actions">
                  <button type="button" className="icon-btn" aria-label="Move category up" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                  <button type="button" className="icon-btn" aria-label="Move category down" disabled={index === draft.length - 1} onClick={() => move(index, 1)}>↓</button>
                  <button type="button" className="pill-btn danger" onClick={() => remove(award)}>Delete</button>
                </div>
              </div>

              {open && (
                <div className="category-fields">
                  <label>ID<input value={award.id} onChange={e => patch(index, { id: slugifyId(e.target.value) })} placeholder="main-character" /></label>
                  <label>Form title (exact CSV column)<input value={award.formTitle} onChange={e => patch(index, { formTitle: e.target.value })} /></label>
                  <label>Display title<input value={award.title} onChange={e => patch(index, { title: e.target.value })} /></label>
                  <label>Blurb<textarea value={award.blurb} onChange={e => patch(index, { blurb: e.target.value })} /></label>
                  <label>Stage line<textarea value={award.line} onChange={e => patch(index, { line: e.target.value })} /></label>
                  <label>Winner card citation<textarea value={award.citation} onChange={e => patch(index, { citation: e.target.value })} /></label>

                  <label>Act<select value={award.act} onChange={e => patch(index, { act: e.target.value as Act })}>{ACTS.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
                  <label>Presentation format<select value={award.format} onChange={e => patch(index, { format: e.target.value as Format })}>{FORMATS.map(f => <option key={f} value={f}>{f}</option>)}</select></label>
                  <label>Palette<select value={award.palette} onChange={e => patch(index, { palette: e.target.value as PaletteName })}>{PALETTES.map(p => <option key={p} value={p}>{p}</option>)}</select></label>

                  <label className="chk"><input type="checkbox" checked={!!award.predict} onChange={e => patch(index, { predict: e.target.checked || undefined })} /> Add prediction vote</label>
                  <label className="chk"><input type="checkbox" checked={!!award.pack} onChange={e => patch(index, { pack: e.target.checked || undefined })} /> Reveal from card pack</label>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {dirty && <div className="savebar"><span>Unsaved category changes</span><button className="pill-btn" type="button" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save categories'}</button></div>}
    </section>
  );
}
