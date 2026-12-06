# Sorting Algorithm Visualizer

Watch sorting algorithms work step by step. Bars are coloured as the algorithm
compares them, swaps or writes them, and puts them in their final position.

**Live demo:** https://anubis308.github.io/algorithmvisualizer/

## Algorithms

| Algorithm      | Time complexity    |
| -------------- | ------------------ |
| Selection Sort | O(n²)              |
| Bubble Sort    | O(n²)              |
| Insertion Sort | O(n²)              |
| Merge Sort     | O(n log n)         |
| Quick Sort     | O(n log n) average |
| Heap Sort      | O(n log n)         |

You can choose 5–200 elements and a delay of 0–1000 ms per step
(0 runs as fast as the browser can draw).

## Development

Requires Node.js 22.22+, 24.15+ or 26+.

```bash
npm ci          # install dependencies
npm start       # dev server on http://localhost:4200
npm test        # unit tests (Vitest)
npm run lint    # ESLint
npm run build   # production build in dist/algorithmvisualizer/browser
```

## How it works

Each algorithm in `src/app/sorting/algorithms.ts` is a generator that works on
its own copy of the data and yields steps (`compare`, `swap`, `set`, `sorted`).
`SortPlayer` replays those steps on the displayed array with a single timer, so
a sort can be stopped at any point and two sorts never run at once. Every
algorithm is tested against `Array.prototype.sort`.

## Deployment

Every push to `master` runs lint, tests, `npm audit` and a production build in
GitHub Actions, then deploys the build to GitHub Pages.

Built with Angular and Angular Material.
