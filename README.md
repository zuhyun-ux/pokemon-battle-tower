# Pokémon Battle Tower — browser prototype

A no-build, mobile-friendly battle tower prototype. Open `index.html` directly or deploy with GitHub Pages.

## Current implementation
- Party builder with editable level, nature, ability, held item and moves
- Turn-based single battles with type effectiveness, STAB, speed order, accuracy, critical hits, status, switching and items
- Tower streak, boss encounters every 10 wins, BP rewards and shop
- Local save using browser storage
- 3D asset loader for user-provided GLB/GLTF files and animation clips
- Procedural arena and battle effects when no model is supplied

## Asset note
This repository does not redistribute Pokémon-owned models, textures, artwork, sounds or animation files. Add only assets you own or are licensed to use. Use the **3D 모델 불러오기** control to load a local GLB/GLTF model; the file remains in your browser and is not uploaded.

## Run
Open `index.html` in a modern browser. Internet access is required for Three.js module imports from jsDelivr. For GitHub Pages, enable Pages from the `main` branch / root, or use the included Actions workflow.

## Scope
This is an extensible learning prototype, not a complete reproduction of the official Pokémon battle engine or a finished 1,025-species Pokédex. The bundled roster is a small original demo roster.