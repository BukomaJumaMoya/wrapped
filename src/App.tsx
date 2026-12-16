import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { VoteApp } from './vote/VoteApp';

const Presenter = lazy(() => import('./present/Presenter'));
const Admin = lazy(() => import('./admin/Admin'));
const CardPage = lazy(() => import('./cards/CardPage'));
const Hall = lazy(() => import('./cards/Hall'));
const RenderCard = lazy(() => import('./cards/RenderCard'));

/**
 * /                 phones: the voting app (the QR code points here)
 * /present          the big screen (presenter)
 * /admin            presenter sign-in, moderation and reset
 * /hall             every award card
 * /card/:id         one winner's card with downloads
 * /render/:id/:fmt  bare card for the PNG renderer (scripts/render-cards.ts)
 */
export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<VoteApp />} />
          <Route path="/present" element={<Presenter />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/hall" element={<Hall />} />
          <Route path="/card/:id" element={<CardPage />} />
          <Route path="/render/:id/:format" element={<RenderCard />} />
          <Route path="*" element={<VoteApp />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
