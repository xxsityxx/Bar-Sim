# Bar-Sim

(Formerly BarShift Rush.) A 2D, time-pressure bartending game built on the Bar-Shift Academy curriculum. It's realistic: real specs, real guests, real consequences.

It runs in the browser on a computer (1-4 players on one screen) and on a phone or tablet (one player, touch controls). On bar-shift.com it is the members-only **Bar-Sim** tab.

## Run it

```bash
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open http://localhost:8777. Opening `index.html` directly from disk also works in most browsers. Any static server works (`python -m http.server`); add `?touch=1` to the address to try the touch controls with a mouse.

## What's in it

- **Six bars, six cocktail cultures:** American Dive, Mexican Cantina, Tiki, Italian Aperitivo, LGBTQ+ Dance Club and Modern Lounge. That's 29 drinks, with specs taken from the Level 1 course.
- **Five difficulty levels, set by menu size:**

  | Level | Menu | Tips | Career unlock |
  |---|---|---|---|
  | ★ Rookie | the bar's 3 simplest drinks | ×0.9 | always |
  | ★★ Bartender | 5 drinks from the bar's menu | ×1.0 | always |
  | ★★★ Head Bartender | the bar's full menu | ×1.1 | after 3 shifts |
  | ★★★★ Bar Manager | full menu + 6 random off-menu drinks from other bars | ×1.25 | after 6 shifts |
  | ★★★★★ Master Mixologist | all 29 cocktails, at any bar | ×1.4 | after 10 shifts |

  The stations only stock what the shift's menu needs, so harder levels also mean fuller stations. Quick Play and Training let you pick any level.
- **The bar:** guests stand at the bar top along the top of the screen. Under it, facing them, are **2 wells** with the sink and the glass washer between them. A well is one stainless cocktail station: the **rail** (a steel drip mat) along the top, the garnish tray with the prep top (Tools) in front of it, the ice bin, the soda gun on the right, and the bottles along the front, **mixers on the left half and liquor on the right**. On the wall behind each well are a glass rack and a POS. One or two bartenders take a well each; with three or four they share, each with their own place on the rail. Ice, bottles, mixers and garnish are stocked per well, so the barback restocks each one. A bartender can use either well but only ring in at their own POS (a POS nobody is assigned to is free to use).
- **Drink building:** drinks are built **on the rail**, not in the hand. Pick the shaker tin or mixing glass from Tools, or a glass from the rack: it goes on the rail, and ice, mixers, liquor and soda go into it there (a ring marks what the next ingredient goes into). Hold on Tools, or on the tin, to shake or stir; pick a glass and the tin is strained into it; garnish; then **click (or tap) the guest it is for**: the bartender takes it off the rail and hands it over, and walks there by themselves if the guest is further along (`tendGuest()` in `js/shift.js`; moving cancels it). The sink tips out whatever is on the rail. Drinks are graded on the **combination** of ingredients, plus glass, ice, method and garnish. Measures still appear in the recipe book as real-world reference.
- **Watch the tin:** frost creeps up the tin (or mixing glass) as you shake or stir. When it glows and sparkles, it's ready. Keep going and it turns blue and drips, which means over-diluted and a point penalty.
- **Guests:** they stand at the bar, hold their drink while they sip it, and set the empty glass back on the bar. Somebody has to bus it to the washer, or the clean ones run out. It does not stop that guest being served.
- **Ring it in:** serving doesn't make money until you ring the drink in at the POS. If the guest leaves first, it's a free drink and a complaint.
- **Speed scoring:** every shift is **5 minutes**. Score = sales + tips (rung in at the POS), and tips depend heavily on speed: a guest served instantly tips about 5× more than one left waiting. A sent-back drink earns nothing. Serving a minor (−$50) or an intoxicated guest (−$25) brings 3 cops sprinting in, with sirens: the bartender drops what they were holding and is stuck in a cartoon brawl cloud for 3 seconds. Your personal best is saved for each bar and difficulty.
- **Responsible service:** card guests flagged "ID?" and cut off intoxicated guests.
- **Barback:** ice, bottles, juice and garnish run out, and dirty glasses pile up. The barback restocks from the stockroom and buses glasses to the washer. Everyone can sprint on a stamina bar, and barbacks sprint fastest. But if a sprinting barback crashes into a bartender, the bartender hits the floor and smashes whatever they were holding. If no human picks barback, an AI barback works the shift.
- **Multiplayer (1–4, same screen):** in **Co-op**, everyone works one shared score toward a crew best. In **Sales Battle**, each bartender keeps their own score and the highest one wins.
- **Career:** wages and tips, daily living costs, weekly rent (go broke and you're evicted), a gear shop, and bar certifications to unlock new venues.
- **Training mode:** specs printed on every ticket and extra guest patience.
- **Dress your bartenders:** P1–P4 each pick a skin tone, hair, facial hair, tattoos, top, waistcoat, jacket, apron, bottoms, shoes, hat, glasses, tie, necklace, earrings, nose ring, watch and something for the belt. Every piece is its own layer cut to the same body, so anything goes with anything; eight ready-made bartenders are a starting point. Guests get random looks from the same wardrobe. Seven expressions: focused while mixing, goofy when sprinting, happy on a perfect drink, frustrated when one is sent back, a wink on ring-in, surprised when knocked down.

## Controls

| | Move | Use station (press = add, hold = shake/stir) | Guest across the bar (serve, clear glass, check ID, cut off) | Sprint |
|---|---|---|---|---|
| P1 | WASD | Space / E | Q | Left Shift |
| P2 | Arrows | Enter | / | Right Shift |
| P3–P4 | Gamepad stick | A | X | B / RT |

Tab (or gamepad Y) opens the recipe book; the bar keeps running while it's open. Esc (or Start) pauses.

### Mouse (player 1)

Standing at a well, click the part you want: garnish, tools, ice, mixers, liquor, soda or the rail. Nobody has to shuffle along the bar for it. Hold the button on Tools, or on the tin, to shake or stir. Click a line of a list to pick it, or away from the list to close it. The glass rack, POS, sink and washer work the same way when they are within reach. **Click any guest, near or far, to serve them the drink you made**; the same click checks an ID, cuts them off or clears their empty glass when that is what they need, and the sign on them says which. Walking is otherwise still on the keys.

### Phone and tablet (one player, landscape)

A phone (short side under 600 px) gets a **compact bar**: the same 2 wells, 8 guests and rush, but a shorter bar with bigger wells, so everything is drawn much bigger; the canvas widens to fill the screen and a strip on the right is kept clear for the buttons. Orders show as small tickets, drink lists as finger-sized tiles, and in Training the recipe is on the scoreboard. The layout is chosen when a shift starts: `setLayout()` in `js/shift.js` (sizes and stations), `geometry()` in `js/render2d.js` (where it all lands on the screen), `measure()` in `js/touch.js` (text sizes). Tablets and computers get the full-length bar.

| | |
|---|---|
| Walk | drag anywhere on the bar (a joystick appears under your thumb), or tap the floor to walk there |
| Use a station | tap it (part of a well, the glass rack, the POS...): if it is out of reach you walk there first, then its list opens. Press and hold on Tools, or on the tin, to shake or stir. Tap an item to pick it; tap anywhere else to close the list (and carry on with that tap) |
| USE button | does what Space does; hold it at Tools to shake or stir |
| Tap a guest | serves them the drink you made, wherever they are along the bar (or clears a glass, checks ID, cuts off) |
| GUEST button | the same, for the guest in front of you, like Q |
| RUN button | sprint while held |
| Book, Pause | top right, under the scoreboard |

Held upright, the game asks to be turned and pauses the shift. It also pauses when the tab or app loses focus. Text and boxes are drawn bigger on touch (`K()` in `js/draw.js`).

## Code layout

| File | What |
|---|---|
| `js/data.js` | Ingredients, glassware, garnishes, recipes, venues, economy, upgrades. Most balancing happens here. |
| `js/shift.js` | Gameplay: stations, drink building, grading, guests, barback AI, scoring, Sales Battle. |
| `js/render2d.js` | The game view (`View`): the room, bar, stations, people and effects, all drawn on 2D canvases, and what a tap lands on. |
| `js/draw.js` | Drawing helpers, glassware and garnishes, the HUD, tickets, panels and pop-ups. |
| `js/characters.js` | The wardrobe (`LOOK_OPTIONS`), the eight ready-made bartenders (`PRESETS`), saved looks, and the people themselves, drawn from three sides in every pose. To add an item: add it to `LOOK_OPTIONS` and draw it in that slot's function; the wardrobe screen and the guests pick it up. |
| `js/title.js` | The title screen: the "Bar-Sim" lettering (each letter is a glass with a drink in it; `LETTERS`), the menu and its little pictures (`PICTURES`), and what the crew does for each line (`ACTS`). Three layouts: computer, phone held sideways, and upright. Someone who asks their device for less motion gets it standing still. |
| `js/menus.js` | The look every other menu shares with the title (`page()`): a heading in the same lettering, someone from the crew looking over the page with something to say (`say()`), and the little pictures that come alive when you point at them (`PICS`). |
| `js/ui.js` | What is on each menu: crew setup, the career and its save, wardrobe, recipe book, shift reports, pause. |
| `js/input.js` | Keyboard + gamepad mapping for 4 players. Touch is merged into player 1 here. |
| `js/mouse.js` | The mouse for player 1: click a part of the well, a list line or a guest; hold to shake. Steps aside once touch is in use. |
| `js/touch.js` | Touch controls: floating joystick, USE / GUEST / RUN, tap-to-walk, tap-to-use, hold-to-shake, tap a drink-list item, rotate prompt, full screen. Only active on touch screens (or `?touch=1`). |
| `js/audio.js` | Placeholder synthesized SFX, plus the looping bar chatter and the music, all from `audio/`: the menu theme (`MENU_THEME`), and under a shift the bar's own song (`music` in `VENUES`, `js/data.js`; all six have one) or, for a bar without one, the muffled `SHIFT_MUSIC`. The sound on/off choice is remembered. |


## Art direction

Everything follows the "Bar-Sim Character Customization" sheet: warm paper, cocoa lettering (Grandstander, from Google Fonts), mustard headings, mint labels, flat gouache colour with a soft shaded edge, and outlines that are a darker tone of the colour they go round (`lineOf()` in `js/draw.js`), never black. Shared colours are at the top of `js/draw.js` and `css/style.css`; each bar's palette and wall are in `VENUES` (`pal`) and `wallArt()` in `js/render2d.js`.

## How the view stays light

The game used to be drawn in 3D (Three.js), which was too heavy for phones. It is now flat 2D, with nothing to download but the scripts:

- **`#bg`** is painted once per shift: the room and the bar. A station on it is repainted only when its look changes (ice level, bottles, a glass put down).
- **`#game`**, on top, is redrawn every frame, but people, tickets, name tags, drink lists and the scoreboard are kept as ready-made pictures and redrawn only when they change (a walk is 12 pictures per stride). `View.stats` counts the redraws.
- When adding something to a picture, add whatever it depends on to its key (`stationKey()`, `person()`, `layer()`), or it will not update.
- If frames keep arriving late, `watchSpeed()` in `js/main.js` draws the picture a little softer.

