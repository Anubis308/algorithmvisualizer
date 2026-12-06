import { bubbleSort, selectionSort } from './algorithms';
import { SortPlayer } from './sort-player';

describe('SortPlayer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('replays one step per tick and finishes sorted', () => {
    const player = new SortPlayer();
    player.load([3, 1, 2]);
    player.start(bubbleSort, 10);
    expect(player.state()).toBe('running');

    vi.advanceTimersByTime(10);
    expect(player.stepCount()).toBe(1);

    vi.runAllTimers();
    expect(player.state()).toBe('done');
    expect(player.values()).toEqual([1, 2, 3]);
    expect([...player.sorted()].sort()).toEqual([0, 1, 2]);
    expect(player.comparing()).toEqual([]);
    expect(player.writing()).toEqual([]);
  });

  it('stop() leaves the values untouched afterwards', () => {
    const player = new SortPlayer();
    player.load([5, 4, 3, 2, 1]);
    player.start(selectionSort, 10);
    vi.advanceTimersByTime(30);
    player.stop();
    const snapshot = player.values();

    vi.advanceTimersByTime(10_000);
    expect(player.values()).toBe(snapshot);
    expect(player.state()).toBe('stopped');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('load() during a run cancels it and keeps the new data', () => {
    const player = new SortPlayer();
    player.load([5, 4, 3, 2, 1]);
    player.start(selectionSort, 10);
    vi.advanceTimersByTime(30);

    player.load([9, 8, 7]);
    vi.advanceTimersByTime(10_000);
    expect(player.values()).toEqual([9, 8, 7]);
    expect(player.state()).toBe('idle');
    expect(player.stepCount()).toBe(0);
  });

  it('starting again never runs two sorts at once', () => {
    const player = new SortPlayer();
    player.load([4, 3, 2, 1]);
    player.start(bubbleSort, 10);
    player.start(bubbleSort, 10);
    expect(vi.getTimerCount()).toBe(1);
    vi.runAllTimers();
    expect(player.values()).toEqual([1, 2, 3, 4]);
  });
});
