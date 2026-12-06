import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ALGORITHMS } from '../sorting/algorithms';
import { SortPlayer } from '../sorting/sort-player';

export const MIN_SIZE = 5;
export const MAX_SIZE = 200;
export const DEFAULT_SIZE = 100;
export const MAX_DELAY_MS = 1000;
export const DEFAULT_DELAY_MS = 5;
/** Smallest bar value (percent of the chart height) so every bar stays visible. */
const MIN_VALUE = 5;

export function randomValues(count: number, random: () => number = Math.random): number[] {
  return Array.from(
    { length: count },
    () => MIN_VALUE + Math.floor(random() * (100 - MIN_VALUE + 1)),
  );
}

@Component({
  selector: 'app-sort-visualizer',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './sort-visualizer.html',
  styleUrl: './sort-visualizer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortVisualizer {
  protected readonly algorithms = ALGORITHMS;
  protected readonly limits = { MIN_SIZE, MAX_SIZE, MAX_DELAY_MS };
  protected readonly player = new SortPlayer();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    algorithm: [ALGORITHMS[0].id, Validators.required],
    size: [
      DEFAULT_SIZE,
      [Validators.required, Validators.min(MIN_SIZE), Validators.max(MAX_SIZE), integer],
    ],
    delay: [
      DEFAULT_DELAY_MS,
      [Validators.required, Validators.min(0), Validators.max(MAX_DELAY_MS), integer],
    ],
  });

  private readonly formStatus = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });
  protected readonly canStart = computed(
    () => this.formStatus() === 'VALID' && !this.player.running(),
  );

  protected readonly selectedAlgorithm = toSignal(this.form.controls.algorithm.valueChanges, {
    initialValue: this.form.controls.algorithm.value,
  });
  protected readonly complexity = computed(
    () => ALGORITHMS.find((a) => a.id === this.selectedAlgorithm())?.complexity ?? '',
  );

  protected readonly status = computed(() => {
    const name = ALGORITHMS.find((a) => a.id === this.selectedAlgorithm())?.name ?? '';
    switch (this.player.state()) {
      case 'running':
        return `Sorting with ${name}…`;
      case 'done':
        return `Sorted with ${name} in ${this.player.stepCount()} steps.`;
      case 'stopped':
        return `Stopped after ${this.player.stepCount()} steps.`;
      default:
        return 'Ready.';
    }
  });

  protected readonly comparing = computed(() => new Set(this.player.comparing()));
  protected readonly writing = computed(() => new Set(this.player.writing()));

  constructor() {
    this.player.load(randomValues(DEFAULT_SIZE));

    this.form.controls.size.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.form.controls.size.valid) {
        this.randomize();
      }
    });

    // Lock the settings while a sort is running (delay included: it is read once at start).
    effect(() => {
      const opts = { emitEvent: false };
      if (this.player.running()) {
        this.form.disable(opts);
      } else {
        this.form.enable(opts);
      }
    });

    inject(DestroyRef).onDestroy(() => this.player.stop());
  }

  protected randomize(): void {
    this.player.load(randomValues(this.form.controls.size.value));
  }

  protected start(): void {
    if (!this.canStart()) {
      return;
    }
    const algorithm = ALGORITHMS.find((a) => a.id === this.form.controls.algorithm.value);
    if (algorithm) {
      this.player.start(algorithm.run, this.form.controls.delay.value);
    }
  }

  protected stop(): void {
    this.player.stop();
  }
}

function integer(control: { value: unknown }) {
  return Number.isInteger(control.value) ? null : { integer: true };
}
