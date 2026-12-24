// Thistlewake: who lives here, what they say, and what their shadows say instead.
// claims: three things each fairy swears to. "lie" is the index of the false one.
{
const T = TW;
T.people = [
  { id: 'tam', name: 'Tam Tansy', title: 'Pedlar of doors', place: 'dover', x: 508, z: 694, tall: 2, pitch: 330,
    greet: 'A visitor! Good coat, wet boots, no idea at all. Oh, you are going to do well here. Tam Tansy. I sell doors. You will want one eventually, everybody does.',
    topics: [
      ['What is this place?', 'The island, after dark got into it. The queen had every lamp put out, and since then nobody can be quite sure who they are talking to. Wake the lamps and folk will thank you. Mostly.'],
      ['Is it dangerous?', 'Only at night, and only outside, and only if you are noticed. Tall reed things with iron hats. We call them Snuffs. Stay in lamplight and they cannot touch you. If one gets close, raise your lantern in its face.'],
      ['Any advice?', 'Fairies will tell you three things and one will be a lie. It is only manners. By lamplight you may look at our shadows, if you want to be rude about it.']],
    claims: ['I was born on this island and I have never once left it.', 'The ferry waits for the visitor it brought, and for nobody else.', 'I have sold a door to every household from here to Orkney.'], lie: 1,
    shadow: 'A hare, sitting very upright on a packed suitcase, both ears turned toward the sea.', shadowHint: 'His shadow is a hare. There is a hare cut in the chalk, west of London and south of the river.',
    clue: { name: 'A ferry ticket', x: 150, z: 702, text: 'Pinned under a stone at the hare\u2019s eye. One passage out. The passenger\u2019s name is yours. The signature is a paw print.' },
    truth: 'All right. All right. The ferry takes a name, it does not check a face. I have been the painted hare on that hill for six hundred years and I wanted to see one other shore. I was going to be you. You would have made a lovely hare.',
    after: 'You could still leave the ticket somewhere I might trip over it. No? No. Quite right.',
    bargain: { ask: 'Carry your name for you while you walk? It is heavy, and I know every road. I will mark the lost places on your map in return.', yes: 'There. Lighter already, are you not? Do not trouble to ask for it back.', gain: 'The lost places are marked on your map.' } },
  { id: 'nan', name: 'Mudlark Nan', title: 'She who minds the river', place: 'london', x: 363, z: 640, tall: 1.7, pitch: 190,
    greet: 'Mind the edge, my duck. It is slippery just there. And there. Everywhere you are standing, really.',
    topics: [
      ['What happened to London?', 'River wanted it. They bargained it down to the streets, and kept the bridge. So up they all went, house on top of house, and I got the downstairs.'],
      ['What do you do here?', 'I keep what the water brings me. Spoons. Bells. Shoes. You have very good shoes.'],
      ['Who guards the bridge?', 'Dame Gannet. Stood there so long the pigeons gave up on her. Never blinks. Ask her when she last had a letter.']],
    claims: ['There were streets under this water, and I know all their names.', 'I have never set foot on the bridge.', 'Every shoe I own came to me empty.'], lie: 2,
    shadow: 'Hands. Far too many hands, all reaching up, and each one holding a shoe by the laces.', shadowHint: 'Her shadow is all hands and shoes. Search the south bank, across the bridge.',
    clue: { name: 'Forty left shoes', x: 314, z: 694, text: 'Set out in a neat row above the tideline. Every one is still laced, and tied in a double bow. Nobody steps out of a shoe without untying it.' },
    truth: 'They slip, my duck. I only ever wait where it is slippery. It is lonely, a drowned city, and people do not come down unless they are fetched. I will put the railings back. I took those too.',
    after: 'Railings are up. It is very quiet. Come and tell me the names of streets sometimes, from up there.',
    bargain: { ask: 'Swap me your left shoe for one of mine? River leather. You will run like water downhill.', yes: 'Snug? It has had a lot of wearing in.', gain: 'You run faster.' } },
  { id: 'gannet', name: 'Dame Gannet', title: 'Knight of the Bridge', place: 'london', x: 345, z: 631, tall: 2.9, pitch: 240, knight: 'spear',
    greet: 'Halt. State your weight, your business, and whether you intend to be on the bridge for long.',
    topics: [
      ['Who do you serve?', 'Queen Hollin, who sits in the high house at Edinburgh. There were three of us sworn: I to the bridge, Yarrow to the wall, Cairn to the mountain.'],
      ['What is the queen like?', 'Exact. She keeps a ledger. If you ever owe her a thing, pay it before she has to turn a page.'],
      ['Do you not get tired?', 'The question is not on my list of questions.']],
    claims: ['I swore to hold this bridge until the queen relieved me.', 'I have not slept since the day I swore it.', 'In all these years the queen has never sent for me.'], lie: 2,
    shadow: 'A seabird on a perch inside a cage. The cage door is wide open. The bird is not looking at it.', shadowHint: 'Her shadow is a bird that will not leave its cage. Seabirds nest in the broken arches at Whitby, on the east coast.',
    clue: { name: 'Seven royal letters', x: 238, z: 21, text: 'Tucked in a gull\u2019s nest, seals unbroken. You can read the last line through the paper: You are relieved. Please come home. H.' },
    truth: 'Seven letters. Yes. I knew what they said by the weight. If I am relieved then I am a woman on a bridge in a silly helmet. I have turned travellers into the river so that there would be something to guard against. Take my oath. I am done with it.',
    after: 'I slept. It was extraordinary. Is it always like that?' },
  { id: 'pell', name: 'Verger Pell', title: 'Mender of the sky', place: 'salisbury', x: 98, z: 787, tall: 2.4, pitch: 280,
    greet: 'Quietly, please. It is a very old sky and it tears when people shout.',
    topics: [
      ['What is the spire for?', 'It is a needle, of course. One hundred and four yards. We had the thread spun out of evening.'],
      ['What are the stars?', 'Where the moths got in. I should not look at them for too long. Something may be looking the other way.'],
      ['Who are the stones on the plain?', 'Pincushions. I leave my spare reels there. That is, I used to. Do not go and look.']],
    claims: ['The stars are only holes.', 'Every evening I climb the spire and mend what the day has worn through.', 'The thread is nearly all gone.'], lie: 1,
    shadow: 'A small stooped man holding a pair of scissors twice his own height. The blades are open.', shadowHint: 'His shadow carries scissors, not a needle. He mentioned leaving reels at the stone circle, north-west of the spire.',
    clue: { name: 'A reel of sky', x: 28, z: 688, text: 'Wound tight with pale blue thread that smells of rain. The end is not frayed. It has been cut.' },
    truth: 'I unpick it. A little each night. The dark does not break in, visitor, it is let in, by me, with these. I only wanted to see what was behind. Would you not? Four hundred years of the same blue ceiling. I will start sewing. I do remember how.',
    after: 'Nine inches done. At this rate I shall be finished shortly after the end of the world.',
    bargain: { ask: 'Let me snip one hour off the end of your life? You would not miss it. I will wind it into your lantern as wick.', yes: 'Snip. There. That was a dull one anyway.', gain: 'Your lantern holds one more flare.' } },
  { id: 'cairn', name: 'Sir Cairn', title: 'Knight of the Mountain', place: 'eryri', x: -179.5, z: 350, tall: 3.8, pitch: 95, knight: 'slam',
    greet: 'VISITOR. Visitor. visitor. Forgive the echo. It likes to have the last word, and I have learned to let it.',
    topics: [
      ['Why stand up here?', 'Every word said on the island comes up the valleys in the end. I catch them. The queen used to send me her messages, and I would call them out from the summit.'],
      ['What started the quarrel?', 'A message. One household sent word to another. The word that arrived was not a kind one. After that they fought by lamplight for a year.'],
      ['Are you made of stone?', 'I am made of what was left on me. People climb, they are sorry about something, they add a stone.']],
    claims: ['I was a small man once. Grief stacks.', 'I have not come down since the lamps went out.', 'I repeat exactly what was said to me, and nothing else.'], lie: 2,
    shadow: 'A small child, sitting down, with both hands pressed over its ears.', shadowHint: 'His shadow refuses to hear something. The other high snow is far north, in the Cairngorms. Something hunts there even by day.',
    clue: { name: 'A slate letter', x: -180, z: -527, text: 'Scratched in a careful hand: Cairn, the words I gave you were "forgive me". What did you tell them I said?' },
    truth: 'It was windy. I did not hear. I was ashamed to ask twice, and so I made something up, and it was cruel because I was cold. They fought for a year over a thing I invented. She said "forgive me". There. I have finally delivered it.',
    after: 'It is lighter up here. Somebody took a stone away. I think it was you.' },
  { id: 'aunt', name: 'Aunt Oakapple', title: 'Head of the standing household', place: 'sherwood', x: 202, z: 297, tall: 1.8, pitch: 260,
    greet: 'Come in, come in, wipe your feet on the moss. Everyone, say good day. There, did you hear them rustle? They like you.',
    topics: [
      ['Who lives here?', 'My sisters, their husbands, eleven cousins, and Bertram, who we do not discuss. All standing where you see them. Oaks are great homebodies.'],
      ['Which of them is lying?', 'Oh, you have been reading lamp-stones. None of my trees has ever told a lie, dear. That is a perfectly true thing to say.'],
      ['It is very quiet.', 'Is it? I will have a word with them. There. Better?']],
    claims: ['An oak that tells a lie drops every leaf it has.', 'My whole family is alive and well, and all of them are pleased to meet you.', 'There is always room here for one more.'], lie: 1,
    shadow: 'One woman, alone, with her arms raised. From each finger a string runs up and out of the light.', shadowHint: 'Her shadow is pulling strings. Follow the edge of the forest to the south-west.',
    clue: { name: 'A ball of root-twine', x: 152, z: 352, text: 'The twine runs up into the nearest oak and is tied to a branch. You pull it. The tree waves. There is nothing inside the bark but dust.' },
    truth: 'It was the first winter without lamps. Oaks need to see each other. I thought, if I keep the branches moving, nobody will have to be told. Then I thought, if I had just one new sapling. Someone with nice warm feet. You should not have stood still so long, dear. I am sorry I noticed.',
    after: 'I let the strings go. It turns out some of that rustling was not me at all.',
    bargain: { ask: 'You are cold. Swallow this acorn, dear. It will put some oak in you.', yes: 'Good. Now, do not stand in one place for too long.', gain: 'You have two more nerve.' } },
  { id: 'yarrow', name: 'Sir Yarrow', title: 'Knight of the Wall', place: 'york', x: 200, z: 179, tall: 2.7, pitch: 150, knight: 'sweep',
    greet: 'Welcome to York, the safest town in the world. In you come. Do not worry about the noise behind you, that is only the gate.',
    topics: [
      ['Who built the wall?', 'The townsfolk did, in one night, when the lamps failed. I only suggested where the doors should go. And which way they should open.'],
      ['Where is everybody?', 'Indoors. They are always indoors. It is the secret of their excellent health.'],
      ['That is a large key.', 'It is a large responsibility.']],
    claims: ['The wall is there to keep the Night out.', 'Mine is the only key in York.', 'Nobody has been lost from this town in a hundred years.'], lie: 0,
    shadow: 'A key, taller than a man, turning in a lock. The keyhole is on the outside of the door.', shadowHint: 'His shadow locks doors from the outside. York ironwork was once sent north, to the Emperor\u2019s Wall.',
    clue: { name: 'A bolt from York', x: 38, z: -69, text: 'Stamped with the city\u2019s mark, one of a pair for the main gate. The fittings are plain enough. It was made to be shut from the outside.' },
    truth: 'They kept leaving. One at a time, to look for lamps. And they did not come back, visitor, not one. So I turned the locks around. A hundred years and I have not lost a single person. They hate me. Every one of them is alive to do it.',
    after: 'The gates are open. Eleven people have gone out. Nine have come back so far. I am counting. I will always be counting.' },
  { id: 'wick', name: 'Little Wick', title: 'The candle child', place: 'edinburgh', x: -119, z: -232, tall: 1.25, pitch: 520,
    greet: 'You have a lantern! Can I hold it? I will be ever so careful. I am good with lights. I am very, very good with lights.',
    topics: [
      ['Do you live here?', 'I live on the stairs, mostly. All of Edinburgh is stairs. I know which ones go down to where the fire used to be.'],
      ['What is the queen like?', 'She is made of holly and she is always tired. She does not like it if I run. She does not like it if I hum. She never tells me to go away, though.'],
      ['Who put out the lamps?', 'Somebody did. Somebody with a long pole and a little iron cap. It was ages and ages ago. How would I know?']],
    claims: ['I light every window on this street at dusk.', 'I am seven years old.', 'The queen lets me sleep beside her chair.'], lie: 1,
    shadow: 'An old, old man, bent nearly double, with a lamplighter\u2019s pole across his shoulders.', shadowHint: 'The shadow is far too old. Candles have been floating on the lake below Eryri, on its eastern shore.',
    clue: { name: 'Four hundred candle stubs', x: -67, z: 338, text: 'Birthday candles, melted into the shingle in rows of seven. Someone has been having the same birthday over and over.' },
    truth: 'I was the lamplighter. I am the oldest thing on this hill. She asked me to put them all out, every one, and I did it in a single night, and in the morning the oaks were dying. So I went back to being seven. Nobody asks a child what he did. You did, though.',
    after: 'My knees hurt. I had forgotten knees. Shall I tell you how the lamps were made? It will take a while. I am four hundred and seven.' },
  { id: 'hollin', name: 'Queen Hollin', title: 'She who keeps the chair', place: 'edinburgh', x: -159, z: -244.5, tall: 3.3, pitch: 170, queen: true,
    greet: 'Another one. Sit, if you can find somewhere. Not here. I will be civil to you, visitor, because it costs less. What do you want, and what have you already been told that you want?',
    topics: [
      ['Why did you put out the lamps?', 'It is entered in the ledger as "necessary". I do not annotate.'],
      ['What are the Snuffs?', 'They are what remains when somebody sells a name and nobody buys it back. The Night uses them the way you would use a stick to feel for a step.'],
      ['What does the Night want?', 'To come in. I sit here. While I sit here, it cannot. That is the whole of queenship, and nobody writes ballads about it.']],
    claims: ['I have not left this chair in four hundred years.', 'If the chair stands empty at midnight, the Night will come in and sit down.', 'I put out the lamps to punish the island for its quarrel.'], lie: 2,
    shadow: 'A chair. There is nobody in it.', shadowHint: 'Her shadow is only the chair. She threw something from the castle into the north. Try the shore of the Long Loch, but stay out of the water.',
    clue: { name: 'The queen\u2019s first ledger', x: -306, z: -577, text: 'Swollen with loch water. The first page reads: It finds us by the lights. Put them out, all of them, and let them think it was spite. They will hate me, and be hidden.' },
    truth: 'They were fighting under every lamp on the island, and it could see them, and it was coming. So I made them dark, and told them it was a punishment, because people will obey a punishment. I have spent my name on this chair a letter at a time. There is very little of me sitting here. I had hoped you might be tired of travelling.',
    after: 'You know what this chair is now. I will not trick you into it. I will simply point out that it is here.' },
  { id: 'guest', name: 'The Late Guest', title: 'Last to stand up', place: 'orkney', x: -98, z: -979, tall: 3, pitch: 75,
    greet: 'Oh. You can see me. Good evening. It is always good evening, where I am standing.',
    topics: [
      ['What are these stones?', 'A dinner party. They stood to leave, all at once, when somebody new came to the door. It was very sudden. They are still being polite about it.'],
      ['Why are you called late?', 'I arrived after dark. I always arrive after dark. One cannot help one\u2019s nature.'],
      ['What are you waiting for?', 'For somebody to say where I should sit.']],
    claims: ['Fourteen were invited to the feast.', 'I was one of the fourteen.', 'I have never wanted anything on this island but a seat.'], lie: 1,
    shadow: 'It does not stop. It runs across the grass, over the cliff and out to sea, and there are stars in it.', shadowHint: 'That shadow has stars in it. Something was thrown away from this table, as far south and west as the island goes. Try Cornwall.',
    clue: { name: 'The fifteenth place card', x: -440, z: 960, text: 'Good cream paper, sea-stained. No name on it, only a careful sketch of a night sky. On the back, in fourteen different hands: Not this one.' },
    truth: 'They wrote me a card, and then they looked at it, and threw it in the sea. I am the Night, visitor. I have been going from door to door since, asking. I send what I have, and what I have are poor cold things with iron hats, and people run from them. I do not want the island. I want to be asked to sit down.',
    after: 'There is a chair I have heard about. In a high house, on a dead fire. But she would have to offer it. I will not take a chair that is not offered.' }
];

// ---- bodies: each one a different outline you can recognise across a field
const F = { // k = kit, drawn facing +z, feet at y = 0
  tam: k => { k.cyl(.3, .62, 1.05, 7, '#b88a3e', 0, .35, 0).cyl(.1, .1, .5, 5, '#5a4632', -.17, 0, 0).cyl(.1, .1, .5, 5, '#5a4632', .17, 0, 0).blob(.27, '#d9b48c', 0, 1.62, .02).box(.5, .08, .55, '#6b3f55', 0, 1.77, 0).cyl(.17, .24, .28, 7, '#6b3f55', 0, 1.8, 0);
    for (const f of [-1, 1]) k.add(new THREE.ConeGeometry(.085, .95, 5).translate(0, .47, 0), '#c9a27a', f * .16, 1.7, -.08, { rz: -f * .28, rx: f > 0 ? -.1 : -.55 }); k.box(1, 1.75, .14, '#4f8f8b', 0, .62, -.5, { rx: -.08 }).box(.8, .6, .05, '#e2d3a8', 0, 1.6, -.62, { rx: -.08 }).blob(.06, '#e8c94f', .34, 1.35, -.62).box(.24, .5, .07, '#8c4a5e', .13, .75, .42).box(.22, .4, .07, '#5a8a6a', -.18, .9, .38); },
  nan: k => { k.cyl(.25, .85, 1.1, 9, '#46605a', 0, 0, 0).blob(.34, '#8fae9c', 0, 1.3, .22).add(new THREE.ConeGeometry(.55, .5, 9, 1, true).translate(0, .2, 0), '#364a48', 0, 1.35, .12, { rx: .3 }); for (let i = 0; i < 9; i++) k.box(.05, .8 + (i % 3) * .25, .04, '#5f7a52', Math.cos(i * .7) * .33, .55, Math.sin(i * .7) * .33 + .1); for (const f of [-1, 1]) { k.cyl(.07, .1, .95, 5, '#8fae9c', f * .45, .35, .35, { rx: .9, rz: -f * .2 }).blob(.13, '#8fae9c', f * .62, .88, 1.05, { sz: 1.6 }).box(.13, .09, .32, '#6d4636', f * .5, .3, .62); } },
  gannet: k => { k.cyl(.34, .5, 1.15, 8, '#dfe3e6', 0, .95, 0).cyl(.13, .17, 1, 6, '#39424e', -.22, 0, 0).cyl(.13, .17, 1, 6, '#39424e', .22, 0, 0).blob(.32, '#e9c88b', 0, 2.38, 0).add(new THREE.ConeGeometry(.15, .95, 5).rotateX(1.75), '#aebfc9', 0, 2.32, .62); for (const f of [-1, 1]) { k.add(new THREE.ConeGeometry(.42, 2.1, 4).rotateX(Math.PI), '#eef1f2', f * .52, 1.15, -.3, { rz: f * .12, sz: .35 }).add(new THREE.ConeGeometry(.2, .7, 4).rotateX(Math.PI), '#22272f', f * .62, .25, -.3, { sz: .35 }).blob(.24, '#aebfc9', f * .46, 1.98, 0); } k.cyl(.05, .05, 4.2, 5, '#4a3f3b', .72, 0, .25).add(new THREE.ConeGeometry(.15, .8, 4).translate(0, .4, 0), '#cfd9df', .72, 4.2, .25); },
  pell: k => { k.cyl(.2, .5, 1.85, 7, '#e9e6f0', 0, 0, 0).cyl(.24, .53, .95, 7, '#5a76a8', 0, .55, 0).blob(.24, '#cdbfae', 0, 2.05, .12, { sy: 1.25 }).cyl(.27, .3, .1, 8, '#5a76a8', 0, 2.27, .05).cyl(.03, .03, .55, 4, '#caa94f', .2, 2.2, .1, { rz: .7 }); for (let i = 0; i < 6; i++) k.box(.3, .03, .03, '#2f3d5c', Math.sin(i) * .08, .75 + i * .17, .47 - i * .045, { rz: .5 }); for (const f of [-1, 1]) k.cyl(.06, .08, 1, 5, '#e9e6f0', f * .3, 1, .2, { rx: .7, rz: -f * .15 }); k.cyl(.2, .2, .36, 8, '#7fb4dd', 0, 1.05, .82, { rz: 1.57 }); },
  cairn: k => { for (const [r, y, x, c] of [[.95, .85, 0, '#7d8494'], [1.08, 1.85, .06, '#8b93a3'], [.72, 2.75, -.04, '#7a8090'], [.46, 3.45, .05, '#99a0ae']]) k.add(new THREE.DodecahedronGeometry(r, 0), c, x, y, 0, { sy: .72, ry: y }); for (const f of [-1, 1]) { k.add(new THREE.DodecahedronGeometry(.42, 0), '#6f7686', f * 1.25, 2.15, .1, {}).add(new THREE.DodecahedronGeometry(.36, 0), '#858c9b', f * 1.42, 1.45, .25, {}).add(new THREE.DodecahedronGeometry(.46, 0), '#6f7686', f * 1.45, .8, .4, {}).add(new THREE.DodecahedronGeometry(.45, 0), '#6f7686', f * .5, .3, 0, {}).blob(.07, '#cfe9ff', f * .16, 3.5, .43, { glow: 1 }); } k.blob(.4, '#6f8a5c', -.3, 3.05, -.1, { sy: .4 }).cyl(.02, .03, .5, 4, '#6f8a5c', .1, 3.75, 0); },
  aunt: k => { k.cyl(.42, .72, 1.05, 9, '#7b5a3c', 0, 0, 0).cyl(.3, .45, .35, 9, '#a5743f', 0, 1, 0).blob(.32, '#c9976a', 0, 1.52, .05).add(new THREE.SphereGeometry(.42, 9, 5, 0, 6.3, 0, 1.5), '#5d6b34', 0, 1.6, 0).cyl(.03, .05, .22, 5, '#5a4632', 0, 1.98, 0); for (let i = 0; i < 7; i++) { const a = i * .9; k.box(.24, .04, .34, ['#8a9a3e', '#b0803a', '#6b8f43'][i % 3], Math.cos(a) * .48, 1.05, Math.sin(a) * .48, { ry: -a, rz: -.6 }); } for (const f of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(.02, .03, .55, 4, '#5a4632', f * (.5 + i * .05), .75, .3 + i * .05, { rx: .6 + i * .15, rz: -f * .5 }); },
  yarrow: k => { k.cyl(.5, .42, 1.15, 6, '#8a3f4b', 0, .95, 0).box(.32, 1, .32, '#54303c', -.24, 0, 0).box(.32, 1, .32, '#54303c', .24, 0, 0).box(1.35, .3, .6, '#c9a13f', 0, 1.95, 0).box(.52, .62, .52, '#d8b75a', 0, 2.25, 0); for (const x of [-.2, 0, .2]) k.box(.12, .16, .5, '#d8b75a', x, 2.87, 0); k.box(.34, .07, .05, '#2a1d25', 0, 2.55, .26).cyl(.07, .07, 3, 6, '#b08a3a', .95, .1, .3).add(new THREE.TorusGeometry(.36, .09, 6, 12), '#b08a3a', .95, 3.4, .3).box(.42, .16, .12, '#b08a3a', 1.18, .3, .3).box(.3, .16, .12, '#b08a3a', 1.12, .62, .3); },
  wick: k => { k.cyl(.26, .34, .72, 8, '#f1e8d4', 0, .1, 0).cyl(.3, .24, .14, 8, '#fff6e2', 0, .8, 0).blob(.21, '#f6dfc0', 0, 1.06, .02).cyl(.02, .02, .14, 4, '#3a3038', 0, 1.25, 0).add(new THREE.ConeGeometry(.08, .26, 6).translate(0, .13, 0), '#ffd58a', 0, 1.36, 0, { glow: 1 }); for (const f of [-1, 1]) k.cyl(.05, .06, .45, 5, '#f1e8d4', f * .29, .42, .1, { rx: .5, rz: -f * .3 }).box(.1, .14, .16, '#8a5a4a', f * .12, 0, .04); k.cyl(.04, .07, .3, 5, '#fff6e2', .2, .62, .14); },
  hollin: k => { k.box(1.7, .9, 1.5, '#3f3a47', 0, 0, -.2).box(1.8, 3.9, .3, '#3f3a47', 0, 0, -.95); for (const f of [-1, 1]) { k.box(.28, 1.5, 1.4, '#4b4553', f * .85, 0, -.2).add(new THREE.ConeGeometry(.2, .9, 5).translate(0, .45, 0), '#4b4553', f * .8, 3.9, -.95); } k.cyl(.36, .75, 1.3, 8, '#2f5a46', 0, .9, .05).cyl(.5, .95, 1, 8, '#27493b', 0, 0, .55).blob(.28, '#d7dccb', 0, 2.5, .12, { sy: 1.25 }); for (let i = 0; i < 9; i++) { const a = -1.9 + i * .475; k.add(new THREE.ConeGeometry(.12, .5 + (i % 2) * .25, 4).translate(0, .3, 0), '#1f4a35', Math.sin(a) * .26, 2.66, .06 + Math.cos(a) * .06, { rz: -a * .55 }); if (i % 2) k.blob(.065, '#c8323c', Math.sin(a) * .3, 2.72, .28); } for (const f of [-1, 1]) k.cyl(.07, .1, .9, 5, '#2f5a46', f * .45, 1.35, .3, { rx: 1.1, rz: -f * .2 }); k.box(.75, .1, .55, '#7a3b3f', 0, 1.36, .85, { rx: .25 }).box(.68, .06, .5, '#efe6cf', 0, 1.45, .87, { rx: .25 }); },
  guest: k => { k.cyl(.12, .75, 2.5, 9, '#1d2140', 0, .05, 0).cyl(.3, .16, .35, 9, '#2a2f58', 0, 2.4, 0).blob(.3, '#0d0f20', 0, 2.86, 0, { sy: 1.2 }); for (let i = 0; i < 26; i++) { const y = .25 + (i * .37 % 2.1), r = .77 - y * .25, a = i * 2.4; k.blob(.02 + (i % 3) * .012, '#dfe8ff', Math.cos(a) * r, y, Math.sin(a) * r, { glow: 1 }); } for (const f of [-1, 1]) k.blob(.035, '#dfe8ff', f * .1, 2.9, .28, { glow: 1 }); k.cyl(.5, .5, .04, 12, '#1d2140', 0, 3.16, 0).cyl(.24, .27, .4, 10, '#1d2140', 0, 3.18, 0); }
};
// ---- true shadows, drawn once each and laid on the grass
const D = {
  tam: c => { c.fillRect(62, 178, 132, 70); c.clearRect(112, 190, 32, 6); c.fillRect(108, 164, 40, 6); e(c, 128, 134, 38, 48); e(c, 142, 76, 25, 21); e(c, 126, 30, 8, 40, -.25); e(c, 150, 28, 8, 40, .15); e(c, 164, 150, 9, 26, -.7); },
  nan: c => { for (let i = 0; i < 9; i++) { const x = 24 + i * 26, y = 60 + (i * 47 % 74); c.lineWidth = 11; line(c, 128 + (i - 4) * 9, 256, x, y + 14); e(c, x, y + 6, 11, 13); for (let q = -2; q < 3; q++) { c.lineWidth = 4.5; line(c, x + q * 3, y, x + q * 7, y - 20 + Math.abs(q) * 4); } c.lineWidth = 1.6; line(c, x, y - 12, x + 6, y - 32); e(c, x + 9, y - 36, 12, 5.5, .2); c.fillRect(x - 3, y - 49, 9, 13); } },
  gannet: c => { c.lineWidth = 5; for (let x = 44; x <= 172; x += 21) line(c, x, 244, x, 84); c.beginPath(); c.arc(108, 88, 64, Math.PI, 0); c.stroke(); c.fillRect(38, 238, 142, 12); line(c, 176, 90, 236, 66); line(c, 176, 236, 236, 214); line(c, 236, 66, 236, 214); line(c, 206, 78, 206, 225); line(c, 44, 190, 172, 190); e(c, 104, 156, 21, 34, .2); e(c, 96, 112, 14, 13); tri(c, 86, 106, 50, 118, 88, 119); },
  pell: c => { e(c, 74, 170, 18, 18); tri(c, 74, 172, 38, 256, 116, 256); c.lineWidth = 9; line(c, 82, 204, 136, 188); c.lineWidth = 9; ring(c, 126, 222, 19); ring(c, 178, 222, 19); tri(c, 132, 206, 150, 196, 212, 12); tri(c, 172, 206, 152, 196, 96, 12); },
  cairn: c => { e(c, 128, 112, 36, 38); e(c, 128, 196, 38, 50); c.lineWidth = 17; line(c, 98, 172, 66, 146); line(c, 66, 146, 96, 112); line(c, 158, 172, 190, 146); line(c, 190, 146, 160, 112); c.lineWidth = 22; line(c, 112, 236, 62, 218); line(c, 144, 236, 194, 218); },
  aunt: c => { e(c, 128, 122, 19, 21); tri(c, 128, 126, 78, 256, 178, 256); c.lineWidth = 11; line(c, 118, 164, 66, 108); line(c, 138, 164, 190, 108); c.lineWidth = 1.8; for (let i = 0; i < 5; i++) { line(c, 58 + i * 5, 108, 8 + i * 24, 0); line(c, 180 + i * 5, 108, 150 + i * 25, 0); } },
  yarrow: c => { c.lineWidth = 17; ring(c, 128, 46, 30); c.fillRect(119, 76, 18, 150); c.fillRect(137, 176, 32, 15); c.fillRect(137, 203, 42, 17); c.lineWidth = 7; c.strokeRect(38, 142, 180, 110); },
  wick: c => { e(c, 82, 148, 19, 20); c.lineWidth = 36; line(c, 98, 168, 154, 180); c.lineWidth = 15; line(c, 152, 184, 140, 252); line(c, 160, 184, 172, 252); line(c, 100, 178, 88, 214); c.lineWidth = 6; line(c, 88, 200, 84, 252); line(c, 22, 60, 214, 200); tri(c, 6, 66, 34, 48, 14, 32); },
  hollin: c => { c.fillRect(72, 18, 112, 132); c.clearRect(88, 36, 80, 92); for (let x = 100; x < 168; x += 22) c.fillRect(x, 30, 7, 106); c.fillRect(56, 146, 144, 22); c.fillRect(60, 160, 15, 96); c.fillRect(181, 160, 15, 96); tri(c, 72, 20, 82, -6, 92, 20); tri(c, 164, 20, 174, -6, 184, 20); c.fillRect(54, 106, 14, 46); c.fillRect(188, 106, 14, 46); },
  guest: c => { tri(c, 100, 256, 156, 256, 256, 0); tri(c, 100, 256, 0, 0, 256, 0); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46; i++) { const y = 8 + (i * 53 % 200), w = (256 - y) / 256 * 100 + 18; e(c, 128 + Math.sin(i * 2.4) * w, y, 1.5 + i % 3, 1.5 + i % 3); } c.globalCompositeOperation = 'source-over'; }
};
const e = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); }, line = (c, a, b, x, y) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }, tri = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.fill(); }, ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
T.free = (x, z, r = .8) => { const p = { x, y: 0, z }; for (let i = 0; i < 12; i++) { p.y = T.height(p.x, p.z) + .5; T.collide(p, r); } return p; };
T.shadowImage = p => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#0c1020'; D[p.id](x); return c; };

