import { computed, signal } from '@angular/core';
import { applyStep, SortAlgorithm, SortStep } from './sort-step';

export type PlayerState = 'idle' | 'running' | 'done' | 'stopped';

/** When the delay is 0, this many steps are replayed per animation frame. */
const STEPS_PER_FRAME_AT_MAX_SPEED = 8;

/**
 * Replays the steps of a sorting algorithm onto a values array, one step per
 * tick. Only one timer is ever pending, so a run can always be stopped
 * cleanly and two runs can never overlap.
 */
export class SortPlayer {
  readonly values = signal<readonly number[]>([]);
  readonly comparing = signal<readonly number[]>([]);
  readonly writing = signal<readonly number[]>([]);
  readonly sorted = signal<ReadonlySet<number>>(new Set());
  readonly state = signal<PlayerState>('idle');
  readonly stepCount = signal(0);
  readonly running = computed(() => this.state() === 'running');

  private steps: Iterator<SortStep, void, undefined> | null = null;
  private delayMs = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private frame: number | null = null;

  /** Replaces the data. Stops any run in progress. */
  load(values: readonly number[]): void {
    this.stop();
    this.values.set([...values]);
    this.clearHighlights();
    this.sorted.set(new Set());
    this.stepCount.set(0);
    this.state.set('idle');
  }

  /** Starts sorting the current values. Any previous run is stopped first. */
  start(algorithm: SortAlgorithm, delayMs: number): void {
    this.stop();
    this.clearHighlights();
    this.sorted.set(new Set());
    this.stepCount.set(0);
    this.delayMs = Math.max(0, delayMs);
    this.steps = algorithm(this.values())[Symbol.iterator]();
    this.state.set('running');
    this.schedule();
  }

  /** Stops the current run, leaving the values as they are. */
  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
    this.steps = null;
    if (this.state() === 'running') {
      this.state.set('stopped');
      this.clearHighlights();
    }
  }

  private schedule(): void {
    if (this.delayMs === 0) {
      this.frame = requestAnimationFrame(() => {
        this.frame = null;
        this.tick(STEPS_PER_FRAME_AT_MAX_SPEED);
      });
    } else {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.tick(1);
      }, this.delayMs);
    }
  }

  private tick(maxSteps: number): void {
    if (!this.steps) {
      return;
    }
    const values = [...this.values()];
    let sorted: Set<number> | null = null;
    let comparing: readonly number[] = [];
    let writing: readonly number[] = [];
    let applied = 0;

    while (applied < maxSteps) {
      const next = this.steps.next();
      if (next.done) {
        this.stepCount.update((c) => c + applied);
        this.finish(values, sorted);
        return;
      }
      const step = next.value;
      applyStep(values, step);
      applied++;
      switch (step.type) {
        case 'compare':
          comparing = [step.i, step.j];
          writing = [];
          break;
        case 'swap':
          comparing = [];
          writing = [step.i, step.j];
          break;
        case 'set':
          comparing = [];
          writing = [step.index];
          break;
        case 'sorted':
          sorted ??= new Set(this.sorted());
          for (const k of step.indices) sorted.add(k);
          break;
      }
    }

    this.values.set(values);
    this.comparing.set(comparing);
    this.writing.set(writing);
    if (sorted) this.sorted.set(sorted);
    this.stepCount.update((c) => c + applied);
    this.schedule();
  }

  private finish(values: number[], sorted: Set<number> | null): void {
    this.steps = null;
    this.values.set(values);
    if (sorted) this.sorted.set(sorted);
    this.clearHighlights();
    this.state.set('done');
  }

  private clearHighlights(): void {
    this.comparing.set([]);
    this.writing.set([]);
  }
}
