# Reference: previous build ("Gamer Edition")

`previous-build.html` is the user's earlier single-file game (2,640 lines, 145 KB). It is a pseudo-3D canvas runner with Tailwind (CDN) and Tone.js (CDN). Screens in `screens/` were captured with system Chrome at 390x844 (2x scaled down to 585x1266). Nothing here is part of the shipped game; it is design/feature reference only.

Test notes: loads and plays with no JS errors. Tailwind CDN and Tone CDN both loaded. Console only shows the Tailwind "don't use CDN in production" warning, an AudioContext-before-gesture warning (the Tone context starts on first tap, which is fine) and two 404s (favicon-type requests). Keys, on-screen buttons and touch swipe all worked (swipe moved lane 2 to 1). I ran to game over (122 m).

**Character art is missing.** `characters/` is empty: the Tripo PNG paths given for this job (`e325e406...png`, `c8a1cb63...png`) do not exist on the box. Only two other PNGs were in the attachments folder, and both are screenshots of the current PR #1 game, so they were not used.

## Screens
- **Menu:** rank badge, cowries bank, Missions button (with count badge), Shop button, mute, radio strip (prev/next station, "+ Add MP3" to play your own tracks), large portrait card of the selected legend (name, era, ultimate text, unlock rule, pro tip), a big green "RUN LAGOS" button, and a 5-card legend picker.
- **Shop (Balogun Market):** Power Okada (80 cowries) and Headstart (150 cowries) consumables. Four upgrades at 5 levels each, costing level x 150: Eyo Sky-Glider (jetpack), Talking Drum Magnet, Aso-Oke Spring Sandals (super jump onto Danfo roofs), Ankara 2x Multiplier.
- **Missions:** 3 active Heritage Missions at a time.
- **HUD:** portrait, score and multiplier badge, cowries, biome and distance, Heritage Ultimate meter, active power-up chips, record-video button, radio-skip button, mute, pause.
- **Pause** and **Game over:** score, cowries earned, bank, a Nigerian Heritage Fact for the legend used, an "enough cowries to unlock X" nudge, and Run Again / Shop / Legends buttons.
- **Headstart prompt** for the first 3.5 s of a run if you own one. There is also an 18 s auto-finishing tutorial video maker and a share modal.

## Controls
- **Keyboard:** arrows or A/D move lane, up/W/Space jump, down/S slide, B/Shift Power Okada, E/F ultimate, P/Esc pause.
- **Touch:** swipe, plus on-screen buttons (left, right, slide, jump, ULT, RIDE).

## Legends, ultimates and unlocks
Only Macaulay is free. Each other legend unlocks by buying with cowries **or** by a milestone. The ultimate meter fills by about 4.5% per cowry and lasts 6 s when triggered (speed x1.32, invincible).

| Legend | Ultimate | Buy | Or milestone |
|---|---|---|---|
| Herbert Macaulay | Press Wave Dash (smash traffic) | free | starter |
| Queen Moremi | Sacred Edi Flame (burn barriers into bonus cowries) | 300 | 650 m in one run |
| Queen Amina | Zazzau War Charge (smash through Danfos) | 650 | 3 Heritage Missions done |
| Funmilayo Ransome-Kuti | Pioneer Roadster (turbo invincible drive) | 1,100 | 1,400 m in one run |
| King Jaja of Opobo | Opobo Gold Vortex (pulls all cowries at 3x value, invincible) | 1,800 | 6 Heritage Missions done |

Each legend has a bio, era line and a historical fact shown at game over. Portraits are hand-made SVG, and the runner is drawn with per-legend colours and props.

## Heritage missions and permanent multiplier
- There are 9 mission templates, 3 active at a time. Examples: collect 35 or 75 cowries in a run, jump 8 times, slide under 5 obstacles, run 450 m or 900 m, land on 2 Danfo roofs, use a Power Okada, use an ultimate. Each pays a cowry reward of 100 to 260.
- Completing all 3 gives **RANK UP: the permanent score multiplier goes up by +1x**. It is saved and shown in the HUD and menu. Ankara 2x doubles it for a time.
- The count of missions completed also unlocks Amina (3) and Jaja (6).

## Radio, biomes, obstacles
- **Radio (Tone.js):** 3 procedural stations: Lagos Hype (Afrobeats, 114 bpm), Highlife Classics (Palmwine, 104 bpm), Eko Night Cruise (Alté, 98 bpm). Users can also upload their own MP3s.
- **Biomes** change every 500 m: Lagos Golden Hour, Abeokuta Olumo Rock, Zazzau Harmattan, Lagos Neon Night, each with its own sky, ground and sun.
- **Obstacles:** Danfo buses (many have a **roof ramp** so you can run on the roof and collect cowries up there), Keke Napep, low barriers (jump), overhead gantries with road signs such as Third Mainland or Oshodi-Ikeja (slide). Scenery includes shops like Mama Put and Suya Spot, palms and a skyline.
- **Power-ups:** magnet, shield, 2x, Spring Sandals, and Sky-Glider (flies above traffic on a cowry ribbon).
- **Power Okada:** an 18 s hover-ride with crash protection, owned as a consumable (start with 3).
- **Speed:** 24 rising to 56. Waves of 1 to 2 blocked lanes with one open lane, and an open-lane pickup or coin line.

## Worth carrying over to PR #1
- **The 3-point perspective road and world.** It has depth, a sun, a skyline, signs and shops. This is the biggest visual gap versus PR #1's flatter look.
- **Danfo roof ramps and roof running**, with cowries placed on roofs.
- **Ultimate meter** and per-legend ultimates, and the Power Okada rescue ride.
- **Heritage Missions with a permanent multiplier** (strong retention loop), and **milestone unlocks** (distance or missions) as an alternative to buying.
- **Biome changes** every 500 m, with toasts.
- **Radio stations** with a skip button.
- **Heritage Fact on game over** for each legend, and the "you can afford X" unlock nudge.
- **Shop** with upgrade levels.
- **Mobile layout** with on-screen buttons and Nigerian-flavoured copy and dressing (Mama Put, Suya Spot, destination signs). The UI polish is nicer: green/gold/purple buttons and a flag-stripe card edge.

## What it does poorly
- Menu is cramped on a phone: the stacked top cards (rank, bank, missions, shop, mute, radio) push the character and the Run button down, and the legend grid is cut off below the fold.
- HUD overflows the 390 px width: the pause button is clipped at the right edge, and the record, music and mute buttons are all crammed in one row.
- Mobile runner view is very zoomed. The character is large and low, and there is a lot of empty tarmac, so obstacles are hard to read until they are close.
- The runner is drawn from behind with generic shapes. Characters are hard to tell apart in play (the menu portraits are small SVGs). This is where the Tripo renders could help.
- Locked legends show only a padlock, so you cannot see who they are.
- No daily challenge and no X share card (it has a share modal and video recorder instead).
- Heavy runtime dependencies: Tailwind CDN script (not for production), plus Tone, Google Fonts and a MediaRecorder feature.
- One 145 KB single file with no separation.
