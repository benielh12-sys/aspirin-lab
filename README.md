# Aspirin: Molecular Action

An interactive 3D model of aspirin (acetylsalicylic acid, C₉H₈O₄) showing how its acetyl group transfers to Ser530 of cyclooxygenase. Built for a Grade 12 chemistry presentation.

- **Explore**: rotate and zoom the molecule, click any atom or bond for details.
- **Bonding**: hybridization (sp² and sp³ atoms, orbital lobes, lone pairs, bond angles), σ and π bonds, polarity (electronegativity, δ+ and δ−, bond and net dipoles) and hydrogen bonding between two aspirin molecules.
- **Functional groups**: aromatic ring, carboxylic acid, ester and acetyl group.
- **Acetyl transfer**: a five-stage animation of aspirin acetylating Ser530 (a simplified educational representation).
- **In the body**: seven steps after aspirin is swallowed. The first five happen on the molecule itself: absorption in the stomach and small intestine (pH vs pKa), ester hydrolysis to salicylate and acetic acid, conjugation with glycine in the liver, and excretion, with a timeline chart. The last two put a platelet beside a stomach-lining cell to show why blocking COX-1 lowers clotting but raises the risk of stomach bleeding.
- **Hand controls** (optional): webcam hand tracking with MediaPipe. Point to aim, pinch to click, turn an open hand to turn the molecule, grab with both hands to spin and zoom, swipe left or right to move on or back. A hand guide opens every time the page loads. Video is processed locally in the browser and is not uploaded.

## Research website

`research/` is the written part of the project: a one-page scrolling website with the research text, figures and equations (seven pages: Home, Structure and Properties, Preparation, Reaction with COX, Aspirin in the Body, Benefits and Risks, References). The words are the student's own, copied exactly; only layout is added. The opening molecule is live 3D (`research/js/hero3d.js`): it assembles itself, follows the pointer and lights up its functional groups as you scroll. Each chapter's 3D link (the cube icon) opens the matching mode of the 3D lab (for example `index.html?mode=body&step=cells`). The figures are drawn by `research/tools/figures.mjs` and the molecule pictures are rendered from the 3D lab's geometry by `research/tools/render.mjs`.

## Run it

- Online: open the GitHub Pages site for this repository.
- Offline on a Mac: double-click `Start Aspirin Lab.command`. It serves this folder on your computer and opens it in Chrome.

Molecular geometry is the PubChem CID 2244 3D conformer. Bundled libraries and their licenses are listed in [vendor/README.md](vendor/README.md).
