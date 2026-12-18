/**
 * Supabase backend: Postgres + Realtime. See supabase/migrations for the schema and RPCs.
 * - live_state (one row) is pushed to phones through postgres_changes.
 * - votes/submissions changes are pushed to the presenter (admin-only RLS), which refetches tallies.
 * - Audience count uses Realtime presence; emoji reactions use Realtime broadcast (nothing stored).
 */
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend, LivePoll, LiveState, MyAnswers, PollRecord, Results, SubmitStatus } from './types';
import type { Award } from '../../content/awards';
import type { EventConfig } from '../../content/event';
import { emptyResults } from './types';

export function createSupabaseBackend(url: string, anonKey: string): Backend & { client: SupabaseClient } {
  const sb = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true }, realtime: { params: { eventsPerSecond: 20 } } });

  let reactionsReady: Promise<RealtimeChannel> | null = null;
  const reactionsChannel = () => {
    if (reactionsReady) return reactionsReady;
    reactionsReady = new Promise((resolve, reject) => {
      const channel = sb.channel('reactions', { config: { broadcast: { self: false } } });
      channel.subscribe(status => {
        if (status === 'SUBSCRIBED') resolve(channel);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          reactionsReady = null;
          void sb.removeChannel(channel);
          reject(new Error(status));
        }
      });
    });
    return reactionsReady;
  };

  const toLive = (row: { poll: LivePoll | null; scene_label: string | null } | null): LiveState => ({ poll: row?.poll ?? null, sceneLabel: row?.scene_label ?? null });

  async function fetchResults(pollId: string): Promise<Results> {
    const { data, error } = await sb.rpc('poll_results', { p_poll: pollId });
    if (error || !data) return emptyResults(pollId);
    return { ...emptyResults(pollId), ...(data as Results), pollId };
  }

  return {
    mode: 'supabase',
    client: sb,

    async joinAudience() {
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        const { error } = await sb.auth.signInAnonymously();
        if (error) throw error;
      }
      const { data: u } = await sb.auth.getUser();
      const ch = sb.channel('audience', { config: { presence: { key: u.user?.id || crypto.randomUUID() } } });
      ch.subscribe(status => { if (status === 'SUBSCRIBED') ch.track({ at: Date.now() }); });
    },

    onLive(cb) {
      let alive = true;
      sb.from('live_state').select('poll, scene_label').eq('id', 1).maybeSingle().then(({ data }) => { if (alive) cb(toLive(data)); });
      const ch = sb.channel('live-state')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_state' }, p => cb(toLive(p.new as never)))
        .subscribe();
      // Safety net if a realtime message is missed (mobile networks drop sockets).
      const iv = window.setInterval(async () => {
        const { data } = await sb.from('live_state').select('poll, scene_label').eq('id', 1).maybeSingle();
        if (alive) cb(toLive(data));
      }, 3000);
      return () => { alive = false; clearInterval(iv); sb.removeChannel(ch); };
    },

    async vote(pollId, choice) {
      const { error } = await sb.rpc('cast_vote', { p_poll: pollId, p_choice: choice });
      return !error;
    },
    async submit(pollId, body): Promise<SubmitStatus> {
      const { data, error } = await sb.rpc('submit_text', { p_poll: pollId, p_body: body });
      if (error) return 'error';
      return (data as SubmitStatus) || 'error';
    },
    async myAnswers(pollId): Promise<MyAnswers> {
      const { data } = await sb.rpc('my_answers', { p_poll: pollId });
      const d = (data || {}) as Partial<MyAnswers>;
      return { choice: d.choice ?? null, bodies: d.bodies ?? [] };
    },
    react(emoji) {
      reactionsChannel().then(channel => {
        channel.send({ type: 'broadcast', event: 'react', payload: { emoji } });
      }).catch(() => {});
    },

    async presenterReady() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return false;
      const { data: ok } = await sb.rpc('is_admin');
      return ok === true;
    },
    async setLive(poll, sceneId, sceneLabel) {
      const { error } = await sb.rpc('set_live', { p_poll: poll, p_scene: sceneId, p_scene_label: sceneLabel });
      if (error) throw error;
    },
    onResults(pollId, cb) {
      let alive = true, timer: number | undefined;
      const refresh = () => { clearTimeout(timer); timer = window.setTimeout(async () => { const r = await fetchResults(pollId); if (alive) cb(r); }, 150); };
      refresh();
      const ch = sb.channel(`results-${pollId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `poll_id=eq.${pollId}` }, refresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions', filter: `poll_id=eq.${pollId}` }, refresh)
        .subscribe();
      const iv = window.setInterval(refresh, 4000);
      return () => { alive = false; clearInterval(iv); clearTimeout(timer); sb.removeChannel(ch); };
    },
    fetchResults,
    onAudienceCount(cb) {
      const ch = sb.channel('audience');
      ch.on('presence', { event: 'sync' }, () => cb(Object.keys(ch.presenceState()).length)).subscribe();
      return () => { sb.removeChannel(ch); };
    },
    onReaction(cb) {
      const ch = sb.channel('reactions').on('broadcast', { event: 'react' }, p => {
        const e = (p.payload as { emoji?: unknown })?.emoji;
        if (typeof e === 'string') cb(e);
      }).subscribe();
      return () => { sb.removeChannel(ch); };
    },
    async hideSubmission(id) { const { error } = await sb.rpc('hide_submission', { p_id: id }); if (error) throw error; },
    async resetAll() { const { error } = await sb.rpc('reset_all'); if (error) throw error; },
    async listPolls(): Promise<PollRecord[]> {
      const { data } = await sb.rpc('list_polls');
      return (data as PollRecord[]) ?? [];
    },
    async awardResults() {
      const { data } = await sb.from('award_results').select('award_id, winner, nominees, tie');
      return Object.fromEntries((data ?? []).map(r => [r.award_id as string, { winner: r.winner as string, nominees: (r.nominees as { name: string; count: number }[]) ?? [], tie: !!r.tie, photo: null }]));
    },
    async saveAwardResults(all) {
      const rows = Object.entries(all).map(([award_id, r]) => ({
        award_id,
        winner: r.winner,
        nominees: r.nominees,
        tie: r.tie,
        updated_at: new Date().toISOString()
      })).filter(r => r.winner.trim());

      if (rows.length) {
        const upsert = await sb.from('award_results').upsert(rows);
        if (upsert.error) throw new Error(`${upsert.error.message} (${upsert.error.code})`);
      }

      const kept = rows.map(r => r.award_id);
      const existing = await sb.from('award_results').select('award_id');
      if (existing.error) throw new Error(`Could not verify saved results: ${existing.error.message} (${existing.error.code})`);
      const staleIds = (existing.data ?? []).map(row => row.award_id as string).filter(id => !kept.includes(id));
      if (staleIds.length) {
        const remove = await sb.from('award_results').delete().in('award_id', staleIds);
        if (remove.error) throw new Error(`Could not remove cleared results: ${remove.error.message} (${remove.error.code})`);
      }
    },
    async awardCategories() {
      const { data, error } = await sb.from('award_category_config').select('categories').eq('id', 'main').maybeSingle();
      if (error) throw error;
      return data ? data.categories as Award[] : null;
    },
    async saveAwardCategories(all) {
      const save = await sb.from('award_category_config').upsert({ id: 'main', categories: all, updated_at: new Date().toISOString() });
      if (save.error) throw new Error(`${save.error.message} (${save.error.code})`);
    },
    async eventConfig() {
      const { data, error } = await sb.from('presentation_config').select('config').eq('id', 'main').maybeSingle();
      if (error) throw error;
      return data ? data.config as EventConfig : null;
    },
    async saveEventConfig(config) {
      const save = await sb.from('presentation_config').upsert({ id: 'main', config, updated_at: new Date().toISOString() });
      if (save.error) throw new Error(`${save.error.message} (${save.error.code})`);
    },
    async photos() {
      const { data } = await sb.from('people').select('slug, photo_url').not('photo_url', 'is', null);
      return Object.fromEntries((data ?? []).map(r => [r.slug as string, r.photo_url as string]));
    },
    onPhotos(cb) {
      const channel = sb.channel('people-photos')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, () => {
          sb.from('people').select('slug, photo_url').not('photo_url', 'is', null).then(({ data }) => {
            cb(Object.fromEntries((data ?? []).map(r => [r.slug as string, r.photo_url as string])));
          });
        })
        .subscribe();
      return () => { void sb.removeChannel(channel); };
    },
    async uploadPhoto(slug, name, jpeg) {
      const path = `${slug}-${Date.now()}.jpg`;
      const up = await sb.storage.from('photos').upload(path, jpeg, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true });
      if (up.error) throw up.error;
      const url = sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
      const { error } = await sb.from('people').upsert({ slug, name, photo_url: url, updated_at: new Date().toISOString() });
      if (error) throw error;
      return url;
    },
    async uploadBrandLogo(file) {
      const path = `club-logo-${Date.now()}-${Math.random().toString(36).slice(2)}.png`;
      const up = await sb.storage.from('branding').upload(path, file, { contentType: file.type || 'image/png', cacheControl: '31536000', upsert: true });
      if (up.error) throw up.error;
      return sb.storage.from('branding').getPublicUrl(path).data.publicUrl;
    },
    async removePhoto(slug) {
      const { error } = await sb.from('people').update({ photo_url: null, updated_at: new Date().toISOString() }).eq('slug', slug);
      if (error) throw error;
    }
  };
}
