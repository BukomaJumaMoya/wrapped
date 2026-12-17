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
  { id: 'ive-got-it', formTitle: 'The “I’ve Got It” Award', title: 'The “I’ve Got It” Award', blurb: 'Always steps up when something needs to be done.', line: 'Said “I’ve got it”. Actually had it.', citation: 'For stepping up every single time something needed doing.', format: 'rapid', act: 'hall', palette: 'violet' },
  { id: 'unofficial-celebrity', formTitle: 'The Unofficial Celebrity', title: 'The Unofficial Celebrity', blurb: 'The personality everyone knows and is excited to see.', line: 'Walked in. The room noticed.', citation: 'For being Kitante’s unofficial celebrity.', format: 'reveal', act: 'act1', palette: 'rose' },
  { id: 'human-reminder', formTitle: 'Human Reminder App', title: 'Human Reminder App', blurb: 'Reminds everyone about meetings, deadlines and dues.', line: 'Notifications on. Snooze not available.', citation: 'For being the club’s human calendar, alarms and all.', format: 'rapid', act: 'hall', palette: 'ocean' },
  { id: 'freshest-fit', formTitle: 'The Freshest Fit Award', title: 'The Freshest Fit Award', blurb: 'Always arrives with the sharpest look.', line: 'They did not come to blend in.', citation: 'For consistently bringing the freshest fit.', format: 'reveal', act: 'act1', palette: 'gold' },
  { id: 'connector', formTitle: 'The Connector Award', title: 'The Connector Award', blurb: 'Knows everyone and brings people together.', line: 'Six degrees of separation? Try one.', citation: 'For bringing people together across the club.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'behind-the-scenes', formTitle: 'Behind-the-Scenes Hero', title: 'Behind-the-Scenes Hero', blurb: 'Quietly makes things happen without seeking attention.', line: 'You didn’t see them. But you felt them.', citation: 'For the quiet work that made everything else possible.', format: 'headline', act: 'finale', palette: 'gold', predict: true },
  { id: 'late-but-worth', formTitle: 'Most Likely to Be Late', title: 'Most Likely to Be Late', blurb: 'Makes a memorable entrance every time.', line: 'Their “I’m almost there” comes with a 45-minute warranty.', citation: 'For arriving fashionably late, and making it worth the wait.', format: 'reveal', act: 'act1', palette: 'ocean' },
  { id: 'best-laugh', formTitle: 'Best Laugh', title: 'Best Laugh', blurb: 'The most infectious laugh in the club.', line: 'Heard from two rooms away. Once during a moment of silence.', citation: 'For the laugh that makes everyone else laugh too.', format: 'reveal', act: 'act1', palette: 'gold' },
  { id: 'consistency', formTitle: 'The Consistency Award', title: 'The Consistency Award', blurb: 'Dependable and steady from beginning to end.', line: 'Showed up. Every. Single. Time.', citation: 'For showing up, every single time.', format: 'rapid', act: 'hall', palette: 'lime' },
  { id: 'heart', formTitle: 'The Heart of the Club', title: 'The Heart of the Club', blurb: 'Makes members feel welcomed, valued and included.', line: 'The one who made Kitante feel like home.', citation: 'For making every member feel welcomed, valued and included.', format: 'headline', act: 'finale', palette: 'gold', predict: true, pack: true },
  { id: 'smile-kitante', formTitle: 'The Smile of Kitante', title: 'The Smile of Kitante', blurb: 'The brightest and most uplifting smile in the club.', line: 'A smile that changed the whole room.', citation: 'For the smile that lights up Kitante.', format: 'reveal', act: 'act1', palette: 'rose' },
  { id: 'camera-magnet', formTitle: 'The Camera Magnet', title: 'The Camera Magnet', blurb: 'Somehow appears in every photo.', line: 'Background, foreground, the reflection in someone’s glasses.', citation: 'For being in every frame of 2026.', format: 'reveal', act: 'act1', palette: 'violet' },
  { id: 'snack-ambassador', formTitle: 'The Snack Ambassador', title: 'The Snack Ambassador', blurb: 'Most likely to arrive with, or share, food.', line: 'Knows the waiter’s name. Knows the waiter’s mother’s name.', citation: 'For keeping the club fed and happy.', format: 'reveal', act: 'act2', palette: 'gold' },
  { id: 'sweet-smell', formTitle: 'The Sweet Smell of Success', title: 'The Sweet Smell of Success', blurb: 'Leaves a lasting impression wherever they go.', line: 'They enter. Success follows.', citation: 'For the unmistakable presence of success.', format: 'reveal', act: 'act2', palette: 'ocean' },
  { id: 'networking-ninja', formTitle: 'The Networking Ninja', title: 'The Networking Ninja', blurb: 'Builds valuable connections for the club.', line: 'Left with three business cards. Came back with five partners.', citation: 'For building connections that took the club further.', format: 'rapid', act: 'hall', palette: 'gold' },
  { id: 'spark-plug', formTitle: 'The Spark Plug Award', title: 'The Spark Plug Award', blurb: 'Brings energy whenever the club needs it.', line: 'The human power bank.', citation: 'For lighting up the room whenever the club needed it.', format: 'reveal', act: 'act2', palette: 'rose' },
  { id: 'no-bad-ideas', formTitle: 'The “No Bad Ideas” Award', title: 'The “No Bad Ideas” Award', blurb: 'Encourages creativity and makes people feel heard.', line: 'Makes every idea feel like a good one.', citation: 'For making ideas feel safe and people feel heard.', format: 'rapid', act: 'hall', palette: 'rose' },
  { id: 'main-character', formTitle: 'The Main Character Award', title: 'The Main Character Award', blurb: 'The most unforgettable personality of the year.', line: 'We weren’t watching them. We were the supporting cast.', citation: 'For being the main character of 2026.', format: 'headline', act: 'act1', palette: 'rose', predict: true },
  { id: 'group-chat-mvp', formTitle: 'The Group Chat MVP', title: 'The Group Chat MVP', blurb: 'Keeps conversations active, useful or hilarious.', line: 'The reason your battery is dying.', citation: 'For keeping the group chat alive, useful and hilarious.', format: 'headline', act: 'act1', palette: 'violet', predict: true },
  { id: 'mr-kitante-2026', formTitle: 'Mr. Kitante 2026', title: 'Mr. Kitante 2026', blurb: 'The member recognised as Mr. Kitante 2026.', line: 'A name the whole club knows.', citation: 'For representing Kitante as Mr. Kitante 2026.', format: 'reveal', act: 'finale', palette: 'violet' },
  { id: 'ms-kitante-2026', formTitle: 'Ms. Kitante 2026', title: 'Ms. Kitante 2026', blurb: 'The member recognised as Ms. Kitante 2026.', line: 'A name the whole club knows.', citation: 'For representing Kitante as Ms. Kitante 2026.', format: 'reveal', act: 'finale', palette: 'gold' },
  { id: 'peoples-choice', formTitle: 'The People’s Choice Award', title: 'The People’s Choice Award', blurb: 'The overall favourite member. Tonight the room decides.', line: 'The form nominated them. You pick the winner.', citation: 'For being the room’s favourite, by popular vote.', format: 'live', act: 'finale', palette: 'ocean' }
];

/** Runtime categories; defaults remain the source for fresh installs and scripts. */
export let AWARDS: Award[] = DEFAULT_AWARDS;

export function setAwards(awards: Award[] | null) {
  AWARDS = awards ?? DEFAULT_AWARDS;
}

export const awardById = (id: string) => AWARDS.find(a => a.id === id);

/** Seconds each format takes on stage, used for the run-of-show timing. */
export const FORMAT_SECONDS: Record<Format, number> = { headline: 80, reveal: 35, rapid: 12, live: 90 };
