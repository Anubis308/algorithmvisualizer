import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DEFAULT_SIZE, randomValues, SortVisualizer } from './sort-visualizer';

describe('SortVisualizer', () => {
  let fixture: ComponentFixture<SortVisualizer>;
  let el: HTMLElement;

  const bars = () => [...el.querySelectorAll<HTMLElement>('.bar')];
  const heights = () => bars().map((b) => parseFloat(b.style.height));
  const button = (label: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
  const input = (label: string) =>
    [...el.querySelectorAll('mat-form-field')]
      .find((f) => f.querySelector('mat-label')?.textContent?.includes(label))!
      .querySelector('input')!;
  const setInput = (label: string, value: string) => {
    const i = input(label);
    i.value = value;
    i.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [SortVisualizer] }).compileComponents();
    fixture = TestBed.createComponent(SortVisualizer);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('renders the default number of bars', () => {
    expect(bars().length).toBe(DEFAULT_SIZE);
  });

  it('sorts the bars and reports completion', () => {
    setInput('Number of elements', '20');
    setInput('Delay', '1');
    button('Sort')!.click();
    fixture.detectChanges();
    expect(button('Stop')).toBeTruthy();
    expect(input('Number of elements').disabled).toBe(true);

    vi.runAllTimers();
    fixture.detectChanges();

    const h = heights();
    expect(h).toEqual([...h].sort((a, b) => a - b));
    expect(el.querySelectorAll('.bar.sorted').length).toBe(20);
    expect(el.querySelector('.status')?.textContent).toContain('Sorted with Selection Sort');
    expect(input('Number of elements').disabled).toBe(false);
  });

  it('stop halts the sort', () => {
    setInput('Delay', '10');
    button('Sort')!.click();
    vi.advanceTimersByTime(50);
    button('Stop')!.click();
    fixture.detectChanges();
    const before = heights();

    vi.advanceTimersByTime(5_000);
    fixture.detectChanges();
    expect(heights()).toEqual(before);
    expect(el.querySelector('.status')?.textContent).toContain('Stopped');
  });

  it('changing the size regenerates the data', () => {
    setInput('Number of elements', '7');
    expect(bars().length).toBe(7);
  });

  it('rejects out-of-range input and disables Sort', () => {
    setInput('Number of elements', '500');
    expect(bars().length).toBe(DEFAULT_SIZE);
    expect(button('Sort')!.disabled).toBe(true);

    setInput('Number of elements', '50');
    setInput('Delay', '-1');
    expect(button('Sort')!.disabled).toBe(true);
  });
});

describe('randomValues', () => {
  it('returns values between 5 and 100 inclusive', () => {
    expect(randomValues(3, () => 0)).toEqual([5, 5, 5]);
    expect(randomValues(2, () => 0.9999)).toEqual([100, 100]);
  });
});
