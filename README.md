# Marching Squares — SVG Contour Extraction
A Marching Squares implementation rendering isoline contours as SVG paths.
This repo is my research playground to test various related algorithms.

<div style="text-align: center;">
  <img src="assets/marching-square-tiles.svg" alt="All 16 combinations of corner bits">
  <p style="margin-top: 0.5em; font-style: italic; color: #666;">All 16 combinations of corner bits</p>
</div>

<div style="text-align: center;">
  <img src="assets/marching-square-tiles-example.svg" alt="Two example paths (red lines)">
  <p style="margin-top: 0.5em; font-style: italic; color: #666;">Two example paths (red lines)</p>
</div>

## Overview
1. **Grid sampling** — the scalar field is discretized into a grid of cells
2. **Cell classification** — each cell's four corners are compared against the threshold, yielding 16 cases
3. **Edge intersection** — linear interpolation finds where the contour crosses cell edges
4. **Path assembly** — segments are connected into continuous polylines
5. **SVG export** — paths are rendered with `<path d="...">` elements

Marching squares is not new. The classic but naive approach is using coordinate-based stitching of segements that are associated with the edge intersection pattern of the 16 tiles. This is O(n²). No problem if the image is small and not changing frequently. For real-time application this has limitations.

For now the current implementation is correct but still not optimized for parallelism. The algorithm uses a scanline approach to stitch various tiles together based on their shared edge bits match, collects them as edge intersection lists and converts these into SVG point lists. This is O(n) and easily parallelizable since we can divide the domain into blocks of scanlines. A subsequent merge of open paths at block edges is needed then.

## Future Work
- Edge intersection point list (in short: path) optimization
- Spline generation from generated point lists (not a priority because the paths already look quite decent)
- Multi-level in one go. Currently a case is a 4-bit value. Extending it to 8 * 4 to handle 8 case maps simultaniously seems reosonable.
- Web Worker
- WebGPU/Shader implementation

## Demo
[Live Demo](https://micage2.github.io/Vectorize)
You can Zoom and Pan in each of the 4 views. Try the buttons! They are self-explanatory.

- Top Left: Original image, switch between RGB and Grey
- Top Right: Posterized image (8 levels)
- Bottom left: 16 case tiles as colored pixels
- Bottom Left: SVG output of generated paths

## Screenshots of the app
![Contour rendering in the Vectorize app](assets/screenshot3.png)
![Contour rendering in the Vectorize app](assets/screenshot2.png)
