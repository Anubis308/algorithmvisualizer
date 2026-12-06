import { range, SortAlgorithm, SortStep } from './sort-step';

/** Classic selection sort: find the minimum of the unsorted part, swap it into place once per pass. */
export const selectionSort: SortAlgorithm = function* (input) {
  const a = [...input];
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      yield { type: 'compare', i: min, j };
      if (a[j] < a[min]) {
        min = j;
      }
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      yield { type: 'swap', i, j: min };
    }
    yield { type: 'sorted', indices: [i] };
  }
  if (n > 0) {
    yield { type: 'sorted', indices: [n - 1] };
  }
};

/** Bubble sort with a shrinking range and early exit when a pass makes no swaps. */
export const bubbleSort: SortAlgorithm = function* (input) {
  const a = [...input];
  let end = a.length;
  while (end > 1) {
    let lastSwap = 0;
    for (let j = 0; j < end - 1; j++) {
      yield { type: 'compare', i: j, j: j + 1 };
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        yield { type: 'swap', i: j, j: j + 1 };
        lastSwap = j + 1;
      }
    }
    // Everything from the last swap onwards is in its final position.
    yield { type: 'sorted', indices: range(lastSwap, end) };
    end = lastSwap;
  }
  if (end === 1) {
    yield { type: 'sorted', indices: [0] };
  }
};

/** Insertion sort, shown as adjacent swaps while the new element moves left. */
export const insertionSort: SortAlgorithm = function* (input) {
  const a = [...input];
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0; j--) {
      yield { type: 'compare', i: j - 1, j };
      if (a[j - 1] <= a[j]) {
        break;
      }
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
      yield { type: 'swap', i: j - 1, j };
    }
  }
  yield { type: 'sorted', indices: range(0, a.length) };
};

/** Top-down merge sort; writes back from a temporary buffer with `set` steps. */
export const mergeSort: SortAlgorithm = function* (input) {
  const a = [...input];

  function* sort(lo: number, hi: number): Generator<SortStep, void, undefined> {
    if (hi - lo < 2) {
      return;
    }
    const mid = (lo + hi) >>> 1;
    yield* sort(lo, mid);
    yield* sort(mid, hi);

    const merged: number[] = [];
    let l = lo;
    let r = mid;
    while (l < mid && r < hi) {
      yield { type: 'compare', i: l, j: r };
      merged.push(a[l] <= a[r] ? a[l++] : a[r++]);
    }
    while (l < mid) merged.push(a[l++]);
    while (r < hi) merged.push(a[r++]);

    for (let k = 0; k < merged.length; k++) {
      a[lo + k] = merged[k];
      yield { type: 'set', index: lo + k, value: merged[k] };
    }
  }

  yield* sort(0, a.length);
  yield { type: 'sorted', indices: range(0, a.length) };
};

/**
 * Quick sort (Lomuto partition, middle element as pivot so already-sorted
 * input is not the worst case). Uses an explicit stack, recursing into the
 * smaller side first, so stack depth stays O(log n).
 */
export const quickSort: SortAlgorithm = function* (input) {
  const a = [...input];
  const stack: [number, number][] = [[0, a.length - 1]];

  while (stack.length > 0) {
    const [lo, hi] = stack.pop()!;
    if (lo > hi) {
      continue;
    }
    if (lo === hi) {
      yield { type: 'sorted', indices: [lo] };
      continue;
    }

    const mid = (lo + hi) >>> 1;
    if (mid !== hi) {
      [a[mid], a[hi]] = [a[hi], a[mid]];
      yield { type: 'swap', i: mid, j: hi };
    }

    let store = lo;
    for (let j = lo; j < hi; j++) {
      yield { type: 'compare', i: j, j: hi };
      if (a[j] < a[hi]) {
        if (j !== store) {
          [a[j], a[store]] = [a[store], a[j]];
          yield { type: 'swap', i: j, j: store };
        }
        store++;
      }
    }
    if (store !== hi) {
      [a[store], a[hi]] = [a[hi], a[store]];
      yield { type: 'swap', i: store, j: hi };
    }
    yield { type: 'sorted', indices: [store] };

    // Push the larger side first so the smaller side is processed next.
    const left: [number, number] = [lo, store - 1];
    const right: [number, number] = [store + 1, hi];
    if (store - lo > hi - store) {
      stack.push(left, right);
    } else {
      stack.push(right, left);
    }
  }
};

/** Heap sort: build a max-heap, then repeatedly move the root to the end. */
export const heapSort: SortAlgorithm = function* (input) {
  const a = [...input];
  const n = a.length;

  function* siftDown(start: number, end: number): Generator<SortStep, void, undefined> {
    let root = start;
    for (;;) {
      const left = 2 * root + 1;
      if (left >= end) {
        return;
      }
      let largest = root;
      yield { type: 'compare', i: largest, j: left };
      if (a[left] > a[largest]) largest = left;
      const right = left + 1;
      if (right < end) {
        yield { type: 'compare', i: largest, j: right };
        if (a[right] > a[largest]) largest = right;
      }
      if (largest === root) {
        return;
      }
      [a[root], a[largest]] = [a[largest], a[root]];
      yield { type: 'swap', i: root, j: largest };
      root = largest;
    }
  }

  for (let start = (n >>> 1) - 1; start >= 0; start--) {
    yield* siftDown(start, n);
  }
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    yield { type: 'swap', i: 0, j: end };
    yield { type: 'sorted', indices: [end] };
    yield* siftDown(0, end);
  }
  if (n > 0) {
    yield { type: 'sorted', indices: [0] };
  }
};

export interface AlgorithmInfo {
  readonly id: string;
  readonly name: string;
  readonly complexity: string;
  readonly run: SortAlgorithm;
}

export const ALGORITHMS: readonly AlgorithmInfo[] = [
  { id: 'selection', name: 'Selection Sort', complexity: 'O(n²)', run: selectionSort },
  { id: 'bubble', name: 'Bubble Sort', complexity: 'O(n²)', run: bubbleSort },
  { id: 'insertion', name: 'Insertion Sort', complexity: 'O(n²)', run: insertionSort },
  { id: 'merge', name: 'Merge Sort', complexity: 'O(n log n)', run: mergeSort },
  { id: 'quick', name: 'Quick Sort', complexity: 'O(n log n) average', run: quickSort },
  { id: 'heap', name: 'Heap Sort', complexity: 'O(n log n)', run: heapSort },
];
