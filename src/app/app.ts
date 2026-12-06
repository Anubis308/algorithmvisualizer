import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SortVisualizer } from './visualizer/sort-visualizer';

@Component({
  selector: 'app-root',
  imports: [SortVisualizer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly title = 'Sorting Algorithm Visualizer';
}
