import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideI18n } from '@codify/i18n';
import { provideAuth } from '@codify/auth';
import { provideApiClient, MeClient } from '@codify/api-client';
import { ProfilePage } from './profile.page.js';

describe('ProfilePage daily goal', () => {
  it('persists the chosen goal via MeClient.update', async () => {
    const patches: unknown[] = [];
    const me = {
      me: async () => ({ dailyXpGoal: 20, interests: [] }),
      update: async (p: unknown) => (patches.push(p), {}),
    };
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]), provideHttpClient(), provideIonicAngular(), provideAuth(),
        provideApiClient({ baseUrl: 'http://x/api' }), provideI18n(),
        { provide: MeClient, useValue: me },
      ],
    });
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();
    fixture.componentInstance.onDailyGoalChange(30);
    expect(patches.at(-1)).toMatchObject({ dailyXpGoal: 30 });
  });
});
