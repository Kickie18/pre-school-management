import { computed, signal, WritableSignal } from '@angular/core';

export interface SignalStoreState<T> {
  state: WritableSignal<T>;
  select: <K>(selector: (state: T) => K) => ReturnType<typeof computed<K>>;
  patch: (partial: Partial<T>) => void;
  set: (value: T) => void;
}

/** Minimal signal-store factory: a single source-of-truth signal plus typed selectors. */
export function createSignalStore<T extends object>(initialState: T): SignalStoreState<T> {
  const state = signal<T>(initialState);

  return {
    state,
    select: <K>(selector: (s: T) => K) => computed(() => selector(state())),
    patch: (partial: Partial<T>) => state.update((current) => ({ ...current, ...partial })),
    set: (value: T) => state.set(value),
  };
}
