/**
 * Built-in award categories from the nomination form, in show order.
 *
 * `formTitle` must match the Google Form question title exactly: the importer uses it
 * to map spreadsheet columns to awards.
 *
 * `format` decides how an award is presented (see docs/run-of-show.md):
 *   headline  ranked 3-2-1 reveal, about 80 s; optional "predict the winner" phone vote
 *   reveal    flip-card reveal of one winner, about 35 s
 *   rapid     Hall of Fame montage: name shuffle lands on the winner, about 12 s
 *   live      the room votes live between the top nominees, about 90 s
 *
 * `act` places it in the run of show. Change formats and acts here: timings and the
 * show order update everywhere (run `npm run show:plan` to see the new total).
 */
export type Format = 'headline' | 'reveal' | 'rapid' | 'live';
export type Act = 'act1' | 'act2' | 'hall' | 'finale';
export type PaletteName = 'violet' | 'rose' | 'lime' | 'ocean' | 'gold';

export interface Award {
  id: string;
  formTitle: string;
  title: string;
  /** One line on screen describing the award. */
  blurb: string;
  /** The presenter's punchline, shown on stage. */
  line: string;
  /** The sentence printed on the winner's card. */
  citation: string;
  format: Format;
  act: Act;
  palette: PaletteName;
  /** Headline awards: open a "who takes #1?" phone vote while nominees are on screen. */
  predict?: boolean;
  /** Reveal #1 by ripping open a card pack (used for the finale). */
  pack?: boolean;
}

