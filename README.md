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
| `js/people.js` | the fairies: words, bodies, shadows, clues |
| `js/danger.js` | Snuffs, the loch, duels |
| `js/story.js` | conversation, journal, map, endings, saving |
| `js/sound.js` | music and effects, generated as they play |
| `js/main.js` | the visitor, camera, input, main loop |

The story, characters, art and music are original to this project.

## Picture characters

`js/cutout.js` stands a transparent PNG up in the 3D world, turns it to face the camera, lights it for the time of day and gives it a shadow of its own outline. The visitor uses `art/visitor.png`, which is not in the repository yet; without it the game shows the 3D figure. Menu > Picture character switches back to the 3D figure.
