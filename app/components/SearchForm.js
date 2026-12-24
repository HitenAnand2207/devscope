'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { cleanUsername } from '../utils/username';

// With `against`, submitting opens a comparison instead of a report.
export default function SearchForm({ against, label = 'GitHub username', action = 'Show report', shortcut = false }) {
  const router = useRouter();
  const input = useRef(null);
  const id = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);

  function submit(e) {
    e.preventDefault();
    const username = cleanUsername(value);
    if (!username) {
      setError('Usernames use letters, numbers and single hyphens, up to 39 characters.');
      input.current?.focus();
      return;
    }
    setError('');
    startTransition(() => router.push(against ? `/compare/${against}/${username}` : `/u/${username}`));
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="mb-2 block text-[15px] font-semibold">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={input}
          id={id}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="octocat"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-[48px] w-full min-w-0 flex-1 rounded-lg border border-sky-line bg-white px-4 text-lg text-sky placeholder:text-[#6B76A3]"
        />
        <button className="btn btn-star min-h-[48px] shrink-0 px-5" disabled={pending}>{pending ? 'Loading' : action}</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-[15px] text-star">{error}</p>}
    </form>
  );
}
