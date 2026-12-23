# Thistlewake

An original open-world game for the browser. You are a visitor on a fae island shaped like Britain, where the lamps have been put out and nobody is quite who they say they are.

## Play

Open `index.html` in a browser (it needs a connection, to fetch three.js and two fonts), or serve the folder:

```
npx serve .
```

| Key | Does |
| --- | --- |
| W A S D, drag | walk, look |
| Shift, Space | run, jump |
| E | speak, wake a lamp, pick up |
| F | raise your lantern |
| M, J, Esc | map, journal, menu |

On a phone, the left thumb walks and the right thumb looks.

## How it works

- **Eight lamps**: Dover, London, Salisbury, Eryri, Sherwood, York, Edinburgh, Orkney. Waking one makes it a safe place and a travel point.
- **Ten fairies**: each tells you three things, and one is a lie. By lamplight their shadow shows what they really are, and a clue to each lie is hidden on the island. A wrong guess hurts.
- **Bargains**: some offers are useful. They all cost something.
- **Night**: the Snuffs hunt you outside lamplight. Three knights will fight to keep their secret.
- **Four endings**. The best one needs every truth.

## Files

| File | Holds |
| --- | --- |
| `js/terrain.js` | the island's shape, roads and ground colour |
| `js/places.js` | towns, ruins, lamps, collision |
| `js/nature.js` | sky, sea, woods, grass, animals |
| `js/drawn.js` | drawn trees, objects, street lamps and fairies |
| `js/people.js` | the fairies: words, bodies, shadows, clues |
| `js/danger.js` | Snuffs, the loch, duels |
| `js/story.js` | conversation, journal, map, endings, saving |
| `js/sound.js` | music and effects, generated as they play |
| `js/main.js` | the visitor, camera, input, main loop |

The story, characters, art and music are original to this project.

## Picture characters

`js/cutout.js` builds cut-paper puppets out of flat drawings. The visitor has a front, a side and a back view, and turns between them depending on which way they walk. Legs, lantern and sword are separate parts; hair and coat bend in the shader. The drawing is lit for the time of day and casts a moving shadow of its own outline.

The parts are packed into `art/visitor.png`, which is not in the repository yet; without it the game shows the 3D figure. Menu > Picture character switches between the two.

## Painted ground, plants and sky

- `art/ground.jpg`: a square picture that repeats, laid over the island's own colours (`js/terrain.js`).
- `art/plants.png`: six plants side by side on a clear background: tall grass, dead grass, thistle, fern, pale flowers, bramble (`js/nature.js`).
- `art/sky.jpg`: grey storm clouds that wrap around the island and are tinted by the hour (`js/nature.js`).

If a picture is missing, the plain ground, grass or sky is used instead.

## Painted walls

`art/walls-<town>.jpg` holds three flat house walls side by side: two with doors, one for the sides. `T.wallArt` in `js/places.js` lists the towns that have one and where each floor starts. Bright amber areas turn to dark glass by day and glow at night. Towns without a picture keep their plain walls.

`walls-dover.webp` works the same way. `clock-london.webp` is one side of the clock tower (door, storeys, clock) and `light-dover.webp` is the lighthouse wall, which goes round twice.

## Drawn surfaces

Square pictures that repeat. Each is divided by its own average colour, so every town keeps its tint.

- `roof`, `stone`, `wood`, `rock` (`.webp`): roofs, walls, jetties and boats, standing stones (`SURF` in `js/places.js`).
- `snow`, `shore`, `rock`, `road` (`.webp`): mountain tops, beaches, cliffs, and cobbles on roads and town squares (`js/terrain.js`).

## Drawn things

All in `js/drawn.js`. They are flat cut-outs that stand in the world, take its light and cast shadows.

- `art/trees.webp`: oak, autumn oak, bare tree, pine, willow, hawthorn.
- `art/props.webp`: street lamp, signpost, gravestone, two fences, crates, well, ruined arch, rowing boat.
- `art/tam.webp`: front, side and back of Tam Tansy. To give another fairy a picture, add an entry to `T.dolls`.

`python3 tools/art.py` turns a raw picture into one of these files (it needs OpenCV and NumPy). If any picture is missing, the plain shapes are shown in its place.
