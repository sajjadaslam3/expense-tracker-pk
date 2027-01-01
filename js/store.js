// Keeps all data as one JSON value in the browser's localStorage.
// Nothing is ever sent to a server.

import { cleanData } from './model.js';

// Every site on <name>.github.io shares one storage area, so the key is specific.
export const STORAGE_KEY = 'expense-tracker:v1';

export class StoreError extends Error {
  /** @param {'full' | 'blocked' | 'unreadable'} code */
  constructor(code) {
    super(`Storage is ${code}`);
    this.code = code;
  }
}

/** Storage that lives only as long as the page. Used by the demo and the tests. */
export function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, String(value)),
  };
}

export function createStore(storage) {
  const listeners = [];

  function read() {
    let saved;
    try {
      saved = storage.getItem(STORAGE_KEY);
    } catch {
      throw new StoreError('blocked');
    }
    if (saved === null) return cleanData({});
    try {
      return cleanData(JSON.parse(saved));
    } catch {
      throw new StoreError('unreadable');
    }
  }

  function replace(data) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      const full = /quota/i.test(error?.name);
      throw new StoreError(full ? 'full' : 'blocked');
    }
    listeners.forEach((listener) => listener());
  }

  return {
    read,
    /** Saves a whole new set of data, such as a restored backup. */
    replace,
    /** Changes the data in one step: either all of the change is saved or none. */
    update(change) {
      const data = read();
      change(data);
      replace(data);
    },
    /** Calls `listener` after every save. */
    onChange(listener) {
      listeners.push(listener);
    },
  };
}
