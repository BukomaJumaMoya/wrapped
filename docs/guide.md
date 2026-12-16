# How to run 2026 Wrapped

Everything happens on three pages of your site:

| Page | On | For |
| --- | --- | --- |
| `/admin` | your laptop or phone | names, photos, moderation |
| `/present` | the projector laptop | the show |
| `/` | members’ phones (from the QR code) | voting and reactions |

## Before the night

### 1. Sign in as presenter
Open `/admin`, type your email, click **Email me a sign-in link**, open the link on the same device. (Your email must be in the setup SQL; see [deploy.md](deploy.md).)

### 2. Put in the winners and nominees
In **Winners & nominees**:
- **Fastest:** open the form’s responses in Google Sheets → **File → Download → Comma-separated values (.csv)**. In the panel click **Import form CSV** and pick that file. Every award fills with its top names, most-nominated first. Awards where the top names are level say **TIE**.
- **Or type them.** Each award has slots:
  - *Top 3 reveal* awards: **#1 Winner, #2, #3** (the order they’re revealed).
  - *Card reveal* and *Hall of Fame*: **Winner**, plus up to two runners-up (shown as “Also nominated”).
  - *Live vote* (People’s Choice): up to **four options**; the room picks the winner on the night.
- Fix spellings so each person is written exactly the same everywhere. Start typing and the box suggests names already used.
- Click **Save all**. The show, the polls and the cards update straight away.

Ties: decide them yourself (put your pick first), or move that award to a live vote in `src/content/awards.ts` (`format: 'live'`) and the room decides.

### 3. Add photos
In **People & photos** everyone from the winners and nominees is listed.
1. Click **Add photo** next to a name and choose a picture (a clear face, ideally 1200 px or bigger).
2. Drag to centre the face in the square, use **Zoom** to fill it, then **Save photo**.

The face appears on their award cards (as the big framed picture), on the reveal cards, in the top-3 lists and in the Hall of Fame. Use **Replace** to change it.

### 4. Check the cards
Open `/hall`: every award card, searchable. Click one to see it full size. **Download PNG** gives a 2160 px image (story 9:16 or post 4:5); **Share** sends it from a phone.

### 5. Rehearse
1. Open `/present` on the laptop, press **F** for full screen.
2. Ask two or three friends to scan the QR code on the **Grab your phone** scene.
3. Click through the whole show once.
4. Back in `/admin`, **Clear all votes** so the night starts fresh.

## On the night

**Controls on the presenter:** clicker, → or Space for next; ← for back; **F** full screen; **M** jump to any scene; **T** timer (shows if you’re ahead or behind the 34-minute plan; press again to hide); **A** autoplay the Hall of Fame.

What happens on its own:
- Each vote opens when you arrive on its scene and closes when you move on. Phones switch automatically.
- While a vote is open, a QR code sits in the bottom-right corner for latecomers.
- Emoji reactions from phones float up the right side of the screen.
- Live results fill in the bars as people vote; the top-3 reveal says how many people predicted the winner.

Keep `/admin` open on your phone: under **2027 wishes** you can **Hide** anything that shouldn’t go on the big screen (or click a wish on the projector to hide it).

## After the night

- `/results` shows every vote, prediction, word and wish.
- Share `/hall` in the group chat so everyone can download their card.
- People’s Choice: enter the room’s winner in **Winners & nominees** (the result is on `/results`) and save, so their card shows it.
