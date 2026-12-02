import 'reflect-metadata';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { AdminPetsController } from '../pets/admin-pets.controller.js';
import { AdminUserReportsController } from './admin-user-reports.controller.js';
import { UserReportsController } from './user-reports.controller.js';

const roles = (target: object, method?: string) =>
  Reflect.getMetadata(
    ROLES_KEY,
    method ? (target as Record<string, object>)[method] : target,
  );

describe('user reports routes: roles (F34)', () => {
  it('students report; staff (ADMIN and SUPPORT) run the queue', () => {
    expect(roles(UserReportsController.prototype, 'report')).toEqual([
      'STUDENT',
    ]);
    expect(roles(AdminUserReportsController)).toEqual(['ADMIN', 'SUPPORT']);
  });

  it('clear-nickname and display-name reset allow SUPPORT at method level', () => {
    // The Pets admin controller stays ADMIN-only for everything else.
    expect(roles(AdminPetsController)).toEqual(['ADMIN']);
    expect(roles(AdminPetsController.prototype, 'clearPetName')).toEqual([
      'ADMIN',
      'SUPPORT',
    ]);
    expect(roles(AdminPetsController.prototype, 'grantWallet')).toBeUndefined();
    expect(
      roles(AdminUserReportsController.prototype, 'resetDisplayName'),
    ).toEqual(['ADMIN', 'SUPPORT']);
  });

  it('the controller passes the reporter, target and reason to the service', async () => {
    const svc = { report: jest.fn(async () => ({ ok: true })) };
    const ctl = new UserReportsController(svc as never);
    await expect(
      ctl.report({ userId: 'me', role: 'STUDENT' } as never, 'them', {
        reason: 'DISPLAY_NAME',
      }),
    ).resolves.toEqual({ ok: true });
    expect(svc.report).toHaveBeenCalledWith('me', 'them', 'DISPLAY_NAME');
  });
});
