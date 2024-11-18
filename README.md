# domsketch

Turns 2D wireframe boxes or annotated SVG files into React and Tailwind CSS components. An XY-cut pass splits sibling boxes along horizontal and vertical gaps, detects repeating grid rows, and maps raw pixel offsets onto Tailwind spacing classes. A separate pass projects the output back to 2D boxes to check overlap, reading order, and missing form labels.

## Quick Start

```bash
npm install --no-package-lock
npm run dev
```

Run the preset layout benchmark from the terminal:

```bash
npm run benchmark
```

## HTTP Routes

- `POST /api/compile`
- `GET /api/evaluate` / `POST /api/evaluate`
- `GET /api/sketches` / `POST /api/sketches` / `DELETE /api/sketches`

## Tests

```bash
npm run typecheck
npm test
```

## License

MIT
