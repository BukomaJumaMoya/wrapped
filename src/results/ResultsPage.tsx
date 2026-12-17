import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { awardById } from '../content/awards';
import { EVENT } from '../content/event';
import { backend, type PollRecord, type Results } from '../lib/backend';
import '../cards/pages.css';
import './results.css';

/** Every live moment of the night: warm-up, predictions, live awards, words and wishes. */
export default function ResultsPage() {
  const [polls, setPolls] = useState<PollRecord[]>([]);
  const [res, setRes] = useState<Record<string, Results>>({});
  const [at, setAt] = useState<Date | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const list = await backend.listPolls().catch(() => [] as PollRecord[]);
      const all = await Promise.all(list.map(p => backend.fetchResults(p.id).catch(() => null)));
      if (!alive) return;
      setPolls(list);
      setRes(Object.fromEntries(all.filter(Boolean).map(r => [r!.pollId, r!])));
      setAt(new Date());
    };
    load();
    const iv = window.setInterval(load, 5000);
    return () => { alive = false; clearInterval(iv); };
  }, []);

  const label = (p: PollRecord) => {
    const a = p.awardId ? awardById(p.awardId) : undefined;
    if (p.id.startsWith('predict-') && a) return { kicker: 'Prediction · who takes #1?', title: a.title };
    if (p.id.startsWith('live-') && a) return { kicker: 'Live vote · the room decided', title: a.title };
    if (p.kind === 'words') return { kicker: 'Word cloud', title: p.question };
    if (p.kind === 'wishes') return { kicker: 'Wish wall', title: p.question };
    return { kicker: 'Vote', title: p.question };
  };

  return (
    <main className="cards results">
      <header className="cards-top"><Link to="/hall" className="mark"><i />{EVENT.brand}</Link></header>
      <h1 className="hall-h">The room voted</h1>
      <p className="soft">Every live vote, prediction, word and wish from the night. Updates every few seconds{at ? `, last at ${at.toLocaleTimeString()}` : ''}.</p>
      {polls.length === 0 && <p className="soft">No votes yet. They appear here as soon as the presenter opens the first one.</p>}
      <div className="rgrid">
        {polls.map(p => {
          const r = res[p.id];
          const l = label(p);
          return (
            <section key={p.id} className={`rcard${p.status === 'open' ? ' open' : ''}`}>
              <p className="kick">{l.kicker}{p.status === 'open' ? ' · voting now' : ''}</p>
              <h2>{l.title}</h2>
              {p.kind === 'choice' && <Bars options={p.options} r={r} />}
              {p.kind === 'words' && (
                <div className="rwords">{(r?.words ?? []).slice(0, 30).map(w => <span key={w.w} style={{ fontSize: `${16 + Math.min(26, w.n * 4)}px` }}>{w.w}<small> {w.n}</small></span>)}</div>
              )}
              {p.kind === 'wishes' && <ul className="rwishes">{(r?.wishes ?? []).slice().reverse().map(w => <li key={w.id}>{w.body}</li>)}</ul>}
              <p className="soft small">{(() => { const c = p.kind === 'choice' ? r?.total ?? 0 : r?.submissions ?? 0; const [one, many] = p.kind === 'choice' ? ['vote', 'votes'] : p.kind === 'words' ? ['word', 'words'] : ['wish', 'wishes']; return `${c} ${c === 1 ? one : many}`; })()}</p>
            </section>
          );
        })}
      </div>
    </main>
  );
}

function Bars({ options, r }: { options: string[]; r?: Results }) {
  const total = r?.total ?? 0;
  const sorted = options.slice().sort((a, b) => (r?.counts[b] ?? 0) - (r?.counts[a] ?? 0));
  const top = r?.counts[sorted[0]] ?? 0;
  return (
    <ol className="rbars">
      {sorted.map(o => {
        const n = r?.counts[o] ?? 0, pc = total ? Math.round((n * 100) / total) : 0;
        return (
          <li key={o} className={total && n === top ? 'lead' : ''}>
            <span>{o}</span><b>{pc}% · {n}</b>
            <i style={{ width: `${pc}%` }} />
          </li>
        );
      })}
    </ol>
  );
}
