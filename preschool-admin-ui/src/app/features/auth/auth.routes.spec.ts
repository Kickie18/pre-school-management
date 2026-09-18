import { AUTH_ROUTES } from './auth.routes';

describe('AUTH_ROUTES', () => {
  it('redirects empty path to login', () => {
    const redirect = AUTH_ROUTES.find((r) => r.path === '');
    expect(redirect?.redirectTo).toBe('login');
  });

  it('registers a lazy-loaded login route protected by guestGuard', () => {
    const loginRoute = AUTH_ROUTES.find((r) => r.path === 'login');
    expect(loginRoute).toBeTruthy();
    expect(loginRoute?.canActivate?.length).toBe(1);
    expect(loginRoute?.loadComponent).toBeDefined();
  });
});
