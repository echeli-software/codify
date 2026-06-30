import { TestBed } from '@angular/core/testing';
import { InterestPicker } from './interest-picker.js';

describe('InterestPicker.toggle', () => {
  it('adds then removes a slug, emitting the new set', () => {
    TestBed.configureTestingModule({
      imports: [InterestPicker],
    });

    const fixture = TestBed.createComponent(InterestPicker);
    fixture.componentRef.setInput('topics', []);
    fixture.componentRef.setInput('selected', []);
    const c = fixture.componentInstance;

    const emitted: string[][] = [];
    // @ts-expect-error test access to the output
    c.selectedChange.subscribe((v: string[]) => emitted.push(v));

    c.toggle('frontend');
    fixture.componentRef.setInput('selected', emitted[0]);

    c.toggle('ai-llms');
    fixture.componentRef.setInput('selected', emitted[1]);

    c.toggle('frontend');
    fixture.componentRef.setInput('selected', emitted[2]);

    expect(emitted.at(-1)).toEqual(['ai-llms']);
  });
});
