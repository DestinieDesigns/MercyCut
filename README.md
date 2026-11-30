# MercyCut Web v2 — Movement Clips + Captions

Simple web app, no prompt needed.

1. Upload a video.
2. Pick the person to follow (Person 1, 2, 3, or 4) — or leave "Clip every person separately" ticked.
3. Press **Find Best Movement Clips** — it finds the windows of your chosen length with the best movement.
4. Tick the clips you want and press **Save Picked Clips**.
5. Optional: open a clip and use **Captions (CC)** to generate or type subtitles.

Tracking speed & smoothness can be changed in the Movement card:
Fastest, Fast & Smooth, Most Accurate, Smoothest, Finest, plus individual controls.

## How the best moments are chosen

The scanner checks the whole video, then scores overlapping windows (each one starts a
quarter of a clip length after the one before), so a burst that straddles two windows is
not cut in half.

A window only becomes a candidate when the person is found in at least 80% of its samples,
their head stays inside the exported frame, and they actually move. It is then scored on:

- **how far the person moved** across the window,
- **how much of the window they kept moving** (no long stills),
- **how steady that movement was** (one isolated jump scores lower than continuous action),
- **which "Best moment means" you chose**: Balanced (most total movement), Sustained
  action (steady, no long stills), or Big gestures (peaks and wide moves).

A single step far beyond that window's normal movement — the tracker landing on someone
else — is capped, so a tracking swap can no longer win a window. Two moments for the same
person never overlap by more than 30%, everyone gets their best moment before anyone gets a
second, and places where nobody is detected are skipped completely.

## Captions (CC)

Captions belong to one clip at a time. They are saved with the project and the browser
draft, drawn over the preview, and can be burned into the exported video.

- **Generate captions** listens to the clip's own audio, then Whisper writes timed lines.
  Usually the clip plays *silently* in the tab (about as long as the clip). If that capture
  comes back empty it tries again with **the clip playing aloud**, and as a last resort it
  reads the audio straight out of the file — so turn the volume down if you would rather not
  hear it. Reading the file directly only suits videos of roughly 15 minutes or less, because
  the whole soundtrack has to be held in memory, and it is skipped when the length is
  unknown. First use downloads the caption model (about 40 MB) and needs internet once.
  Nothing is uploaded.
- Type a line and press **+ Line at playhead** to capture it at the current time (or press
  `C` on the keyboard).
- **Download .srt / .vtt**, or **Load captions** from an `.srt` / `.vtt` you already have.
- **Burn captions into exported video** writes the text into the picture for both Export and
  Export Offline. With it unticked the clip is exported clean and the `.srt` travels beside it.
- Quiet singing, music or several people talking at once may transcribe badly — always read
  the lines before posting.

## Layout

One column on phones and small tablets, two columns from 900 px, three columns from 1200 px,
and a wider three-column layout from 1600 px. Tap targets grow on touch screens, the video
preview is capped so the timeline stays reachable, and on laptops and desktops each column
scrolls on its own.

Clips are saved automatically in this browser (local storage), so a refresh or an
accidentally closed tab does not lose your work. Only the project is stored — not the
video file — so open the same video again to preview and export. "Clear clips" in the
Clip Library starts a fresh session, and "Save Project" still downloads a JSON copy you
can keep or move to another computer.

Open `index.html` in Chrome directly (not in a preview panel).
No video is uploaded — everything runs in the browser tab, except the first-time
downloads of the person-detection model and (only if you use captions) the caption model.

## GitHub Pages

1. Upload `index.html` and this `README.md` to a GitHub repository.
2. In the repository: Settings > Pages > Build and deployment > Source: Deploy from a branch, Branch: main, Folder: / (root).
3. Save. Your site will be at https://<your-username>.github.io/<repository-name>/
