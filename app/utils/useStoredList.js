'use client';
import { useCallback, useSyncExternalStore } from 'react';
import { cleanUsername } from './username';

export const RECENT_KEY = 'devscope.recentUsers';
export const SAVED_KEY = 'devscope.favoriteUsers';
const EVENT = 'devscope:list';
const EMPTY = [];
const parsed = new Map(); // raw string per key, so snapshots stay referentially stable

function read(key) {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const hit = parsed.get(key);
  if (hit && hit.raw === raw) return hit.list;
  let list = EMPTY;
  try {
    const value = JSON.parse(raw || '[]');
    if (Array.isArray(value)) list = value.map(cleanUsername).filter(Boolean);
  } catch {}
  parsed.set(key, { raw, list });
  return list;
}

function subscribe(fn) {
  window.addEventListener('storage', fn);
  window.addEventListener(EVENT, fn);
  return () => {
    window.removeEventListener('storage', fn);
    window.removeEventListener(EVENT, fn);
  };
}

export function useStoredList(key) {
  const list = useSyncExternalStore(subscribe, () => read(key), () => EMPTY);
  const update = useCallback((fn) => {
    try {
      localStorage.setItem(key, JSON.stringify(fn(read(key))));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, [key]);
  return [list, update];
}
