# Third-party asset and code audit

Reviewed on 2026-12-01.

This file distinguishes **repository code licenses** from **rights in the Pokémon model/texture/animation files**. A public GitHub repository, fan-made origin, or MIT license on importer code does not by itself grant permission to redistribute Pokémon character assets.

## Repositories reviewed

### 1. Pokemon-3D-api/assets
- Repository: https://github.com/Pokemon-3D-api/assets
- The README describes a pipeline that downloads GLB files from Sketchfab and optimizes them.
- Its license file is MIT for the repository's software/code.
- The README's own “License & Credits” section says the 3D models are the property of Nintendo / Creatures Inc. / GAME FREAK inc.
- Decision: do not copy, bundle, mirror, or hotlink the model files into this project without separate permission from the relevant rights holders and model creators. The MIT code license is not a model-content license.

### 2. Pokemon-3D-api/showcase
- Repository: https://github.com/Pokemon-3D-api/showcase
- The README describes a React / TypeScript / Vite showcase using a Pokémon 3D API server and GLB models, with animation selection.
- A repository MIT license is present for its code.
- Its README calls the project unofficial and educational/non-commercial, but that statement does not grant rights to the Pokémon models.
- Decision: its general UI/engineering approach can be studied; do not bundle or serve its Pokémon model assets without separate permission.

### 3. PoGo-Devs/PoGo-3D-Assets
- Repository: https://github.com/PoGo-Devs/PoGo-3D-Assets
- The README tracks model, texture, rig, animation, and export progress and identifies model origins including Models Resource and Roestudios.
- No LICENSE file was found at the repository root during this review.
- Decision: treat the model files as rights-unclear. Do not redistribute or integrate them as project assets unless the relevant creators/rights holders provide explicit permission.

### 4. opeious/Pokemon3DStoUnity
- Repository: https://github.com/opeious/Pokemon3DStoUnity
- The importer/tool code has an MIT license.
- The README says the tool converts Nintendo 3DS binary model data into Unity meshes, skeletons, materials, and skeletal/material animations.
- Decision: the MIT license applies to the importer software, not to Pokémon game binaries, models, textures, or animations that users might feed into it. This Unity importer is also not itself a browser-ready GLB asset pack.

## Safe implementation path
- Keep the Three.js renderer and local GLB/GLTF loader.
- Allow the user to select model files locally in their browser; do not upload them to this repository.
- Add only original assets or assets with an explicit license that covers the intended use and redistribution.
- For any externally hosted asset, verify the license and creator attribution for that specific model, not merely the repository's source-code license.
- Build original move effects and animation hooks in the game code. A model must contain a compatible rig/animation clip for skeletal animation playback.

## Scope note
This audit is not legal advice. If you have written permission or a license covering a specific model and its redistribution, provide that permission/source and it can be assessed for integration.
