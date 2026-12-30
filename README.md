# Naija Legends Rush

A mobile-first endless runner about Nigerian historical legends, on the streets of Lagos. The street is a Three.js scene. The danfo, keke, okada, gantry, shops, and road are Blender models in `assets/models/`. Static site: no build step, no account, no paid service. Open it with a local server (the page loads ES modules).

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

Herbert Macaulay is `assets/models/macaulay_rigged.glb`: 18 bones, with Idle, Run, Jump, and Slide clips at 30fps. He faces away from the camera. Queen Moremi, Funmilayo Ransome-Kuti, Queen Amina, and Jaja of Opobo reuse that same rig. Their suits are recolored and a few simple pieces are added (a crown, a gele, a turban, a cap, beads). They are stylised Blender stand-ins, not scans and not separate sculpts. The small pictures on the legend cards are still painted thumbnails.

The source files that built the models live in `blender-source/` (scripts, GLBs, and preview renders). Vehicles face -Z in Three.js, which is away from a camera sitting on +Z. The gantry has a mesh named `ad_face` for the ad texture.

## Heritage missions and the market

Three missions are active at a time, drawn from nine templates (cowries, jumps, slides, distance, danfo roofs, Power Okada, an ultimate). Rewards are 100–260 cowries. Every three missions completed adds a permanent +1x score multiplier.

Balogun Market sells Power Okada (80), Headstart (150, protects the first 350m), and four upgrades at five levels. The next level costs `current level × 150`: Eyo Sky-Glider, Talking Drum Magnet, Aso-Oke Spring Sandals, and Ankara 2x.

## Daily challenge and sharing

Each calendar day has one seeded course and a Lagos twist. On the game-over sheet, Share score builds a PNG that includes `Played as <legend> on Naija Legends Rush`, then uses the device share sheet or downloads the image.

## Radio

Settings has three Tone.js stations: Lagos Hype (114), Highlife Classics (104), and Eko Night Cruise (98). Prev and Next switch them. Add MP3 plays a local file instead. Sound starts after the first tap. Mute is in the corner. The Tone.js file is vendored, so the game does not need the CDN.

## Ads

There are two kinds of ad board, eight on the road in all, one every 40m.

- **Overhead gantry** (`banner-4x1`): spans the road, 11.6m wide by 2.9m tall. Artwork at 2048 x 512.
- **Roadside board** (`billboard-16x9`): on a column at the kerb, alternating sides, 8m by 4.5m, turned toward the road. Artwork at 1280 x 720.

The ad panels are unlit: no shading, no fog, no tone mapping, so artwork shows as supplied in every biome, night included. Artwork of any shape is scaled to cover the board and cropped, never stretched. Images from another site need CORS headers; images in `ads/` always work.

Each slot in `ads/ads.json` is `{id, image, link, alt, weight, startDate, endDate, format}`. Dates are `YYYY-MM-DD` in the Africa/Lagos calendar. An empty image shows the built-in “Your brand here” card.

A board counts one impression once it has been in readable range (6m to 70m ahead) for a second during a run. A tap counts a tap and opens `link` when it is set. The counters live on `window.NLR.ads.stats`. Later, send them with `NLR.ads.flush('https://your.endpoint/ads')`, which POSTs the JSON. `NLR.ads.flush()` with no argument just returns a copy.

## Deploy on GitHub Pages

After this is on `main`:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**. Save.
4. The site is `https://pinnaclecryptng.github.io/naija-rush-legends/`.

There is no build command. `index.html` is the entry. Three.js, GLTFLoader, Tone.js, Fredoka, and Plus Jakarta Sans are in the repo. Pixel ratio is capped at 2. If frames stay slow, the renderer first drops its resolution scale, and if they stay slow after that the shadow map turns off. A soft contact disc under the runner remains. A new run resets the road, shop, and gantry positions, so the street does not disappear on the second start.
