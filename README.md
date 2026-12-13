# PulseList (Real Song Search + Local Full Audio + C Source Code)

Music playlist manager backed by a doubly linked list in both JavaScript (browser UI) and C (VS Code console project).

## Folder Contents
- `index.html`, `styles.css`, `app.js`:
  - **Search Songs tab:** Searches real commercial songs via the iTunes Search API (e.g., *Attention – Charlie Puth*) and plays official 30-second audio previews.
  - **Local Files tab:** Load `.mp3`, `.wav`, `.m4a`, or `.ogg` files from your computer to play full-length songs locally.
  - **+ URL / Custom tab:** Add tracks with direct MP3/WAV/OGG stream URLs (no random synth fallback when a track has no audio link).
  - **Doubly Linked List Features:** Drag-and-drop & `▲`/`▼` reordering, search filters, shuffle/loop controls, listening history, and live `head`/`tail`/`current`/`prev`/`next` pointer graph.
- `c_source/playlist.h`, `c_source/playlist.c`, `c_source/main.c`: Complete C doubly linked list console application with `.vscode/tasks.json` and `.vscode/launch.json`.

## How to Run
- **Web App:** Extract this ZIP archive outside `Downloads` (such as `C:\Projects\pulselist_web_stream`) and double-click `index.html`.
- **C Program in VS Code:** Open the `c_source` folder in Visual Studio Code and press `Ctrl+Shift+B` to build (`gcc -Wall -Wextra -std=c11 main.c playlist.c -o playlist_manager`) or `F5` to debug/run.
