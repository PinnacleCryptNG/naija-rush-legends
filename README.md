# Naija Legends Rush

A mobile-first endless runner about Nigerian historical legends, set on the streets of Lagos. It is a static site: open `index.html` in a browser, or host the folder on GitHub Pages. There is no build step and no account.

## Play locally

Open `index.html`, or serve the folder so fonts and audio can load:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## How to play

- Swipe left or right to change lanes. Arrow keys or A and D do the same on a keyboard.
- Swipe up, or press the up arrow or W, to jump potholes, generators, and okada.
- Swipe down, or press the down arrow or S, to slide under pedestrian bridges.
- A danfo fills the lane. Move aside.
- Pick up naira notes and bowls of jollof. The road gets faster the farther you go.
- Coins you collect stay on this device and unlock legends. The first legend is free.
- Pause with the button, Escape, or Space. A phone call pauses the run.
- Mute any time. Sound starts after the first tap. If Tone.js does not load, the game still runs with the music silent.

## Daily challenge

Each calendar day has one seeded course and a Lagos twist, such as faster traffic, more danfo, or harmattan haze. Replay as often as you like. Your best for that day is kept until midnight on the device.

## Share

On the game over screen, **Share score** draws an image card. The card includes the line `Played as <legend> on Naija Legends Rush`. **Share** uses the device share sheet when it can send a file. Otherwise **Save image** downloads the PNG, which you can post on X.

## Deploy on GitHub Pages

1. Merge this project to `main` so `index.html` is at the repository root.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose branch `main` and folder **`/ (root)`**, then save.
5. GitHub shows the site URL at the top of that page. For this repository it will look like `https://pinnaclecryptng.github.io/naija-rush-legends/`.

There is no build command. Do not set a custom build if you only want these files served as they are.

## Add a legend

Edit the list in `js/legends.js`. Each entry needs:

- `id` — unique string stored in the save
- `name`, `title`, `years`, `intro` — the intro is the line shown at the start of a run
- `power` — `shield`, `extralife`, `magnet`, `charge`, or `double`
- `powerName`, `powerDesc`
- `unlockCost` — coins required; `0` is free and unlocked for everyone
- `palette` — robe, trim, accent, skin, trouser, jewel
- `silhouette` — `agbada`, `wrapper`, `buba`, `tunic`, or `gown`
- `headwear` — `fila`, `crown`, `gele`, `turban`, or `opobo-cap`
- optional `glasses` and `prop` (`none`, `spear`, or `beads`)

An existing silhouette and headwear need no other change. A new one needs a branch in `js/draw.js` (`legendFigure`). Obstacle patterns live in `js/game.js` if you want new Lagos hazards. Daily modifiers are the `MODS` list in that same file.

These are real historical figures. Keep new writing and costumes respectful, and keep the art as original canvas drawing.

## Files

- `index.html` — pages and the canvas
- `css/styles.css` — layout, using the navy, emerald, gold, and coral palette
- `js/legends.js` — the roster
- `js/game.js` — lanes, speed, obstacles, powers, daily seed
- `js/draw.js` — vector characters and the share card
- `js/audio.js` — Tone.js loop and effects, with a silent fallback
- `js/storage.js` — coins, best scores, and unlocks in `localStorage`
- `js/main.js` — buttons, swipe, keyboard, share
