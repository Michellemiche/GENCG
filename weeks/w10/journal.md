---
title: Experiment 07
date: 2026-10-27
week: 1
tags:
publish: true
---

## Notes

## Changes
**Sound engine**

- **Web Audio instead of p5.sound.** The sound uses the browser’s built-in Web Audio, with a long reverb, a dark echo, a compressor and a spectrum display. The old version had the reverb switched off and a missing `fft`, which made the spectrum crash.
- **One instrument per form colour.** Each form is its own voice, and its colour picks one of five moods: **Ember** (red/orange), **Light** (yellow/green), **Deep** (blue), **Dream** (violet/pink) and **Mist** (grey/white). Each has its own scale, waveforms, filter, tremolo or vibrato, reverb and tempo.
- **Soft, overlapping sound.** Two voices per form crossfade, notes glide into each other, and a quiet drone plays underneath.
- **Higher and louder,** so laptop speakers can play it, plus a short bell sound when audio starts.

**How the drawing becomes sound**

- **Each circle is read from the drawing.** Its height sets the pitch, left/right sets the stereo position, line density sets volume and brightness, and size sets the timing.
- **Live mode:** the sound is made while the drawing happens, and the circle that’s sounding glows.

**Panel**

- **New sound sliders:** TIME BETWEEN SOUNDS, REVERB LENGTH and GLIDE BETWEEN NOTES.
- **▶ next to each colour** plays four fixed notes, so you can compare the instruments.
- **New drawing sliders and an option:**
    - **FORM SPACING:** how far apart the forms sit.
    - **CIRCLE SPREAD:** how open each spiral is.
    - **ENDLESS DRAWING:** new drawings keep following, with no stop.
- **Export:**
    - **EXPORT DRAWING:** saves the drawing as a PNG.
    - **LIVE DRAWING WITH SOUND + EXPORT VIDEO:** one click records a live drawing with sound, and the video saves itself at the end.
- **Removed:** NEW COMPOSITION, FINISH DRAWING and GENERATE SOUND.
- **What’s left from before:** LIVE: DRAW WITH SOUND and STOP SOUND.

**Language and fixes**

- **Everything is in English:** panel, status messages, mood names and code comments.
- **Variable names fixed:** some were the same as p5 functions (`hue`, `filter`, `alpha`, `noise`), which caused the error you saw.


## Reflection
