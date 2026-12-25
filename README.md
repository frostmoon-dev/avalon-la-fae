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
| `js/models.js` | houses and landmarks made in Blender (generated, do not edit) |
| `js/nature.js` | sky, sea, mist, woods, grass |
| `js/drawn.js` | drawn trees, objects, street lamps and fairies |
| `js/wild.js` | beasts, the loch creature, townsfolk, and the clutter of towns and woods |
| `js/people.js` | the fairies: words, bodies, shadows, clues |
| `js/danger.js` | Snuffs, the loch, duels |
| `js/story.js` | conversation, journal, map, endings, saving |
| `js/sound.js` | music and effects, generated as they play |
| `js/main.js` | the visitor, camera, input, main loop |

The story, characters, art and music are original to this project.

## Picture characters

`js/cutout.js` builds cut-paper puppets out of flat drawings. The visitor has a front, a side and a back view, and turns between them depending on which way they walk. Legs, arms, lantern and eyelids are separate parts; hair, ribbon and skirt bend in the shader. The drawing is lit for the time of day and casts a moving shadow of its own outline.

The parts are packed into `art/visitor.webp`. `python3 tools/visitor.py` cuts them out of a three-view drawing and prints the table for `T.visitorRig`. Without the picture the game shows the 3D figure. Menu > Picture character switches between the two.

## Painted ground, plants and sky

- `art/ground.jpg`: a square picture that repeats, laid over the island's own colours (`js/terrain.js`).
- `art/plants.png`: six plants side by side on a clear background: tall grass, dead grass, thistle, fern, pale flowers, bramble (`js/nature.js`).
- `art/sky.jpg`: grey storm clouds that wrap around the island and are tinted by the hour (`js/nature.js`). `art/night.webp` takes over after dark; its stars twinkle.
- `art/sea.webp`: waves for the sea and the lakes, in two moving layers. `art/mist.webp`: six wisps, white on clear.
- `art/map.webp`: the map screen. It must cover x -817 to 817 and z -1120 to 1060. `art/title.webp`: behind the title.

If a picture is missing, the plain ground, grass or sky is used instead.

## Painted walls

`art/walls-<town>.jpg` holds three flat house walls side by side: two with doors, one for the sides. `T.wallArt` in `js/places.js` lists the towns that have one and where each floor starts. Bright amber areas turn to dark glass by day and glow at night. Towns without a picture keep their plain walls.

`walls-dover.webp` works the same way. `clock-london.webp` is one side of the clock tower (door, storeys, clock) and `light-dover.webp` is the lighthouse wall, which goes round twice. `cathedral-salisbury`, `minster-york`, `gate-york` and `castle-edinburgh` (`.webp`) each hold a front, a side and a tower wall for one landmark; `glass` in `T.wallArt` says which colour lights up at night.

## Buildings from Blender

`tools/build_models.py` builds every house, church, tower, town wall, bridge arch and standing stone in Blender and writes `js/models.js`. Windows, doors and beams in the painted walls are listed in the script by their place in the picture, and are pushed in or out of the wall there. Soft shadows are baked into the corners.

```
python3 -m venv v && v/bin/pip install bpy numpy
v/bin/python tools/build_models.py
```

The detailed buildings show when you are near a town; from far away, or if `js/models.js` or a wall picture is missing, simple ones stand in for them (`T.livePlaces` in `js/places.js`).

## Drawn surfaces

Square pictures that repeat. Each is divided by its own average colour, so every town keeps its tint.

- `roof`, `stone`, `wood`, `rock`, `thatch`, `bark` (`.webp`): roofs, walls, jetties and boats, standing stones, cottage roofs, the giant oaks (`SURF` in `js/places.js`).
- `snow`, `shore`, `rock`, `road` (`.webp`): mountain tops, beaches, cliffs and roads (`js/terrain.js`).
- `forest`, `heather`, `mud`, `chalk`, `paving` (`.webp`): woodland floor, moors, marsh and lake edges, the white cliffs, town squares.

## Drawn things

In `js/drawn.js` and `js/wild.js`. They are flat cut-outs that stand in the world, take its light and cast shadows.

- `art/trees.webp`: oak, autumn oak, bare tree, pine, willow, hawthorn.
- `art/props.webp`: street lamp, signpost, gravestone, two fences, crates, well, ruined arch, rowing boat.
- `art/<fairy>.webp`: front, side and back of each fairy, and of the Snuffs. `T.dolls` says where the eyes, hems and glowing parts are. They breathe, blink, turn, and lean into a strike in duels.
- `art/small.webp`, `art/town.webp`: small wild things and town objects. `art/animals.webp`, `art/loch.webp`, `art/folk.webp`: beasts (all facing right), the loch creature, townsfolk.

`python3 tools/art.py` turns a raw picture into one of these files (it needs OpenCV and NumPy). If any picture is missing, the plain shapes are shown in its place.
