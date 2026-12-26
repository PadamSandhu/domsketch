# domsketch

`domsketch` converts sets of rectangles, or SVG with appropriate metadata, to one or more React components using Tailwind classes. It then verifies various properties of the resulting components relative to the input rectangles.

![DOMSketch spatial wireframe compiler, Tailwind TSX codegen, and parity evaluator](./docs/demo.gif)

## Two-pass layout & overlap check

On the compile route (`/api/compile`), sets of sibling rectangles are progressively split about maximum white space in each direction (XY-cut). Runs of identical widths become rows in a grid; other white spaces are quantized to multiples of 4px. As XY-cut requires white space separating all siblings, any overlap or rotation of rectangles will prevent them being grouped as flex items or grid tracks, and instead result in absolutely positioned elements.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/architecture-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/architecture-light.svg">
  <img alt="DOMSketch spatial XY-cut compiler and parity verification loop" src="./docs/architecture-light.svg" width="100%">
</picture>

The evaluate route (`/api/evaluate`) renders the resulting tree of TSX elements and computes intersection-over-union for each element and its siblings, number of intersections, incorrect reading order, and number of input controls without labels. Wireframes may be retrieved, saved and deleted via `/api/sketches`.

## Running the studio

Wireframes can be drawn and SVG pasted directly into the browser window at `localhost:3000`, or a suite of benchmarks and tests run non-interactively:

```bash
npm install
npm run dev
```

```bash
npm run benchmark
npm test
```

## Related Video & Author

- Video explainer: [Why AI Coding Agents Break Real UIs (And How to Benchmark)](https://youtu.be/eT0I7wDe-lI) ([Watch page](https://padamjitsandhu.com/videos/ai-ui-benchmark-screenshot-to-code/))
- Built by [Padamjit (Padam) Sandhu](https://padamjitsandhu.com/) ([YouTube](https://www.youtube.com/@PadamSandhu) · [ORCID](https://orcid.org/0009-0007-1494-9638)). Personal open-source project; opinions and code are my own.