T.buildPeople = scene => {
  for (const p of T.people) {
    const q = T.free(p.x, p.z), k = new T.Kit(), lamp = T.places.find(l => l.id === p.place); p.lamp = lamp; F[p.id](k);
    p.x = q.x; p.z = q.z; p.y = T.ground(p.x, p.z, T.height(p.x, p.z) + 3); p.body = new THREE.Group(); p.body.position.set(p.x, p.y, p.z);
    const m = new THREE.Mesh(k.geom(k.a), T.matStone); m.castShadow = m.receiveShadow = true; p.body.add(m); if (k.b.p.length) p.body.add(new THREE.Mesh(k.geom(k.b), T.matGlow)); p.mesh = m; if (T.dolls[p.id]) p.doll = T.doll(scene, T.dolls[p.id]);
    p.face = p.home = Math.atan2(lamp.x - p.x, lamp.z - p.z); p.body.rotation.y = p.face; scene.add(p.body);
    // the shadow falls away from the lamp, draped over the ground
    p.art = T.shadowImage(p); const dx = p.x - lamp.x, dz = p.z - lamp.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, W = p.id === 'guest' ? 9 : 3.6, L = p.id === 'guest' ? 30 : 5.6, pos = [], uv = [], ix = [];
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= 6; i++) { const a = (i / 6 - .5) * W, b = j / 14 * L + .1, x = p.x + ux * b + uz * a, z = p.z + uz * b - ux * a; pos.push(x, Math.max(.1, T.ground(x, z, p.y + 1)) + .12, z); uv.push(i / 6, j / 14); if (i < 6 && j < 14) { const n = j * 7 + i; ix.push(n, n + 1, n + 7, n + 1, n + 8, n + 7); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    p.dark = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(p.art), transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); p.dark.renderOrder = 2; p.dark.visible = false; scene.add(p.dark);
    // the clue
    const c = p.clue, s = T.free(c.x, c.z, 1.2); c.x = s.x; c.z = s.z; c.y = T.height(c.x, c.z); const kk = new T.Kit(); kk.add(new THREE.OctahedronGeometry(.34, 0), '#fff2b0', 0, 1.1, 0, { glow: 1, sy: 1.5 }).cyl(.03, .5, 26, 6, '#5b5836', 0, 1.6, 0, { glow: 1 });
    c.mesh = new THREE.Group(); const bm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }); c.mesh.add(new THREE.Mesh(kk.geom(kk.b), bm)); c.mesh.position.set(c.x, c.y, c.z); scene.add(c.mesh);
  }
};
T.livePeople = (t, dt, me, cam) => {
  for (const p of T.people) { const d = Math.hypot(me.x - p.x, me.z - p.z); p.dist = d; p.body.visible = d < 420; if (d > 120) continue; p.dark.visible = !!p.lamp.lit && !p.fighting; p.mesh.castShadow = !p.lamp.lit;
    if (!p.fighting) { const want = d < 14 && !p.queen ? Math.atan2(me.x - p.x, me.z - p.z) : p.home; let q = want - p.face; q = Math.atan2(Math.sin(q), Math.cos(q)); p.face += q * Math.min(1, dt * 3); p.body.rotation.y = p.queen ? p.home : p.face; const b = Math.sin(t * 1.7 + p.x); p.body.scale.y = 1 + b * .012; p.body.rotation.z = p.queen || p.id === 'cairn' ? 0 : Math.sin(t * .8 + p.z) * .025; p.body.position.y = p.y + (p.id === 'guest' ? .12 + b * .1 : 0); }
    if (p.doll?.ready) { for (const m of p.body.children) m.visible = false; p.doll.mesh.visible = true; const b = p.body, u = T.danger.duel; if (p.fighting && u) { const w = u.st === 'walk', s = w ? Math.sin(t * 9) : 0; p.doll.live({ x: b.position.x, y: b.position.y + Math.abs(s) * .12, z: b.position.z }, b.rotation.y, cam, dt, false, !p.lamp.lit); p.doll.pose(w ? .14 + s * .05 : b.rotation.x * (u.st === 'open' ? 1.15 : 1.3), u.st === 'wind' ? 1 - u.t / u.len : w ? .15 : u.st === 'reel' ? .5 : 0, dt, u.st === 'reel' && u.t > 1); p.doll.U.glide.value = w ? 1 : .3; } else { p.doll.live(p.id === 'guest' ? { x: p.x, y: b.position.y, z: p.z } : p, p.queen ? p.home : p.face, cam, dt, T.talkingTo() === p, !p.lamp.lit); p.doll.pose(0, 0, dt); p.doll.U.glide.value = 0; } } }
  for (const p of T.people) if (p.doll?.ready && p.dist > 120) p.doll.mesh.visible = p.body.visible;
};
}
