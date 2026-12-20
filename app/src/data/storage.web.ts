import type { Changes } from './storage';

// The web build is only for trying things out, so the browser's own storage is enough.
const PREFIX = 'bouldr/';
const keys = () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX));

export function readRows(): Map<string, string> {
  return new Map(keys().map((key) => [key.slice(PREFIX.length), localStorage.getItem(key) ?? '']));
}

export function writeRows(changes: Changes) {
  for (const [key, value] of changes) {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  }
}

export function eraseRows() {
  keys().forEach((key) => localStorage.removeItem(key));
}
