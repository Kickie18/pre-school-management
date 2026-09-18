import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

describe('roleGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['hasRole']);
    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['warning']) },
      ],
    });
  });

  it('allows access for permitted roles', () => {
    authServiceSpy.hasRole.and.returnValue(true);

    const result = TestBed.runInInjectionContext(() => roleGuard(['SuperAdmin'])({} as never, {} as never));

    expect(result).toBeTrue();
  });

  it('redirects when role is not permitted', () => {
    authServiceSpy.hasRole.and.returnValue(false);
    routerSpy.createUrlTree.and.returnValue('redirect' as never);

    const result = TestBed.runInInjectionContext(() => roleGuard(['SuperAdmin'])({} as never, {} as never));

    expect(result).toBe('redirect' as never);
  });
});
