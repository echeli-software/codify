import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { SearchBar } from './search-bar.js';

describe('SearchBar', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  function mount() {
    TestBed.configureTestingModule({
      imports: [SearchBar],
      providers: [provideI18n()],
    });
    const f = TestBed.createComponent(SearchBar);
    const queries: string[] = [];
    f.componentInstance.query.subscribe((q) => queries.push(q));
    f.detectChanges();
    const type = (v: string) => {
      f.componentInstance.value.set(v);
      f.detectChanges();
    };
    return { f, queries, type };
  }

  it('mounting does not search', () => {
    const { queries } = mount();
    jest.advanceTimersByTime(1000);
    expect(queries).toEqual([]);
  });

  it('emits once typing stops, and again when cleared', () => {
    const { queries, type } = mount();
    type('a');
    jest.advanceTimersByTime(100);
    type('an');
    jest.advanceTimersByTime(250);
    expect(queries).toEqual(['an']);
    type('');
    jest.advanceTimersByTime(250);
    expect(queries).toEqual(['an', '']);
  });

  it('text undone before the pause, or a closed page, searches nothing', () => {
    const { f, queries, type } = mount();
    type('a');
    type('');
    jest.advanceTimersByTime(250);
    type('b');
    f.destroy();
    jest.advanceTimersByTime(250);
    expect(queries).toEqual([]);
  });
});
