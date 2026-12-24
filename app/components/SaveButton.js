'use client';
import { useEffect } from 'react';
import { RECENT_KEY, SAVED_KEY, useStoredList } from '../utils/useStoredList';

export default function SaveButton({ login }) {
  const [saved, setSaved] = useStoredList(SAVED_KEY);
  const [, setRecent] = useStoredList(RECENT_KEY);
  const same = (u) => u.toLowerCase() === login.toLowerCase();
  const isSaved = saved.some(same);

  useEffect(() => {
    setRecent((list) => [login, ...list.filter((u) => u.toLowerCase() !== login.toLowerCase())].slice(0, 8));
  }, [login, setRecent]);

  return (
    <button
      type="button"
      className="btn btn-sky"
      aria-pressed={isSaved}
      onClick={() => setSaved((list) => (list.some(same) ? list.filter((u) => !same(u)) : [login, ...list].slice(0, 24)))}
    >
      {isSaved ? 'Saved' : 'Save'}
    </button>
  );
}
