import { Injectable } from '@angular/core';
import { createSignalStore } from '../store/create-signal-store';
import { AuthUser } from '../../core/models/auth.model';

export interface UserState {
  profile: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = { profile: null, loading: false, error: null };

/** Feature-scoped signal state for the current user profile (separate from AuthService session tokens). */
@Injectable({ providedIn: 'root' })
export class UserSignalStore {
  private readonly store = createSignalStore<UserState>(initialState);

  readonly profile = this.store.select((s) => s.profile);
  readonly loading = this.store.select((s) => s.loading);
  readonly error = this.store.select((s) => s.error);

  setProfile(profile: AuthUser): void {
    this.store.patch({ profile, loading: false, error: null });
  }

  setLoading(loading: boolean): void {
    this.store.patch({ loading });
  }

  setError(error: string): void {
    this.store.patch({ error, loading: false });
  }

  reset(): void {
    this.store.set(initialState);
  }
}
