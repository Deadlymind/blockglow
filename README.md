# BlockGlow

Give each window one phone. Together they draw a beating heart, falling snow, a countdown or your own picture.

## Try it

Run this from the repository with Node.js 22 or newer.

```sh
node tools/serve.mjs
```

Open [BlockGlow on this device](http://127.0.0.1:4402/). No install or build.

1. Set 1 to 24 floors and windows per floor. Floor 1 is at the bottom. Windows run left to right **as seen from the street**. Leave windows out where nobody is home.
2. Choose a pattern or draw in seven colours. Tap again with the same colour to erase. The countdown needs a 5 × 5 building and repeats every 15 seconds. On tiny grids the heart is simplified.
3. Share the link or QR code. The local preview address works only on the device running the server. To use several phones they all need the same HTTPS site.
4. Each neighbour picks a window, turns up brightness and presses Start. Point the screen outwards. Tap it or press Escape to stop. If screen wake lock or full screen is unavailable, turn off auto-lock temporarily and keep the tab open.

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

**Not tested** on real phones behind windows, from the street, on slow mobile networks or with a production server. Check actual brightness, mobile wake lock, browser chrome, QR scanning and timing there. A server or intermediary must answer fresh HEAD requests with a consistent Date header.

## Privacy and credits

This site receives static file requests and clock checks. The show travels after the # in the link. Anyone with that link can read it. The browser keeps a local draft, remembers the selected window in the tab and caches the app for offline use. No account, third-party requests, analytics or uploads. Opening a footer link visits the named site.

The street is drawn with Canvas and CSS. [Atkinson Hyperlegible Next](fonts/LICENSE.txt) is bundled under the SIL Open Font License. The QR encoder is [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, [MIT](vendor/LICENSE.txt).
