# Image to sound

Generativer Kreis-Plotter mit Ambient-Synthesizer (p5.js + Web Audio).

## Dateien

- `index.html` – statische Oberfläche und lädt p5.js sowie den Sketch
- `sketch.js` – Zeichnung, Ton, Interaktionen und dynamische Farbpalette
- `style.css` – Layout und Gestaltung der Oberfläche sowie Vollbild-Canvas
- `jsconfig.json` – Autovervollständigung für p5-Funktionen in VS Code

## Starten

1. Ordner in VS Code öffnen (Datei → Ordner öffnen).
2. Die empfohlene Erweiterung **Live Server** installieren
   (VS Code schlägt sie beim Öffnen vor).
3. Rechtsklick auf `index.html` → **Open with Live Server**.
   Der Browser öffnet sich, und jede gespeicherte Änderung lädt die Seite neu.

Alternativ `index.html` einfach im Browser öffnen (Doppelklick).

Hinweise:
- p5.js wird aus dem Internet geladen – es braucht eine Internetverbindung.
- Zeichnung und Ton starten erst mit einem Klick auf „PLAY“, wie es Browser
   für Audio verlangen.
