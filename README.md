# Lunate Studios

The studio's site: https://lunate-studios.github.io

Scroll to drive past a small 3D scene for every game. It's plain HTML, CSS and JavaScript with no build step and no libraries, so opening `index.html` in a browser is enough to see it.

| File | What it holds |
|---|---|
| `index.html` | The page and all of its styles, kept in one file so the headline shows sooner |
| `assets/js/games.js` | The game list: names, links, text, pictures and colours |
| `assets/js/stats.js` | Play counts from Roblox (made by `tools/update-stats.mjs`, not by hand) |
| `assets/js/road-scenes.js` | The 3D scene for each game |
| `assets/js/road.js` | The road, the truck, the camera and the drawing |
| `assets/js/site.js` | The game popup |
| `assets/fonts/` | The two fonts, Unbounded and Manrope, each with its license. Unbounded only has weights 800 to 900 here, to keep it small |
| `1-night-road.html` | Forwards an old link to the front page |

## Adding a game

1. Add it to `assets/js/games.js`, with its pictures in `assets/img/games/<slug>/`. The list order is the order of the stops. Then run `python tools/small-pictures.py`, which makes the small copies the popup shows under the big picture.
2. Run `node tools/update-stats.mjs` to fetch its play count.
3. Add a scene with the same slug to `assets/js/road-scenes.js`. Until then it gets a plain one.
4. Add its link to the `<noscript>` list in `index.html`.

The 3D needs WebGL 2. Without it, each stop shows the game's picture instead. Everything holds still when the visitor has reduced motion turned on.

## Going easy on batteries

The 3D draws only the stops in sight. It draws at full speed while the truck drives, 30 times a second while it's parked, and not at all once nobody has touched the page for 15 seconds, when the popup is open, or when the window is behind another one. Any touch, scroll, key or mouse movement wakes it. The times are `REST` and `BEHIND` in `assets/js/road.js`.

Some browsers have no graphics chip to draw with, for example when "Use graphics acceleration" is switched off in Chrome's settings. Then the processor has to work out every dot, which is slow and hot. The site notices (`soft` in `assets/js/road.js`), or sees that a computer can't keep up, and holds the scenes still: small pictures while the truck drives, one sharp picture when it stops, and nothing after that. To try it, start a browser with `--disable-gpu`.
