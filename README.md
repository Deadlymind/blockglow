# BlockGlow

[Open BlockGlow](https://blockglow.deadlymind.com/). Give each window one phone. Together they draw a beating heart, falling snow, a countdown, a scrolling message or your own picture or film.

## Try it

Run this from the repository with Node.js 22 or newer.

```sh
node tools/serve.mjs
```

Open [BlockGlow on this device](http://127.0.0.1:4402/). No install or build.

The globe changes the language in either design and inside the enlarged window editor. An explicit `?lang=xx` in the address wins over the saved choice, then the browser languages, with English as fallback. Arabic and Urdu mirror the controls. The building and printed sheet always count windows from the left as seen from the street. Invitations leave language selection to the person opening the link.

The header switches between the [classic street](http://127.0.0.1:4402/?look=classic) and the [new building model](http://127.0.0.1:4402/?look=new). Both use the same draft, undo history and selected window. A link or QR code from the model includes `?look=new` so neighbours see that design too.

1. Set 1 to 24 floors and windows per floor. Floor 1 is at the bottom. Windows run left to right **as seen from the street**. Leave windows out where nobody is home.
2. Choose a pattern or draw in seven colours. Tap again with the same colour to erase. On tiny grids the heart is simplified. **Larger windows** opens a numbered grid for precise taps. In Film, draw a frame, add a copy and change it. Up to five frames loop at two frames per second.
3. Share the link or QR code. The local preview address works only on the device running the server. To use several phones they all need the same HTTPS site.
4. Each neighbour picks a window, turns up brightness and presses Start. Point the screen outwards. Tap it or press Escape to stop. If screen wake lock or full screen is unavailable, turn off auto-lock temporarily and keep the tab open.

**Text and Countdown** need at least 5 × 5. A message can use up to 40 UTF-16 code units. Preview the letter shapes first, especially with small grids and joined scripts. The invitation includes the pixels so that phones display identical shapes. The countdown repeats every 15 seconds by default. For one ending, enter your local date and time or select Next midnight. The invitation stores the same instant for all time zones. It holds at 10 before the last ten seconds, shows sparks at the chosen time and then settles on a heart. For other patterns a meeting time tells the neighbours when to join.

**Print stairwell sheet** in Share show gives you the QR code, time (or a blank to fill in), floor and window numbers, and excluded windows. On dense 24 × 24 films try the printed QR or copy the link if the on-screen code is hard to scan.

**Undo** keeps the last 40 edits including cropped windows, frames, reset and file imports. **Save file** keeps the full design including excluded artwork and unused frames, so share the invitation instead if you want those marks to stay private. Open the file again with **Open file**. The browser remembers the draft across visits. An invitation or a stale copy in a second tab stays separate until you choose **Use as my draft**. Save a file before closing a tab with separate edits or blocked storage.

Use arrows to move in the grid and Enter to select. A reduced-motion preference pauses the preview. Start deliberately plays the show. Time steps advance twice per second at most during normal playback. A dark screen is correct when the chosen window is unlit.

## Timing proof

A fresh HEAD request to this site returns an HTTP Date with whole seconds. For each reply, the client brackets the server offset against its own monotonic clock, using the send and receive instants. It intersects ten such brackets, with up to two extra readings, and requires a second rollover and an interval at most 200 ms wide. Cached GET responses cannot satisfy a clock check. If the site omits the header, replies are inconsistent, the network is too slow or the phone is offline, the app announces device time and offers a retry.

[The proof](test/proof.mjs) uses a real loopback HTTP server, independent phone clocks, fractional server offsets and staggered starts. Each browser paints three corresponding full-page colour changes. An independent, unshifted clock measures the visible CSS changes. The test fails above 200 ms for the change gap, corrected-clock difference or individual server error.

| Trial | Browser clock difference | Server offset | Start stagger | Largest change gap |
| --- | ---: | ---: | ---: | ---: |
| 1 | +3000 ms | −3343 ms | 57 ms | 50 ms |
| 2 | −3000 ms | +2321 ms | 239 ms | 0 ms |
| 3 | +3000 ms | +3678 ms | 419 ms | 51 ms |
| 4 | −3000 ms | −2546 ms | 145 ms | 34 ms |

These measurements came from two isolated Chrome contexts, ten requests per client per trial. Maximum clock difference was 61.65 ms. Maximum error against the server was 57.15 ms. [Publish](https://github.com/Deadlymind/blockglow/actions/workflows/publish.yml) repeats the proof in Chromium and Firefox, then checks the app, including QR decoding and offline reload, in Chromium, Firefox and WebKit on every push to main. The workflow packages the static files in the live release.

The local regression run used four browser contexts from −300 to +300 seconds of clock skew. The largest screen transition gaps were 89 ms before and 73 ms after simulating a 2.98 second pause in one monotonic clock. The model comparison covered 113,500 windows across 30 scheduled countdowns. Chrome produced one page each at A4 and Letter for a 24 × 24 invitation. Run `node tools/pages.mjs` to refresh the initial HTML and manifest after changing the layout or words. The release workflow runs `node tools/pages.mjs --site` after copying the static assets. That writes both designs’ translated home and missing pages. Hosted checks cover twenty languages at three widths, including file round trips in Arabic, Japanese, Russian, German and Hindi.

**Not tested** on real phones behind windows, from the street, on slow mobile networks or with a production server. Check actual brightness, mobile wake lock, browser chrome, QR scanning and timing there. A server or intermediary must answer fresh HEAD requests with a consistent Date header.

## Privacy and credits

This site receives static file requests and clock checks. The show travels after the # in the link. Anyone with that link can read it. The browser keeps a local draft with undo history, remembers separate edits and the selected window in the tab and caches the app for offline use. Files are read locally. No account, third-party requests, analytics or uploads. Opening a footer link visits the named site.

Switching to the new design sets a one-year cookie shared across Loadout apps. It stores only the design choice. Switching back to classic deletes it. Opening a shared `?look=new` link sets a temporary cookie for this site and leaves the year-long preference alone. The new design stores its light or dark setting in this browser. The globe saves a local language preference. This site receives the selected translation request. The worker caches that translation alongside the English app so both remain usable offline.

Both scenes are drawn with Canvas and CSS. [Atkinson Hyperlegible Next](fonts/LICENSE.txt) and [Outfit](fonts/outfit.OFL.txt) are bundled under the SIL Open Font License. The QR encoder is [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, [MIT](vendor/LICENSE.txt).
