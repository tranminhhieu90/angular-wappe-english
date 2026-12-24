// core/services/auth.service.ts
import { inject, Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, map, Observable, of, switchMap, tap } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { AuthTokenService } from './auth-token.service';
import {
  AuthPayload,
  AuthResponse,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  UserProfile,
} from '../models/auth.models';

// ─── Service ──────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class AuthService extends BaseApiService {
  private readonly tokenService = inject(AuthTokenService);
  private readonly router = inject(Router);
  protected override readonly serviceName = 'auth' as const;

  constructor() {
    super();
    console.log('AuthService initialized', this.serviceName);
  }
  // State
  private readonly _currentUser = signal<UserProfile | null>(this.getUserFromStorage());

  // Selectors
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => !!this._currentUser() && this.tokenService.hasTokens());

  // ── Auth ────────────────────────────────────────────────
  login(payload: LoginPayload, rememberMe = false): Observable<AuthPayload> {
    return this.post<AuthResponse>('auth/login', payload).pipe(
      map((res) => res.data),
      tap((res) => this.handleAuthSuccess(res, rememberMe)),
    );
  }

  register(payload: RegisterPayload): Observable<AuthPayload> {
    return this.post<unknown>('auth/register', payload).pipe(
      switchMap(() => this.login({ email: payload.email, password: payload.password }, true)),
    );
  }

  logout(): Observable<void> {
    if (!this.tokenService.getAccessToken()) {
      this.clearSession();
      this.router.navigate(['/login']);
      return of(void 0);
    }

    return this.post<void>('auth/logout', {}).pipe(
      finalize(() => {
        this.clearSession();
        this.router.navigate(['/login']);
      }),
    );
  }

  // ── Password ────────────────────────────────────────────
  forgotPassword(payload: ForgotPasswordPayload): Observable<void> {
    return this.post<void>('auth/forgot-password', payload);
  }

  resetPassword(payload: ResetPasswordPayload): Observable<void> {
    return this.post<void>('auth/reset-password', payload);
  }

  changePassword(payload: ChangePasswordPayload): Observable<void> {
    return this.patch<void>('auth/change-password', payload);
  }

  // ── Token ───────────────────────────────────────────────
  refreshToken(): Observable<AuthPayload> {
    return this.post<AuthResponse>('auth/refresh', {}).pipe(
      map((res) => res.data),
      tap((res) => {
        this.tokenService.setTokens(res.accessToken, this.tokenService.shouldPersistSession());
        this._currentUser.set(res.user);
        this.saveUserToStorage(res.user);
      }),
    );
  }

  hasActiveSession(): boolean {
    // Route access follows the token; profile state is presentation data.
    if (!this.tokenService.hasTokens()) {
      this.clearSession();
      return false;
    }

    return true;
  }

  clearSession(): void {
    this.tokenService.clear();
    this._currentUser.set(null);
    localStorage.removeItem('currentUser');
    sessionStorage.removeItem('currentUser');
  }

  // ── Profile ─────────────────────────────────────────────
  getProfile(): Observable<UserProfile> {
    return this.get<UserProfile>('auth/me').pipe(
      tap((user) => {
        this._currentUser.set(user);
        this.saveUserToStorage(user);
      }),
    );
  }

  // ── Helpers ─────────────────────────────────────────────
  private handleAuthSuccess(res: AuthPayload, rememberMe: boolean): void {
    this.tokenService.setTokens(res.accessToken, rememberMe);
    this._currentUser.set(res.user);
    this.saveUserToStorage(res.user);
  }

  private saveUserToStorage(user: UserProfile): void {
    if (this.tokenService.shouldPersistSession()) {
      localStorage.setItem('currentUser', JSON.stringify(user));
      sessionStorage.removeItem('currentUser');
      return;
    }

    sessionStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.removeItem('currentUser');
  }

  private getUserFromStorage(): UserProfile | null {
    const raw = localStorage.getItem('currentUser') ?? sessionStorage.getItem('currentUser');
    if (!raw || raw === 'undefined' || raw === 'null') {
      return null;
    }

    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      localStorage.removeItem('currentUser');
      sessionStorage.removeItem('currentUser');
      return null;
    }
  }
}
