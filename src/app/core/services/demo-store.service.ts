import { DestroyRef, Injectable, WritableSignal, effect, inject, signal } from '@angular/core';

/** Change this when saved data no longer matches the models. */
const KEY_PREFIX = 'jobiri-demo-v1:';

/**
 * Saves prototype data in this browser, so a refresh keeps it and the HR tab and candidate tab share it.
 * Remove this when the real API is ready.
 */
@Injectable({ providedIn: 'root' })
export class DemoStoreService {
  private readonly destroyRef = inject(DestroyRef);

  /** localStorage is shared by every tab. sessionStorage belongs to one tab. */
  savedSignal<T>(name: string, initial: T, storage: Storage = localStorage): WritableSignal<T> {
    const key = KEY_PREFIX + name;
    const state = signal<T>(this.read(storage.getItem(key), initial));
    effect(() => {
      const value = state();
      if (value !== initial) {
        this.write(storage, key, value);
      }
    });
    this.followOtherTabs(key, state, initial, storage);
    return state;
  }

  /** Clears everything the prototype saved, then loads the sample data again. */
  reset(): void {
    [localStorage, sessionStorage].forEach((storage) =>
      Object.keys(storage)
        .filter((key) => key.startsWith(KEY_PREFIX))
        .forEach((key) => storage.removeItem(key)),
    );
    location.reload();
  }

  private followOtherTabs<T>(key: string, state: WritableSignal<T>, initial: T, storage: Storage): void {
    const onChange = (event: StorageEvent): void => {
      if (event.storageArea === storage && event.key === key) {
        state.set(this.read(event.newValue, initial));
      }
    };
    window.addEventListener('storage', onChange);
    this.destroyRef.onDestroy(() => window.removeEventListener('storage', onChange));
  }

  private read<T>(saved: string | null, initial: T): T {
    if (!saved) {
      return initial;
    }
    try {
      return JSON.parse(saved) as T;
    } catch {
      return initial;
    }
  }

  private write<T>(storage: Storage, key: string, value: T): void {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or blocked. The page still works until it is refreshed.
    }
  }
}