`archive-3d/` keeps the 3D version's parts: the Blender file and scripts, the exported models, Three.js and `render3d.js`. The game does not load any of it. The last playable 3D version is commit `2e00566`.

## On the website

Bar-Shift keeps a same-origin copy of the game in its `bar-sim/` folder (index.html, css/, js/, audio/) and shows it in a signed-in-only Bar-Sim tab, in an iframe (`bar-sim/index.html?embedded=1`). Change the game here, push it, then copy those files into Bar-Shift's `bar-sim/` (`node scripts/sync-bar-sim.mjs`) and commit the result on a `work/` branch. While embedded, the game tells the page when a shift starts and ends (`postMessage` `barsim-playing`), so on a phone held sideways the site's top bar steps aside during play. Saves (career, bests, looks) live in the browser's localStorage under `barsim_*`; the old `barshift_rush_*` keys are still read.

## Road to Steam

1. **Wrap it as a desktop app** with Electron (or Tauri), which gives you a Windows/Mac/Linux build.
2. **Add Steamworks** via [steamworks.js](https://github.com/ceifa/steamworks.js) for achievements, cloud saves (replace `localStorage` in `ui.js`), and the overlay.
3. **Online play:** local co-op already works online through Steam **Remote Play Together**, with no extra code. True online netcode can come later.
4. **Art and audio pass:** sound effects in `audio.js` are still synthesized placeholders; the menu theme, the bars' own songs, bar chatter and shift music are real tracks.
5. **Steam setup:** Steamworks partner account ($100 app fee), store page, capsule art and a trailer.
