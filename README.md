# Vyom Horizon

Fly from orbit to the surface of Mars, step outside and explore on foot. Vyom is a desktop browser game built with Three.js, procedural terrain and synthesized stereo audio.

## First flight

Open `index.html` in Chrome or Edge with the accompanying scripts in the same folder. Enable graphics acceleration. Choose **Balanced** if the frame rate drops.

1. Choose **Select orbit → Mars → Launch here**.
2. Press **L** to descend. After touchdown, press **E** to step outside.
3. Drag to look around. Move with **WASD** and hold **Shift** to run.
4. Press **E** to board, **L** to lift off and **O** to return to orbit.

## Survey mission

Hold **R** for three seconds at a site or in orbit. Scan the eight planets, then Kaal. Progress depends on browser local storage and may start fresh if you move the game.

| Keys | Action |
| --- | --- |
| M / F | Open the map / start or cancel transit |
| Arrows | Steer in space |
| W / S / Shift | Accelerate / brake / boost |
| Space | Respond to a debris warning |
| C / V / H | Cycle camera / recenter / toggle instruments |
| Esc | Pause |

On Jupiter, Saturn, Uranus and Neptune, **L** takes you into the clouds. The Sun and Kaal are orbital destinations only. Each landing site is an artistic landscape about 1.5 km across. Distances and orbital motion are fictional.

## Development

Flight and scanning live in `flight.js`. Orbital scenes use `space.js`, surface exploration uses `ground.js`, and `engines.js` mixes the audio. For performance reports, include the browser, GPU, quality preset, destination and steps to reproduce the issue.

## Credits

Three.js r160 (MIT). Planetary and star textures by [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), combined and color graded in game. Pluto imagery from [NASA/JHUAPL/SwRI, New Horizons](https://science.nasa.gov/image-detail/amf-pia11707/), with unmapped areas extended in the shader.
