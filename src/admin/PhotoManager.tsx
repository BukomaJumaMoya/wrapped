import { useEffect, useMemo, useRef, useState } from 'react';
import { allPeople, LOCAL_PHOTOS, slugify, usePhotos } from '../content/photos';
import { initials } from '../content/results';
import { backend } from '../lib/backend';

/** Upload, crop and attach a face photo to each person on the cards. */
export function PhotoManager() {
  const { photoFor, refresh } = usePhotos();
  const [q, setQ] = useState('');
  const [extra, setExtra] = useState('');
  const [editing, setEditing] = useState<{ name: string; file: File } | null>(null);
  const [msg, setMsg] = useState('');
  const people = useMemo(() => allPeople(), []);
  const list = people.filter(n => !q || n.toLowerCase().includes(q.toLowerCase()));
  const withPhoto = people.filter(n => photoFor(n)).length;

  const pick = (name: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => { const f = input.files?.[0]; if (f) setEditing({ name, file: f }); };
    input.click();
  };

  return (
    <section>
      <h2>People & photos ({withPhoto} of {people.length})</h2>
      <p>Faces go on every award card and in the reveals. Pick a photo, line the face up in the square, save. {backend.mode === 'demo' ? 'Demo mode keeps photos in this browser only.' : 'Photos are stored in Supabase and show up everywhere straight away.'}</p>
      <div className="row">
        <input type="search" placeholder="Search people" value={q} onChange={e => setQ(e.target.value)} aria-label="Search people" />
      </div>
      {people.length === 0 && <p className="msg">No names yet: import the nominations first. You can still add a photo for a name below.</p>}
      <ul className="people">
        {list.map(n => {
          const url = photoFor(n);
          const local = !!LOCAL_PHOTOS[slugify(n)];
          return (
            <li key={n}>
              <div className="pface">{url ? <img src={url} alt={n} /> : <span>{initials(n)}</span>}</div>
              <span className="pname">{n}{local && <small>from photos folder</small>}</span>
              <button className="pill-btn ghost" onClick={() => pick(n)}>{url ? 'Replace' : 'Add photo'}</button>
              {url && !local && <button className="pill-btn ghost" onClick={async () => {
                try { await backend.removePhoto(slugify(n)); await refresh('photos'); setMsg(`Removed ${n}’s photo.`); }
                catch (error) { setMsg(error instanceof Error ? error.message : 'Could not remove photo.'); }
              }}>Remove</button>}
            </li>
          );
        })}
      </ul>
      <form className="row" onSubmit={e => { e.preventDefault(); if (extra.trim()) pick(extra.trim()); }}>
        <input placeholder="Someone not listed? Type their name exactly as on the card" value={extra} onChange={e => setExtra(e.target.value)} aria-label="Name for a new photo" />
        <button className="pill-btn" type="submit">Add photo</button>
      </form>
      {msg && <p className="msg" role="status">{msg}</p>}
      {editing && (
        <Cropper file={editing.file} name={editing.name} onCancel={() => setEditing(null)} onSave={async blob => {
          try {
            await backend.uploadPhoto(slugify(editing.name), editing.name, blob);
            await refresh('photos');
            setMsg(`Saved ${editing.name}’s photo.`);
            setEditing(null);
          } catch (e) { setMsg(e instanceof Error ? e.message : 'Upload failed.'); }
        }} />
      )}
    </section>
  );
}

/** Square crop with zoom and drag. Saves a 1200 px JPEG (600 px in demo mode). */
function Cropper({ file, name, onCancel, onSave }: { file: File; name: string; onCancel: () => void; onSave: (b: Blob) => Promise<void> }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const VIEW = 320;

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const draw = (c: HTMLCanvasElement, size: number) => {
    if (!img) return;
    const ctx = c.getContext('2d')!;
    const base = Math.max(size / img.width, size / img.height) * zoom;
    const w = img.width * base, h = img.height * base;
    const k = size / VIEW;
    ctx.fillStyle = '#0b0b10';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (size - w) / 2 + off.x * k, (size - h) / 2 + off.y * k, w, h);
  };
  useEffect(() => { if (canvas.current) draw(canvas.current, VIEW * 2); });

  const save = async () => {
    if (!img) return;
    setBusy(true);
    const size = backend.mode === 'demo' ? 600 : 1200;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c, size);
    const blob = await new Promise<Blob | null>(res => c.toBlob(res, 'image/jpeg', 0.9));
    if (blob) await onSave(blob);
    setBusy(false);
  };

  return (
    <div className="cropper" role="dialog" aria-label={`Crop ${name}’s photo`}>
      <div className="cbox">
        <h2>{name}</h2>
        <p>Drag to line up the face. Use the slider to zoom.</p>
        <canvas ref={canvas} width={VIEW * 2} height={VIEW * 2} style={{ width: VIEW, height: VIEW }}
          onPointerDown={e => { drag.current = { x: e.clientX - off.x, y: e.clientY - off.y }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={e => { if (drag.current) setOff({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }); }}
          onPointerUp={() => { drag.current = null; }} />
        <label htmlFor="zoom">Zoom</label>
        <input id="zoom" type="range" min={1} max={3} step={0.01} value={zoom} onChange={e => setZoom(Number(e.target.value))} />
        <div className="row">
          <button className="pill-btn" onClick={save} disabled={!img || busy}>{busy ? 'Saving…' : 'Save photo'}</button>
          <button className="pill-btn ghost" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
