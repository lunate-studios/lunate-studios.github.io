# Lunate Studios

The studio's site: https://lunate-studios.github.io

Scroll to drive past a small 3D scene for every game. It's plain HTML, CSS and JavaScript with no build step and no libraries, so opening `index.html` in a browser is enough to see it.

| File | What it holds |
|---|---|
| `index.html` | The page and its layout |
| `assets/js/games.js` | The game list: names, links, text, pictures and colours |
| `assets/js/stats.js` | Play counts from Roblox (made by `tools/update-stats.mjs`, not by hand) |
| `assets/js/road-scenes.js` | The 3D scene for each game |
| `assets/js/road.js` | The road, the truck, the camera and the drawing |
| `assets/js/site.js`, `assets/css/site.css` | The game popup and shared styles |
| `1-night-road.html` | Forwards an old link to the front page |

## Adding a game

1. Add it to `assets/js/games.js`, with its pictures in `assets/img/games/<slug>/`. The list order is the order of the stops.
2. Run `node tools/update-stats.mjs` to fetch its play count.
3. Add a scene with the same slug to `assets/js/road-scenes.js`. Until then it gets a plain one.
4. Add its link to the `<noscript>` list in `index.html`.

The 3D needs WebGL 2. Without it, each stop shows the game's picture instead. Everything holds still when the visitor has reduced motion turned on.
