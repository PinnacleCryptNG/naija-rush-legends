# Naija Legends Rush

A mobile-first 3D endless runner about Nigerian historical legends, on the streets of Lagos. Static site: no build step, no account, no paid service. Open it with a local server (ES modules do not run from a `file://` page).

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## How to play

- Swipe left or right, or press the arrow keys / A and D, to change lanes. On-screen arrows do the same.
- Swipe up, or press Up, W, or Space, to jump.
- Swipe down, or press Down or S, to slide under gantries.
- Danfo buses fill a lane. About two in five have a roof ramp: jump onto it and run along the roof.
- Keke Napep, okada, generators, barriers, cones, and potholes are jumped. Overhead signs are slid under.
- Cowries fill the ultimate meter (about 4.5% each). When it is full, press the Ultimate button, or E or F.
- B or Shift spends a Power Okada (18 seconds of crash protection). You start with 3.
- The road speeds up, from a fast Lagos cruise toward a late-run rush. Biomes change every 500m: Lagos Golden Hour, Abeokuta Olumo Rock, Zazzau Harmattan, Lagos Neon Night.
- Pause with the button, P, or Escape. Quitting still banks the cowries from that run.

## Legends

Cowries unlock a legend, and so does their milestone.

| Legend | Power | Ultimate | Unlock |
| --- | --- | --- | --- |
| Herbert Macaulay | Shield | Press Wave Dash | Free |
| Queen Moremi | Extra life | Sacred Edi Flame | 300 cowries or 650m in one run |
| Queen Amina | Charge | Zazzau War Charge | 650 cowries or 3 missions |
| Funmilayo Ransome-Kuti | Magnet | Pioneer Roadster | 1,100 cowries or 1,400m |
| Jaja of Opobo | Double score | Opobo Gold Vortex | 1,800 cowries or 6 missions |

Drop a decimated GLB at `assets/models/<id>.glb` and add that filename to the `files` array in `assets/models/manifest.json`. The game only requests files named there, so a missing model does not 404. Loaders for glTF, Draco, and meshopt are vendored. If a legend is not listed, the procedural stand-in stays. Keep each GLB under about 5MB. A million-triangle export will not hold 60fps on a phone.

## Heritage missions and the market

Three missions are active at a time, drawn from nine templates (cowries, jumps, slides, distance, danfo roofs, Power Okada, an ultimate). Rewards are 100–260 cowries. Every three missions completed adds a permanent +1x score multiplier.

Balogun Market sells Power Okada (80), Headstart (150, protects the first 350m), and four upgrades at five levels. The next level costs `current level × 150`: Eyo Sky-Glider, Talking Drum Magnet, Aso-Oke Spring Sandals, and Ankara 2x.

## Daily challenge and sharing

Each calendar day has one seeded course and a Lagos twist. On the game-over sheet, Share score builds a PNG that includes `Played as <legend> on Naija Legends Rush`, then uses the device share sheet or downloads the image.

## Radio

Settings has three Tone.js stations: Lagos Hype (114), Highlife Classics (104), and Eko Night Cruise (98). Prev and Next switch them. Add MP3 plays a local file instead. Sound starts after the first tap. Mute is in the corner. The Tone.js file is vendored, so the game does not need the CDN.

## Ads

Billboards and wall banners read `ads/ads.json`. Each slot is `{id, image, link, alt, weight, startDate, endDate, format}` where format is `billboard-16x9` or `banner-4x1`. Dates are `YYYY-MM-DD`. An empty image, or an empty list, shows the built-in “Your brand here” card.

A billboard that stays on screen for more than a second counts one impression. A tap counts a tap and opens `link` when it is set. The counters live on `window.NLR.ads.stats`. Later, send them with `NLR.ads.flush('https://your.endpoint/ads')`, which POSTs the JSON. `NLR.ads.flush()` with no argument just returns a copy.

## Deploy on GitHub Pages

After this is on `main`:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**. Save.
4. The site is `https://pinnaclecryptng.github.io/naija-rush-legends/`.

There is no build command. `index.html` is the entry. Three.js, Draco, meshopt, Tone.js, Fredoka, and Plus Jakarta Sans are all in the repo.
