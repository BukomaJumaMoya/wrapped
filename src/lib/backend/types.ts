import type { PollKind } from '../../content/show';
import type { Award } from '../../content/awards';
import type { AwardResult } from '../../content/results';
import type { EventConfig } from '../../content/event';

/** What phones need to know about the open vote. */
export interface LivePoll {
  id: string;
  kind: PollKind;
  question: string;
  options: string[];
  awardId?: string;
}

export interface LiveState {
  poll: LivePoll | null;
  /** Label of what is on stage right now, e.g. "Best Laugh". */
  sceneLabel: string | null;
}

export interface Results {
  pollId: string;
  counts: Record<string, number>;
  total: number;
  words: { w: string; n: number }[];
  wishes: { id: string; body: string }[];
  submissions: number;
}

export interface MyAnswers { choice: string | null; bodies: string[] }
export type SubmitStatus = 'ok' | 'limit' | 'empty' | 'closed' | 'error';
export type Unsub = () => void;

export interface Backend {
  mode: 'demo' | 'supabase';

  // ---- phones
  /** Signs the phone in (anonymously) and joins the audience count. */
  joinAudience(): Promise<void>;
  onLive(cb: (s: LiveState) => void): Unsub;
  vote(pollId: string, choice: string): Promise<boolean>;
  submit(pollId: string, body: string): Promise<SubmitStatus>;
  myAnswers(pollId: string): Promise<MyAnswers>;
  react(emoji: string): void;

  // ---- presenter
  /** True when this browser may drive the show (admin session in Supabase; always in demo). */
  presenterReady(): Promise<boolean>;
  setLive(poll: LivePoll | null, sceneId: string | null, sceneLabel: string | null): Promise<void>;
  onResults(pollId: string, cb: (r: Results) => void): Unsub;
  fetchResults(pollId: string): Promise<Results>;
  onAudienceCount(cb: (n: number) => void): Unsub;
  onReaction(cb: (emoji: string) => void): Unsub;
  hideSubmission(id: string): Promise<void>;
  resetAll(): Promise<void>;
  /** Every poll opened so far, for the results page. */
  listPolls(): Promise<PollRecord[]>;

  // ---- winners and nominees entered in /admin
  awardResults(): Promise<Record<string, AwardResult>>;
  /** Replaces all saved winners/nominees with this set. Admin only. */
  saveAwardResults(all: Record<string, AwardResult>): Promise<void>;
  /** null means no saved configuration exists, so the app should use built-in defaults. */
  awardCategories(): Promise<Award[] | null>;
  /** Replaces the complete ordered category list. Admin only. */
  saveAwardCategories(all: Award[]): Promise<void>;
  eventConfig(): Promise<EventConfig | null>;
  saveEventConfig(config: EventConfig): Promise<void>;

  // ---- people photos
  /** slug → photo URL for everyone with an uploaded photo. */
  photos(): Promise<Record<string, string>>;
  /** Optional live photo updates for open presenter, phone and card tabs. */
  onPhotos?(cb: (photos: Record<string, string>) => void): () => void;
  /** Upload a square JPEG for a person and return its URL. Presenter/admin only. */
  uploadPhoto(slug: string, name: string, jpeg: Blob): Promise<string>;
  removePhoto(slug: string): Promise<void>;
  uploadBrandLogo?(file: Blob): Promise<string>;
}

export interface PollRecord extends LivePoll { status?: 'open' | 'closed' }

export const emptyResults = (pollId: string): Results => ({ pollId, counts: {}, total: 0, words: [], wishes: [], submissions: 0 });
