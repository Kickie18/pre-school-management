import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';
import { environment } from '@env/environment';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenStorageSpy: jasmine.SpyObj<TokenStorageService>;

  beforeEach(() => {
    tokenStorageSpy = jasmine.createSpyObj('TokenStorageService', [
      'getAccessToken',
      'getRefreshToken',
      'getCurrentUser',
      'setTokens',
      'setCurrentUser',
      'clear',
    ]);
    tokenStorageSpy.getAccessToken.and.returnValue(null);
    tokenStorageSpy.getCurrentUser.and.returnValue(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TokenStorageService, useValue: tokenStorageSpy },
        { provide: Router, useValue: jasmine.createSpyObj('Router', ['navigate']) },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('starts unauthenticated', () => {
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('persists session and updates signals on successful login', () => {
    service.login({ email: 'admin@preschool.local', password: 'Admin@123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}${API_ENDPOINTS.auth.login}`);
    req.flush({
      success: true,
      message: 'OK',
      errors: [],
      data: {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user: { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', roleName: 'SuperAdmin', schoolBranchId: null },
      },
    });

    expect(tokenStorageSpy.setTokens).toHaveBeenCalledWith('access-token', 'refresh-token');
    expect(service.isAuthenticated()).toBeTrue();
  });
});
