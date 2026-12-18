import { useState } from 'react';
import { DEFAULT_EVENT, EVENT, type EventConfig } from '../content/event';
import { usePhotos } from '../content/photos';
import { backend } from '../lib/backend';

const SCENES = [
  ['start', 'Buckle up'],
  ['title', 'Title'],
  ['rules', 'House rules'],
  ['join', 'Grab your phone'],
  ['wrapped', 'Your 2026 Wrapped'],
  ['awards', 'Awards divider'],
  ['words', '2026 in one word'],
  ['act2', 'Act two'],
  ['hall-intro', 'Hall of Fame intro'],
  ['hall', 'Hall of Fame'],
  ['finale', 'Finale'],
  ['wishes', '2027 wishes'],
  ['photo', 'Group photo'],
  ['closing', 'Good night']
] as const;

function cloneEvent(): EventConfig {
  return JSON.parse(JSON.stringify(EVENT)) as EventConfig;
}

export function EventEditor() {
  const { refresh } = usePhotos();
  const [draft, setDraft] = useState<EventConfig>(cloneEvent);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState('');

  const patch = (patch: Partial<EventConfig>) => {
    setDraft(d => ({ ...d, ...patch }));
    setDirty(true);
  };

  const restore = () => {
    if (!confirm('Restore all opening and presentation settings to defaults?')) return;
    setDraft(JSON.parse(JSON.stringify(DEFAULT_EVENT)) as EventConfig);
    setDirty(true);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      await backend.saveEventConfig(draft);
      await refresh('all');
      setDirty(false);
      setMsg('Presentation settings saved and the show has been rebuilt.');
    } catch (error) {
      setDirty(true);
      setMsg(error instanceof Error ? `Could not save presentation settings: ${error.message}` : 'Could not save presentation settings.');
    } finally {
      setBusy(false);
    }
  };

  const toggleScene = (id: string) => {
    patch({ hiddenScenes: draft.hiddenScenes.includes(id) ? draft.hiddenScenes.filter(v => v !== id) : [...draft.hiddenScenes, id] });
  };

  return (
    <section className="event-editor">
      <h2>Show & opening pages</h2>
      <p>Edit opening copy, year stats, crowd moments and remove entire scenes from the run of show.</p>

      <div className="event-grid">
        <label>Brand<input value={draft.brand} onChange={e => patch({ brand: e.target.value })} /></label>
        <label>Edition<input value={draft.edition} onChange={e => patch({ edition: e.target.value })} /></label>
        <label>Club<input value={draft.club} onChange={e => patch({ club: e.target.value })} /></label>
        <label>Logo URL<input value={draft.logoUrl} onChange={e => patch({ logoUrl: e.target.value })} placeholder="/branding/kitante-logo.svg" /></label>
        <label className="logo-upload">Upload logo<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { if (!backend.uploadBrandLogo) throw new Error('Logo upload is not available.'); const url = await backend.uploadBrandLogo(file); patch({ logoUrl: url }); setMsg('Logo uploaded. Save show settings to apply it.'); } catch (error) { setMsg(error instanceof Error ? error.message : 'Could not upload logo.'); } finally { e.target.value = ''; } }} /></label>
        <label>Logo alt text<input value={draft.logoAlt} onChange={e => patch({ logoAlt: e.target.value })} /></label>
        <label>Tagline<input value={draft.tagline} onChange={e => patch({ tagline: e.target.value })} /></label>
        <label>Start title<input value={draft.startTitle} onChange={e => patch({ startTitle: e.target.value })} /></label>
        <label>Rules heading<input value={draft.rulesTitle} onChange={e => patch({ rulesTitle: e.target.value })} /></label>
        <label>House rules<textarea value={draft.ruleLines.join('\n')} onChange={e => patch({ ruleLines: e.target.value.split('\n') })} /></label>

        <label>Join heading<input value={draft.joinKick} onChange={e => patch({ joinKick: e.target.value })} /></label>
        <label>Join title<input value={draft.joinTitle} onChange={e => patch({ joinTitle: e.target.value })} /></label>
        <label>Wrapped divider text<textarea value={draft.wrappedSub} onChange={e => patch({ wrappedSub: e.target.value })} /></label>
        <label>Awards divider text<textarea value={draft.awardsSub} onChange={e => patch({ awardsSub: e.target.value })} /></label>
        <label>Act two title<input value={draft.act2Title} onChange={e => patch({ act2Title: e.target.value })} /></label>
        <label>Act two text<input value={draft.act2Sub} onChange={e => patch({ act2Sub: e.target.value })} /></label>
        <label>Finale title<input value={draft.finaleTitle} onChange={e => patch({ finaleTitle: e.target.value })} /></label>
        <label>Finale text<input value={draft.finaleSub} onChange={e => patch({ finaleSub: e.target.value })} /></label>

        <label>Warm-up question<input value={draft.warmup.question} onChange={e => patch({ warmup: { ...draft.warmup, question: e.target.value } })} /></label>
        <label>Warm-up choices<textarea value={draft.warmup.options.join('\n')} onChange={e => patch({ warmup: { ...draft.warmup, options: e.target.value.split('\n') } })} /></label>
        <label>Word cloud question<input value={draft.words.question} onChange={e => patch({ words: { ...draft.words, question: e.target.value } })} /></label>
        <label>Word cloud title<input value={draft.words.title} onChange={e => patch({ words: { ...draft.words, title: e.target.value } })} /></label>
        <label>Words per person<input type="number" min={1} max={10} value={draft.words.perPerson} onChange={e => patch({ words: { ...draft.words, perPerson: Math.max(1, Number(e.target.value) || 1) } })} /></label>
        <label>Wish question<input value={draft.wishes.question} onChange={e => patch({ wishes: { ...draft.wishes, question: e.target.value } })} /></label>
        <label>Wish title<input value={draft.wishes.title} onChange={e => patch({ wishes: { ...draft.wishes, title: e.target.value } })} /></label>

        <label>Photo heading<input value={draft.photoKick} onChange={e => patch({ photoKick: e.target.value })} /></label>
        <label>Photo title<input value={draft.photoTitle} onChange={e => patch({ photoTitle: e.target.value })} /></label>
        <label>Photo poses<textarea value={draft.photoPoses.join('\n')} onChange={e => patch({ photoPoses: e.target.value.split('\n') })} /></label>
      </div>

      <h3>Year in numbers</h3>
      <div className="event-grid">
        {draft.stats.map((stat, index) => (
          <div className="event-stat" key={stat.id}>
            <label>Heading<input value={stat.top} onChange={e => patch({ stats: draft.stats.map((s, i) => i === index ? { ...s, top: e.target.value } : s) })} /></label>
            <label>Number<input type="number" value={stat.value ?? ''} placeholder="Leave blank" onChange={e => patch({ stats: draft.stats.map((s, i) => i === index ? { ...s, value: e.target.value === '' ? null : Number(e.target.value) } : s) })} /></label>
            <label>Label<input value={stat.unit} onChange={e => patch({ stats: draft.stats.map((s, i) => i === index ? { ...s, unit: e.target.value } : s) })} /></label>
            <label>Caption<input value={stat.caption} onChange={e => patch({ stats: draft.stats.map((s, i) => i === index ? { ...s, caption: e.target.value } : s) })} /></label>
          </div>
        ))}
      </div>

      <h3>Scenes to remove</h3>
      <div className="scene-toggles">
        {SCENES.map(([id, label]) => (
          <label className="chk" key={id}><input type="checkbox" checked={draft.hiddenScenes.includes(id)} onChange={() => toggleScene(id)} /> Hide {label}</label>
        ))}
      </div>

      {msg && <p className="msg" role="status">{msg}</p>}
      <div className="row">
        <button className="pill-btn ghost" type="button" onClick={restore}>Restore defaults</button>
        <button className="pill-btn" type="button" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : dirty ? 'Save show settings' : 'Saved'}</button>
      </div>
    </section>
  );
}
