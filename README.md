# Marching Squares — SVG Contour Extraction
A real-time Marching Squares implementation rendering isosurface contours as SVG paths.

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

This repo is my research playground to test various algorithms. The goal is to have an algorithm that is correct, can work with certain image/buffer formats ans is scalable when it comes to parallel execution on CPU's and GPU's. For now it's a correct but unoptimized algorithm that uses a scanline approach to stitch various tiles together collects them as edge intersection lists and converts these into SVG point lists.

## Future Work
- Point list optimization
- Spline generation
- Multi-level in one go
- Web Worker
- WebGPU/Shader implementation

## Demo
[Live Demo](https://micage2.github.io/Vectorize). You can Zoom and Pan in each of the 4 views.
- Top Left: Original image, switch between RGB and Grey
- Top Right: Posterized image (8 levels)
- Bottom left: 16 case tiles as colored pixels
- Bottom Left: SVG output of generated paths

## Screenshots of the app
![Contour rendering in the Vectorize app](assets/screenshot3.png)
![Contour rendering in the Vectorize app](assets/screenshot2.png)
