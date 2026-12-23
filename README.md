# Leonid Sokolov — portfolio

Static HTML/CSS portfolio, published with GitHub Pages at https://miriplex.github.io/.

Run a local preview with `python3 -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/.

The site uses static HTML and has no build step. The homepage shows all eight projects, a short bio and contact details. `projects.html` redirects to the homepage gallery. `background.html` has the full experience, education and skills sections. `site.css` defines the shared type, palette and navigation. `home.css` styles the homepage and `portfolio.css` styles the remaining pages. Inter is served locally from `assets/fonts/` under its included SIL Open Font License.

## Motion

The hero stays in place for about one viewport of native scrolling while the lens assembles. Scrolling back reverses the assembly. Work and the orange arrow jump to the gallery. Further down, the buggy follows an SVG path.

The lens has 257 Blender poses in `assets/motion/lens.h264`. The browser loads the sequence after the page and uses WebCodecs to decode small groups around the scroll position. The canvas blends adjacent poses while scrolling and settles on a single sharp render. The high-resolution WebP images take over at either end. The original 65 WebP poses in `assets/optics/` cover loading, data saver mode and browsers without WebCodecs.

When re-exporting the hero, use a 1000 × 800 H.264 Annex B stream in exploded-to-assembled order, with access unit delimiters, repeated headers, a keyframe every six frames and no B-frames or extra scene cuts. Keep the frame count, group size and codec in `lens.js` in sync with the export.

The eight project previews are silent 60 fps MP4 clips. They load on hover or keyboard focus. On touch screens each plays once on entering the viewport. Offscreen clips are released. Reduced motion and disabled JavaScript both skip the extra scroll distance and display static illustrations.

These Blender renders illustrate the projects. The cart animation uses a separate balancing simulation and does not represent dissertation measurements. The buggy is a stylised illustration of a line follower.

## Case studies

Each project and the Connected Status Reporter have a static section index and links to the rest of the portfolio. `case.js` highlights the current section and turns the index into a compact menu on small screens. Keep the links in the same order as the sections and match each link to its section ID. The case studies use the four shared type sizes defined at the top of `portfolio.css`.

## Content and assets

- Enhava screenshots were captured from https://enhava.app/ on 27 October 2026. The logo was supplied by Leonid. They illustrate the website, not independently verified product performance.
- Dissertation charts redraw Tables 2, 3 and 5 of Leonid's report. `neural-control.html` explains the two-stage methodology, training, nominal screening and limitations, with exact values in accessible HTML tables. `research.js` switches between result panels; both remain visible without JavaScript. `research.css` contains page-specific layouts. The cart-pole drawing is a schematic, not simulated trajectory data.
- The CV is a copy of Leonid's current one-page Word-produced PDF; the portfolio update does not edit its contents.
- VirtuosoHub has a project page covering AI-agent work and backend infrastructure, and remains in Experience.
- Older project media are retained. `chemistry-app.html` redirects to the fuller A-Exam case study.
- Mirrored World uses a recorded MP4 demonstration instead of an automatically loaded WebGL iframe. Its archived browser game opens separately with general device/browser compatibility guidance and keyboard/mouse requirements. Leonid confirmed that it works on his Mac. The MP4 is a lossless container conversion of the original MOV recording.

Keep personal contributions separate from team work and third-party models. Do not publish private customer data, internal source code or credentials in case studies.
