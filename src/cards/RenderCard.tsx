import { useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { awardById } from '../content/awards';
import { AwardCard, type CardFormat } from './AwardCard';

declare global { interface Window { __cardReady?: boolean } }

/** Bare card at exact size, used by scripts/render-cards.ts to take PNG screenshots. */
export default function RenderCard() {
  const { id = '', format = 'story' } = useParams();
  const award = awardById(id);
  const fmt: CardFormat = format === 'post' ? 'post' : 'story';
  useEffect(() => { document.body.style.background = '#09090b'; window.__cardReady = false; }, [id, fmt]);
  const ready = useCallback(() => { window.__cardReady = true; }, []);
  if (!award) return <p style={{ padding: 40 }}>Unknown award: {id}</p>;
  return <div id="card" style={{ display: 'inline-block' }}><AwardCard award={award} format={fmt} onReady={ready} /></div>;
}
