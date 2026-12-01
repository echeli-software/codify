import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { ToastService } from '@codify/ui-bootstrap';
import { PET_CATALOG } from '@codify/domain';
import { AdminPetsClient, type AdminPetEvent } from '@codify/api-client';
import {
  PetEventsPage,
  isoToUtcInput,
  utcInputToIso,
  validateEventDraft,
} from './pet-events.page';

const settle = () => new Promise((r) => setTimeout(r, 0));

const bruxa = PET_CATALOG.filter((e) => e.event === 'bruxa');
const event = (over: Partial<AdminPetEvent> = {}): AdminPetEvent => ({
  key: 'bruxa',
  names: { 'pt-BR': 'Halloween', 'en-US': 'Halloween' },
  entries: bruxa.map((e) => ({ key: e.key, names: e.names, art: e.art })),
  startsAt: '2026-10-24T00:00:00.000Z',
  endsAt: '2026-11-01T00:00:00.000Z',
  next: {
    startsAt: '2027-10-24T00:00:00.000Z',
    endsAt: '2027-11-01T00:00:00.000Z',
  },
  goalLessons: 5,
  isActive: true,
  ...over,
});

describe('pet event drafts', () => {
  it('round-trips ISO instants through UTC datetime-local values', () => {
    expect(isoToUtcInput('2026-10-24T00:00:00.000Z')).toBe('2026-10-24T00:00');
    expect(utcInputToIso('2026-10-24T00:00')).toBe('2026-10-24T00:00:00.000Z');
    expect(utcInputToIso('')).toBeNull();
    expect(utcInputToIso('24/10/2026')).toBeNull();
  });

  it('validates start < end, under a year, and a 1–1000 goal', () => {
    const ok = {
      startsAt: '2026-10-24T00:00',
      endsAt: '2026-11-01T00:00',
      goalLessons: 5,
      isActive: true,
    };
    expect(validateEventDraft(ok)).toEqual({});
    expect(validateEventDraft({ ...ok, endsAt: ok.startsAt })).toEqual({
      endsAt: 'admin.pets.events.invalidWindow',
    });
    expect(validateEventDraft({ ...ok, endsAt: '2027-10-24T00:00' })).toEqual({
      endsAt: 'admin.pets.events.invalidWindow',
    });
    expect(validateEventDraft({ ...ok, startsAt: '' })).toHaveProperty(
      'endsAt',
    );
    expect(validateEventDraft({ ...ok, goalLessons: '0' })).toEqual({
      goalLessons: 'admin.pets.events.invalidGoal',
    });
  });
});

describe('PetEventsPage', () => {
  async function mount() {
    const client = {
      events: jest.fn().mockResolvedValue([event()]),
      updateEvent: jest.fn(async (_k: string, body: Partial<AdminPetEvent>) =>
        event({ ...body }),
      ),
    };
    const toast = { success: jest.fn(), error: jest.fn() };
    await TestBed.configureTestingModule({
      imports: [PetEventsPage],
      providers: [
        provideI18n(),
        { provide: AdminPetsClient, useValue: client },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PetEventsPage);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const type = async (sel: string, value: string) => {
      const input = el.querySelector(sel) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const submit = async () => {
      (el.querySelector('form button[type="submit"]') as HTMLElement).click();
      fixture.detectChanges();
      await settle();
      fixture.detectChanges();
    };
    return { fixture, el, client, toast, type, submit };
  }

  it('explains that dates recur yearly and movable holidays need yearly edits', async () => {
    const { el } = await mount();
    const note = el.querySelector('[data-testid="recur-note"]')?.textContent;
    expect(note).toContain('every later year');
    expect(note).toContain('Carnaval');
    expect(el.querySelectorAll('[data-key="bruxa"] cdf-pet svg')).toHaveLength(
      bruxa.length,
    );
    expect((el.querySelector('#bruxa-starts') as HTMLInputElement).value).toBe(
      '2026-10-24T00:00',
    );
    expect(el.textContent).toContain(
      '2027-10-24 00:00 UTC – 2027-11-01 00:00 UTC',
    );
  });

  it('blocks an end before the start, then saves a valid edit as UTC', async () => {
    const { fixture, el, client, toast, type, submit } = await mount();

    await type('#bruxa-ends', '2026-10-20T00:00');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);
    await submit();
    expect(client.updateEvent).not.toHaveBeenCalled();
    expect(el.textContent).toContain(
      'The end must come after the start, less than a year later.',
    );

    await type('#bruxa-ends', '2026-11-02T00:00');
    await type('#bruxa-goal', '3');
    await submit();
    expect(client.updateEvent).toHaveBeenCalledWith('bruxa', {
      startsAt: '2026-10-24T00:00:00.000Z',
      endsAt: '2026-11-02T00:00:00.000Z',
      goalLessons: 3,
      isActive: true,
    });
    expect(toast.success).toHaveBeenCalled();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });
});
