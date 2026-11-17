---
title: Experiment 07
date: 2026-10-27
week: 1
tags:
publish: true
---

## Notes

Today i tried to implement my idea of making sound out of drawings. I wanted meditating sounds so I assign to different colours different sounds.
- saturation below 0.18 → Nebel (mist)
- hue below 50° or from 340° → Glut (ember)
- below 150° → Licht (light)
- below 255° → Tiefe (depth)
- otherwise → Traum (dream) 
## Controls in the panel

Every control can be used while the sketch runs. To change a range or default, edit the `createSlider(min, max, default, step)` line in `createInterface()` (about lines 237–391).

|   |   |   |   |   |
|---|---|---|---|---|
|Control (panel label)|Range|Default|What it changes|Applies|
|BACKGROUND COLOUR|any colour|#000000|Background of the drawing. Also sets how dark the drone sounds, and is what line density is measured against|Next composition|
|NUMBER OF FORMS|1–12|4|Number of forms, and so the number of instrument voices|Next composition|
|FORM COLOURS|one picker per form|from `DEFAULT_COLORS`|Line colour and the form's mood (Ember, Light, Deep, Dream, Mist). The label next to the picker names the mood|Next composition|
|▶ next to each colour|button|–|Preview: plays up to 4 drawn circles of that form and makes them glow. Plays 4 fixed notes if nothing is drawn yet|Right away|
|CIRCLES PER FORM|50–500, steps of 10|220|How many circles each form draws. More circles means denser lines and more notes to choose from|Next composition|
|DRAWING SPEED|1–200|40|Line segments drawn per frame. In live mode a slow speed makes the rhythm follow the pen (about 2 s per circle at 1)|Right away|
|NEW COMPOSITION|button|–|New random layout with the current settings. Stops the sound|–|
|FINISH DRAWING|button|–|Draws everything left at once|–|
|VOLUME|0–100|35|Master volume (internally × 1.6)|Right away|
|TIME BETWEEN SOUNDS|400–5000 ms, steps of 50|1800 ms|Base time between notes of one form. Each mood multiplies it by its `tempo`|Next note|
|REVERB LENGTH|2–14 s|8 s|Length of the reverb. The reverb is recalculated when you let go of the slider|When released|
|GLIDE BETWEEN NOTES|0–4.0 s|1.2 s|How long a note slides to the next pitch. Each mood multiplies it by its `glide` (Light never slides)|Next note|
|LIVE: DRAW WITH SOUND|button|–|Starts a new composition. Each finished circle can sound while it is drawn|–|
|GENERATE SOUND|button|–|Finishes the drawing, then plays it back as a sound cloud|–|
|STOP SOUND|button|–|Fades everything out over about 1|

<video src="../w09/Recording sounds.mp4"></video>

**How the drawing is read

Each mood now turns it into its own instrument. Here are the line numbers for this file.

|Step|Lines|
|---|---|
|The invisible drawing layer `pg` is created|556|
|The form’s picker colour chooses the mood (`moodForColor`)|732–745, called at 1288|
|8 points on the circle’s outline are sampled with `pg.get`|777–790 (`readPixel` at 759)|
|The average colour vs. the background gives the density|796–797|
|Rest if the spot is empty, or randomly 12 % of the time|800|
|Height (`c.y`) → pitch, now through the helper `freqFor`|805–808 (`freqFor` at 200)|
|Size `sizeMul`, volume `amp`, stereo position `pan`, brightness `bright`|812–822|
|“Sound generieren”: the whole drawing is read at once|830 (`buildLayerSequence`), played in 1535|
|“Live”: each circle is read as soon as it’s finished|668 → 1454, the timing check is at 1465|

**What’s new: how the mood shapes the note** (`playLayerNote`, lines 1381–1439)

- **Pitch (1406):** each oscillator in the mood’s `partials` plays the read pitch times its `ratio`. That is what gives Licht its bell overtones and Tiefe its sub-octave.
- **Noise (1407):** for Nebel, a band of noise follows the read pitch.
- **Glide (1387):** the “Gleiten” slider is multiplied by the mood’s `glide`. Licht jumps between notes, Traum and Nebel make big swoops.
- **Stereo (1421–1422):** the read stereo position gets a random offset of up to `spread`.
- **Envelope (1434):** after swelling up, the note settles at `sustain`. A low value makes it ring out like a bell, a high value keeps it as a pad.
- **The sound itself (`createVoice`, lines 1011–1144):** the voice is built from the mood’s recipe: oscillators and noise, a filter with its own slow movement (filter LFO), tremolo, vibrato, and the dry/reverb mix.


Inspiration that I found, that I could analyse next week:
https://cymatics-labs.vercel.app/

## Reflection
