import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { VoteApp } from './vote/VoteApp';
import { PhotosProvider } from './content/photos';

const Presenter = lazy(() => import('./present/Presenter'));
const Admin = lazy(() => import('./admin/Admin'));
const CardPage = lazy(() => import('./cards/CardPage'));
const Hall = lazy(() => import('./cards/Hall'));
const RenderCard = lazy(() => import('./cards/RenderCard'));
const ResultsPage = lazy(() => import('./results/ResultsPage'));

/**
 * /                 phones: the voting app (the QR code points here)
 * /present          the big screen (presenter)
 * /admin            presenter sign-in, moderation and reset
 * /hall             every award card
 * /card/:id         one winner's card with downloads
 * /results          every live vote, prediction, word cloud and wish wall
 * /render/:id/:fmt  bare card for the PNG renderer (scripts/render-cards.ts)
 */
export function App() {
  // Presenter-only preview build (npm run build:preview): no router, no live voting.
  if (import.meta.env.VITE_ENTRY === 'present') return <PhotosProvider><Suspense fallback={null}><Presenter /></Suspense></PhotosProvider>;
  return (
    <BrowserRouter>
      <PhotosProvider>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<VoteApp />} />
          <Route path="/present" element={<Presenter />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/hall" element={<Hall />} />
          <Route path="/card/:id" element={<CardPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/render/:id/:format" element={<RenderCard />} />
          <Route path="*" element={<VoteApp />} />
        </Routes>
      </Suspense>
      </PhotosProvider>
    </BrowserRouter>
  );
}
