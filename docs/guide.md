# How to run 2026 Wrapped

Site: **https://kitante-wrapped.pages.dev**

| Page | Open it on | For |
| --- | --- | --- |
| `/admin` | the projector laptop (and your phone) | sign-in, winners, photos, wishes, clearing votes |
| `/present` | the projector laptop | the show |
| `/` (the QR code) | members’ phones | voting, words, wishes, reactions |
| `/results` | anywhere | every live vote, prediction, word and wish |
| `/hall` | anywhere | all 41 award cards to download |

## The one rule: sign in on the projector laptop

Phone voting only works when the laptop running `/present` is signed in as the presenter.

- Top right of the presenter shows a green **Live · N** (N = phones joined): voting is on.
- An orange **Voting off · Sign in** badge: voting is off. Click it, sign in, come back. It switches to green by itself within a few seconds, no reload needed.

How to sign in: open `/admin` **in the laptop’s browser**, type `jumamoya184@gmail.com`, click **Email me a sign-in link**, then open that email **on the same laptop** and click the link. The panel says “Signed in as …”. You stay signed in on that browser, so do this once, days before.

Sign-in emails are limited by Supabase’s free email service (a few per hour, and only to your Supabase account’s email). If one doesn’t arrive, wait and try again later; don’t click repeatedly.

## Before the night

1. **Winners and nominees.** In `/admin` → **Winners & nominees**, use **Import CSV or XLSX** for the form CSV or final results workbook. Check every award marked **TIE**, use **Clear winner** to remove an award entry, fix spellings, then **Save all**. Phone polls, the show and the cards use these names straight away.
2. **Photos.** `/admin` → **People & photos** → **Add photo** next to a name → drag and zoom → **Save photo**.
3. **Cards.** Open `/hall` and spot-check a few cards.

### 2. Edit award categories
In **Award categories**:
- Add or delete categories, reorder them for the show, and edit the ID, exact form title, display title, blurb, stage line, card citation, act, format and palette.
- The category ID is used internally for results and phone polls. Keep it unique and use lowercase words separated by hyphens.
- The form title must match the CSV column name exactly. Importing nominations will use it to find the responses for that category.
- `headline` and `live` categories are phone/presenter moments; `reveal` and `rapid` are on-stage award reveals.
- Click **Save categories**. The show, winners panel, voting, cards and results reload with the new list. Use **Restore defaults** to return to the 41 built-in categories.

## Rehearsal (about 30 minutes, you + 2 or 3 friends)

1. Laptop: sign in (above). Open `/present`. Confirm the green **Live · 0**. Press **F** for full screen.
2. Friends scan the QR code on the **Grab your phone** scene, **on mobile data** (not the venue Wi-Fi), to prove it works from anywhere. The count goes up: **Live · 3**.
   Don’t use another tab on the presenter laptop as a “phone”: it shares your sign-in and only counts as one voter. Use real phones (or a private/incognito window).
3. Click through the whole show with the clicker or → key. Check each live moment:

| Moment | Opens | Closes | What to check |
| --- | --- | --- | --- |
| Warm-up poll | Grab your phone scene | next click | bars fill as phones vote |
| Predict #1 (6 headline awards) | when the award appears | first click (ranks start revealing) | phones show 3 names; screen says “x% of you called it” |
| 2026 in one word | Crowd break scene | next click | each phone can send 3 words; cloud grows |
| People’s Choice | when it appears | the click that flips the card | winner (with their photo) on the card; a tie says so and shows both names |
| 2027 wishes | finale | next click | wishes appear; try **Hide** in `/admin` or click a wish on screen |

4. Tap an emoji on a phone: it floats up on the screen.
5. Open `/results` on a phone: everything from the rehearsal is there.
6. **Clear the rehearsal:** `/admin` → **After the rehearsal** → **Clear all votes** → OK. `/results` now says “No votes yet”. Winners, photos and category settings stay.
## On the night

- Laptop charged, signed in, `/present` open, green **Live**, full screen (**F**).
- Have a phone hotspot ready for the laptop in case the venue internet drops.
- Keep `/admin` open on your phone to hide wishes.
- Controls: clicker / → / Space = next, ← = back, **F** full screen, **M** jump to any scene, **T** timer against the 34-minute plan, **A** autoplay the Hall of Fame.
- Each vote opens on its scene and closes when you click on. A small QR code sits bottom-right while a vote is open, for latecomers.

## If something goes wrong

| You see | Do this |
| --- | --- |
| Orange **Voting off · Sign in** | Sign in at `/admin` on this laptop; it turns green by itself. |
| Phones say “Can’t connect” | Their signal. Reload the page; mobile data usually beats venue Wi-Fi. |
| A phone shows an old question | Reload it; phones also catch up on their own within about 8 seconds. |
| Laptop internet dies | The show still runs; votes pause. Switch to the hotspot and carry on. |
| No internet at all | Open `/present?offline`: the full show without phone voting. |
| Rude wish on screen | Click it on the projector, or **Hide** in `/admin`. |

## After the night

- `/results` has every vote, word and wish.
- Share `/hall` in the group chat so everyone can download their card.
- People’s Choice: type the room’s winner into **Winners & nominees** and **Save all** so their card shows it.
