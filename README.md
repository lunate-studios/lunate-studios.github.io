# Lunate Studios: three looks to choose from

Open `index.html` in a browser and pick one. Each page works on its own, with no build step and no libraries.

| Page | What it is | Main files |
|---|---|---|
| `1-night-road.html` | Scroll to drive past a 3D scene for every game | `assets/js/road.js`, `assets/js/road-scenes.js` |
| `2-big-type.html` | Eight colour bands that open, then a pit of balls you can throw | `assets/js/big-type.js` |
| `3-block-moon.html` | A wall of sliding blocks with a moon that shows each game | `assets/js/block-moon.js`, `assets/js/moon-art.js` |

All three read the same game list (`assets/js/games.js`) and play counts (`assets/js/stats.js`), and share the popup (`assets/js/shared.js`, `assets/css/shared.css`).

Adding a game to `games.js` adds it to all three. For its own look it also needs:

- **Night road:** a scene in `road-scenes.js` (until then it gets a plain one)
- **Big type and Block moon:** a square picture at `assets/img/round/<slug>.webp`
- **Block moon:** the same picture, embedded in `moon-art.js` (until then the moon is a plain colour)

Versions 1 and 3 use WebGL. Without it they fall back to the games' pictures. All three hold still when the visitor has reduced motion turned on.
