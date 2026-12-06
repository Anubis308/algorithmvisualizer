/**
 * A single visual operation emitted by a sorting algorithm.
 *
 * Algorithms never touch the displayed array directly: they work on their
 * own copy and describe every comparison and write as a step. The player
 * replays the steps, which keeps the algorithms pure, testable and
 * cancellable.
 */
export type SortStep =
  /** Two indices are being compared. */
  | { readonly type: 'compare'; readonly i: number; readonly j: number }
  /** The values at two indices are exchanged. */
  | { readonly type: 'swap'; readonly i: number; readonly j: number }
  /** A value is written to an index (used by merge sort). */
  | { readonly type: 'set'; readonly index: number; readonly value: number }
  /** These indices now hold their final values. */
  | { readonly type: 'sorted'; readonly indices: readonly number[] };

export type SortAlgorithm = (values: readonly number[]) => Generator<SortStep, void, undefined>;

/** Applies a step to an array in place. Compare and sorted steps do not change values. */
export function applyStep(values: number[], step: SortStep): void {
  switch (step.type) {
    case 'swap': {
      const tmp = values[step.i];
      values[step.i] = values[step.j];
      values[step.j] = tmp;
      break;
    }
    case 'set':
      values[step.index] = step.value;
      break;
    case 'compare':
    case 'sorted':
      break;
  }
}

/** Returns [from, from + 1, ..., to - 1]. */
export function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let k = from; k < to; k++) {
    out.push(k);
  }
  return out;
}
