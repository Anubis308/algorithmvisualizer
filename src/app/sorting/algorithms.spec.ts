import { ALGORITHMS } from './algorithms';
import { applyStep, SortStep } from './sort-step';

function seededRandom(seed: number): () => number {
  // Mulberry32: deterministic so failures are reproducible.
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function run(algorithm: (v: readonly number[]) => Iterable<SortStep>, input: number[]) {
  const values = [...input];
  const sorted = new Set<number>();
  const steps: SortStep[] = [];
  for (const step of algorithm(input)) {
    steps.push(step);
    if (step.type === 'compare' || step.type === 'swap') {
      for (const k of [step.i, step.j]) {
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThan(input.length);
      }
    }
    if (step.type === 'sorted') step.indices.forEach((k) => sorted.add(k));
    applyStep(values, step);
  }
  return { values, sorted, steps };
}

const rand = seededRandom(42);
const randomArray = (n: number, max = 100) =>
  Array.from({ length: n }, () => 1 + Math.floor(rand() * max));

const cases: Record<string, number[]> = {
  empty: [],
  single: [7],
  two: [2, 1],
  sorted: [1, 2, 3, 4, 5, 6, 7, 8],
  reversed: [8, 7, 6, 5, 4, 3, 2, 1],
  allEqual: [5, 5, 5, 5, 5],
  duplicates: [3, 1, 3, 2, 1, 2, 3],
  random50: randomArray(50),
  randomFewValues: randomArray(60, 4),
};

describe.each(ALGORITHMS.map((a) => [a.name, a] as const))('%s', (_name, algorithm) => {
  it.each(Object.entries(cases))('sorts %s input', (_label, input) => {
    const { values, sorted } = run(algorithm.run, input);
    expect(values).toEqual([...input].sort((x, y) => x - y));
    // Every index must have been marked as sorted by the end.
    expect(sorted.size).toBe(input.length);
  });

  it('sorts 200 random arrays of random sizes', () => {
    for (let t = 0; t < 200; t++) {
      const input = randomArray(Math.floor(rand() * 40));
      expect(run(algorithm.run, input).values).toEqual([...input].sort((x, y) => x - y));
    }
  });

  it('does not mutate its input', () => {
    const input = [3, 1, 2];
    run(algorithm.run, input);
    expect(input).toEqual([3, 1, 2]);
  });
});

describe('algorithm-specific behaviour', () => {
  const byId = (id: string) => ALGORITHMS.find((a) => a.id === id)!.run;

  it('selection sort swaps at most n-1 times', () => {
    const input = randomArray(100);
    const swaps = run(byId('selection'), input).steps.filter((s) => s.type === 'swap');
    expect(swaps.length).toBeLessThanOrEqual(99);
  });

  it('bubble sort stops after one pass on sorted input', () => {
    const input = range(100);
    const compares = run(byId('bubble'), input).steps.filter((s) => s.type === 'compare');
    expect(compares.length).toBe(99);
  });

  it('quick sort handles large sorted input without deep recursion', () => {
    const input = range(5000);
    expect(run(byId('quick'), input).values).toEqual(input);
  });
});

function range(n: number): number[] {
  return Array.from({ length: n }, (_, k) => k);
}