export const DEFAULT_AWARDS: Award[] = [
  // ---------------- Act 1 ----------------
  { id: 'main-character', formTitle: 'The Main Character Award', title: 'The Main Character Award', blurb: 'The most unforgettable personality of the year.', line: 'We weren’t watching them. We were the supporting cast.', citation: 'For being the main character of 2026.', format: 'headline', act: 'act1', palette: 'rose', predict: true },
  { id: 'late-but-worth', formTitle: 'Most Likely to Be Late but Worth the Wait', title: 'Late but Worth the Wait', blurb: 'Makes a memorable entrance every time.', line: 'Their “I’m almost there” comes with a 45-minute warranty.', citation: 'For arriving fashionably late, and making it worth the wait.', format: 'reveal', act: 'act1', palette: 'ocean' },
  { id: 'best-laugh', formTitle: 'Best Laugh', title: 'Best Laugh', blurb: 'The most infectious laugh in the club.', line: 'Heard from two rooms away. Once during a moment of silence.', citation: 'For the laugh that makes everyone else laugh too.', format: 'reveal', act: 'act1', palette: 'gold' },
  { id: 'meme-lord', formTitle: 'Meme Lord / Meme Lady of the Year', title: 'Meme Lord / Meme Lady', blurb: 'Keeps the group chat alive with humour.', line: 'Never typed a full sentence. Didn’t need to.', citation: 'For keeping the group chat alive, one meme at a time.', format: 'headline', act: 'act1', palette: 'lime', predict: true },
  { id: 'camera-magnet', formTitle: 'The Camera Magnet', title: 'The Camera Magnet', blurb: 'Somehow appears in every photo.', line: 'Background, foreground, the reflection in someone’s glasses.', citation: 'For being in every frame of 2026.', format: 'reveal', act: 'act1', palette: 'violet' },
  { id: 'screenshot', formTitle: 'The Screenshot Award', title: 'The Screenshot Award', blurb: 'The most memorable quote, message or chat moment of the year.', line: 'The context is still missing.', citation: 'For the message too good not to save.', format: 'reveal', act: 'act1', palette: 'rose' },
  { id: 'voice-note', formTitle: 'Best Use of a Voice Note', title: 'Best Use of a Voice Note', blurb: 'The most memorable, most dramatic voice notes.', line: 'Voice notes with an intermission.', citation: 'For the most legendary voice notes of 2026.', format: 'reveal', act: 'act1', palette: 'ocean' },
  { id: 'group-chat-mvp', formTitle: 'The Group Chat MVP', title: 'The Group Chat MVP', blurb: 'Keeps conversations active, useful or hilarious.', line: 'The reason your battery is dying.', citation: 'For keeping the group chat alive, useful and hilarious.', format: 'headline', act: 'act1', palette: 'violet', predict: true },

  // ---------------- Act 2 ----------------
  { id: 'best-reaction', formTitle: 'Best Reaction Award', title: 'Best Reaction Award', blurb: 'The most entertaining expressions and responses.', line: 'Their face said everything. Every time.', citation: 'For the face that does all the talking.', format: 'reveal', act: 'act2', palette: 'gold' },
  { id: 'storyteller', formTitle: 'Best Storyteller', title: 'Best Storyteller', blurb: 'Turns ordinary experiences into unforgettable stories.', line: 'Went to buy bread. Came back with a three-part saga.', citation: 'For turning ordinary moments into unforgettable stories.', format: 'reveal', act: 'act2', palette: 'lime' },
  { id: 'one-more-thing', formTitle: 'Most Likely to Say “One More Thing”', title: 'Most Likely to Say “One More Thing”', blurb: 'Always has an extra point to add.', line: 'The meeting was ending. It is no longer ending.', citation: 'For always having one more thing, and it was usually a good one.', format: 'reveal', act: 'act2', palette: 'rose' },
  { id: 'snack-ambassador', formTitle: 'The Snack Ambassador', title: 'The Snack Ambassador', blurb: 'Most likely to arrive with, or share, food.', line: 'Knows the waiter’s name. Knows the waiter’s mother’s name.', citation: 'For keeping the club fed and happy.', format: 'reveal', act: 'act2', palette: 'gold' },
  { id: 'dance-moves', formTitle: 'Best Dance Moves', title: 'Best Dance Moves', blurb: 'Owns the dance floor at every fellowship.', line: 'The DJ plays for them.', citation: 'For owning the dance floor at every fellowship.', format: 'reveal', act: 'act2', palette: 'violet' },
  { id: 'start-a-chant', formTitle: 'Most Likely to Start a Chant', title: 'Most Likely to Start a Chant', blurb: 'Brings energy and excitement to the room.', line: 'Silence is just a chant waiting to happen.', citation: 'For starting the noise every time the room needed it.', format: 'reveal', act: 'act2', palette: 'ocean' },
  { id: 'vibe-curator', formTitle: 'The Vibe Curator', title: 'The Vibe Curator', blurb: 'Always creates the perfect mood at club activities.', line: 'Controls the energy. And probably the aux cord.', citation: 'For setting the mood at every club activity.', format: 'reveal', act: 'act2', palette: 'lime' },
  { id: 'spark-plug', formTitle: 'The Spark Plug Award', title: 'The Spark Plug Award', blurb: 'Brings energy whenever the club needs it.', line: 'The human power bank.', citation: 'For lighting up the room whenever the club needed it.', format: 'reveal', act: 'act2', palette: 'rose' },
  { id: 'plot-twist', formTitle: 'Plot Twist of the Year', title: 'Plot Twist of the Year', blurb: 'The most unexpected moment of 2026, and the person behind it.', line: 'Season two is going to be crazy.', citation: 'For giving 2026 the plot twist nobody saw coming.', format: 'reveal', act: 'act2', palette: 'violet' },
  { id: 'future-president', formTitle: 'Most Likely to Become Club President', title: 'Most Likely to Become Club President', blurb: 'Shows outstanding leadership potential.', line: 'The campaign posters are already in their head.', citation: 'For leadership that has the whole club saying “you’re next”.', format: 'headline', act: 'act2', palette: 'gold', predict: true },

  // ---------------- Hall of Fame (rapid fire) ----------------
  { id: 'ive-got-it', formTitle: 'The “I’ve Got It” Award', title: 'The “I’ve Got It” Award', blurb: 'Always steps up when something needs to be done.', line: 'Said “I’ve got it”. Actually had it.', citation: 'For stepping up every single time something needed doing.', format: 'rapid', act: 'hall', palette: 'violet' },
  { id: 'human-reminder', formTitle: 'Human Reminder App', title: 'Human Reminder App', blurb: 'Reminds everyone about meetings, deadlines and dues.', line: 'Notifications on. Snooze not available.', citation: 'For being the club’s human calendar, alarms and all.', format: 'rapid', act: 'hall', palette: 'ocean' },
  { id: 'connector', formTitle: 'The Connector Award', title: 'The Connector Award', blurb: 'Knows everyone and brings people together.', line: 'Six degrees of separation? Try one.', citation: 'For bringing people together across the club.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'emergency-contact', formTitle: 'Emergency Contact Award', title: 'Emergency Contact Award', blurb: 'The person everyone calls when help is needed.', line: 'Permanently on speed dial.', citation: 'For always picking up when the club needed help.', format: 'rapid', act: 'hall', palette: 'rose' },
  { id: 'best-comeback', formTitle: 'Best Comeback', title: 'Best Comeback', blurb: 'Bounced back strongest after a challenge.', line: 'Down? Briefly. Out? Never.', citation: 'For the strongest comeback of the year.', format: 'rapid', act: 'hall', palette: 'gold' },
  { id: 'say-less', formTitle: 'The “Say Less” Award', title: 'The “Say Less” Award', blurb: 'Delivers excellent work with minimal explanation.', line: 'No speech. Just results.', citation: 'For saying less and delivering more.', format: 'rapid', act: 'hall', palette: 'violet' },
  { id: 'idea-to-event', formTitle: 'Most Likely to Turn an Idea Into an Event', title: 'Most Likely to Turn an Idea Into an Event', blurb: 'The club’s ultimate action-taker.', line: 'Mentioned it on Monday. Venue booked by Friday.', citation: 'For turning talk into action faster than anyone.', format: 'rapid', act: 'hall', palette: 'ocean' },
  { id: 'walking-calendar', formTitle: 'The Walking Calendar', title: 'The Walking Calendar', blurb: 'Never forgets dates, birthdays or club milestones.', line: 'Remembers your birthday better than you do.', citation: 'For never missing a date, a birthday or a milestone.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'peacekeeper', formTitle: 'The Peacekeeper', title: 'The Peacekeeper', blurb: 'Helps resolve disagreements and keeps everyone united.', line: 'Ended more arguments than the vote of thanks.', citation: 'For keeping the peace and the club united.', format: 'rapid', act: 'hall', palette: 'rose' },
  { id: 'resourceful', formTitle: 'Most Resourceful Member', title: 'Most Resourceful Member', blurb: 'Always finds a solution, a contact or a backup plan.', line: 'Has a guy for everything.', citation: 'For always finding a way, a contact or a plan B.', format: 'rapid', act: 'hall', palette: 'gold' },
  { id: 'multitasker', formTitle: 'The Multitasker', title: 'The Multitasker', blurb: 'Balances several club responsibilities exceptionally well.', line: 'Doing the most, and doing it well.', citation: 'For carrying many roles and doing each one well.', format: 'rapid', act: 'hall', palette: 'violet' },
  { id: 'most-improved', formTitle: 'Most Improved', title: 'Most Improved', blurb: 'Showed the greatest growth throughout the year.', line: 'Levelled up. Loudly.', citation: 'For the biggest level-up of 2026.', format: 'rapid', act: 'hall', palette: 'ocean' },
  { id: 'consistency', formTitle: 'The Consistency Award', title: 'The Consistency Award', blurb: 'Dependable and steady from beginning to end.', line: 'Showed up. Every. Single. Time.', citation: 'For showing up, every single time.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'historian', formTitle: 'Club Historian', title: 'Club Historian', blurb: 'Remembers past projects, members and legendary moments.', line: 'Ask them about 2022. Clear your evening first.', citation: 'For keeping the club’s story alive.', format: 'rapid', act: 'hall', palette: 'rose' },
  { id: 'networking-ninja', formTitle: 'The Networking Ninja', title: 'The Networking Ninja', blurb: 'Builds the most valuable connections for the club.', line: 'Left with three business cards. Came back with five partners.', citation: 'For building connections that took the club further.', format: 'rapid', act: 'hall', palette: 'gold' },
  { id: 'ambassador', formTitle: 'The Ambassador Award', title: 'The Ambassador Award', blurb: 'Represents Rotaract and Kitante exceptionally well.', line: 'Wears the pin like a cape.', citation: 'For representing Rotaract and Kitante exceptionally well.', format: 'rapid', act: 'hall', palette: 'violet' },
  { id: 'team-player', formTitle: 'Best Team Player', title: 'Best Team Player', blurb: 'Makes collaboration easier and more enjoyable.', line: 'Makes group work actually fun. Rare.', citation: 'For making teamwork easier and a lot more fun.', format: 'rapid', act: 'hall', palette: 'ocean' },
  { id: 'volunteer-first', formTitle: 'Most Likely to Volunteer First', title: 'Most Likely to Volunteer First', blurb: 'Always ready to lend a hand.', line: 'Hand up before the question ends.', citation: 'For always being the first hand up.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'no-bad-ideas', formTitle: 'The “No Bad Ideas” Award', title: 'The “No Bad Ideas” Award', blurb: 'Encourages creativity and makes people feel heard.', line: 'Makes every idea feel like a good one.', citation: 'For making ideas feel safe and people feel heard.', format: 'rapid', act: 'hall', palette: 'rose' },

  // ---------------- Finale ----------------
  { id: 'behind-the-scenes', formTitle: 'Behind-the-Scenes Hero', title: 'Behind-the-Scenes Hero', blurb: 'Quietly makes things happen without seeking attention.', line: 'You didn’t see them. But you felt them.', citation: 'For the quiet work that made everything else possible.', format: 'headline', act: 'finale', palette: 'gold', predict: true },
  { id: 'peoples-choice', formTitle: 'The People’s Choice Award', title: 'The People’s Choice Award', blurb: 'The overall favourite member. Tonight the room decides.', line: 'The form nominated them. You pick the winner.', citation: 'For being the room’s favourite, by popular vote.', format: 'live', act: 'finale', palette: 'ocean' },
  { id: 'legacy', formTitle: 'The Legacy Award', title: 'The Legacy Award', blurb: 'Made a lasting impact on the club.', line: 'Some people pass through. Some leave a mark.', citation: 'For leaving a mark on Kitante that will outlast 2026.', format: 'reveal', act: 'finale', palette: 'violet' },
  { id: 'heart', formTitle: 'The Heart of the Club', title: 'The Heart of the Club', blurb: 'Makes members feel welcomed, valued and included.', line: 'The one who made Kitante feel like home.', citation: 'For making every member feel welcomed, valued and included.', format: 'headline', act: 'finale', palette: 'gold', predict: true, pack: true }
];

/** Runtime categories; defaults remain the source for fresh installs and scripts. */
export let AWARDS: Award[] = DEFAULT_AWARDS;

export function setAwards(awards: Award[] | null) {
  AWARDS = awards ?? DEFAULT_AWARDS;
}

export const awardById = (id: string) => AWARDS.find(a => a.id === id);

/** Seconds each format takes on stage, used for the run-of-show timing. */
export const FORMAT_SECONDS: Record<Format, number> = { headline: 80, reveal: 35, rapid: 12, live: 90 };
