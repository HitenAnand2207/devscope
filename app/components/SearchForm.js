'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { cleanQuery, mergeSuggestions } from '../utils/suggest';
import { RECENT_KEY, SAVED_KEY, useStoredList } from '../utils/useStoredList';
import { cleanUsername } from '../utils/username';

const NOTHING = { query: '', users: [] };

// Sets the part that was typed apart from the rest, as search engines do.
function Match({ text, query }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<span className="font-normal text-muted">{text.slice(at, at + query.length)}</span>{text.slice(at + query.length)}</>;
}

// With `against`, submitting opens a comparison instead of a report.
export default function SearchForm({ against, label = 'GitHub username', action = 'Show report', shortcut = false }) {
  const router = useRouter();
  const input = useRef(null);
  const id = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [found, setFound] = useState(NOTHING);
  const [pending, startTransition] = useTransition();
  const [recent] = useStoredList(RECENT_KEY);
  const [saved] = useStoredList(SAVED_KEY);

  const query = cleanQuery(value);
  // Until the new answer arrives, keep only the earlier results that still fit.
  const fresh = found.query === query ? found.users : found.users.filter((u) => query.length > 1 && u.login.toLowerCase().includes(query.toLowerCase()));
  const options = mergeSuggestions(query, [...recent, ...saved], fresh).filter((u) => u.login.toLowerCase() !== against?.toLowerCase());
  const showing = open && options.length > 0;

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

  useEffect(() => {
    if (query.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(query.toLowerCase())}`, { signal: abort.signal });
        if (!res.ok) return;
        const { users } = await res.json();
        setFound({ query, users });
        setActive(-1);
      } catch {} // offline or replaced by a newer search: typing a full username still works
    }, 200);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query]);

  function go(username) {
    setError('');
    setOpen(false);
    setActive(-1);
    startTransition(() => router.push(against ? `/compare/${against}/${username}` : `/u/${username}`));
  }

  function choose(user) {
    setValue(user.login);
    go(user.login);
  }

  function submit(e) {
    e.preventDefault();
    if (showing && options[active]) return choose(options[active]);
    const username = cleanUsername(value);
    if (username) return go(username);
    setError('Usernames use letters, numbers and single hyphens, up to 39 characters.');
    input.current?.focus();
  }

  function onKeyDown(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && showing) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && options.length) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      // One extra stop, -1, puts the visitor back in what they typed.
      setActive(open ? ((active + 1 + step + options.length + 1) % (options.length + 1)) - 1 : step > 0 ? 0 : options.length - 1);
      setOpen(true);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-4 top-[15px] text-sky-muted">
            <circle cx="7.75" cy="7.75" r="5" />
            <path d="m11.5 11.5 4 4" />
          </svg>
          <input
            ref={input}
            id={id}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setActive(-1);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={() => {
              setOpen(false);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            placeholder="octocat"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showing}
            aria-controls={`${id}-list`}
            aria-activedescendant={showing && options[active] ? `${id}-${active}` : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="min-h-[48px] peer w-full rounded-lg border border-sky-control bg-sky-raised pl-11 pr-12 text-lg text-sky-text transition-colors placeholder:text-sky-muted hover:border-sky-muted"
          />
          {shortcut && !value && (
            <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-3 hidden h-6 w-6 place-items-center rounded border border-sky-control font-sans text-sm text-sky-muted peer-focus:hidden md:grid">/</kbd>
          )}
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label="Suggested users"
            hidden={!showing}
            onMouseDown={(e) => e.preventDefault()} // keeps focus in the field until the click lands
            className="menu left-0 mt-1 w-full"
          >
            {showing && options.map((user, i) => (
              <li
                key={user.login}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onClick={() => choose(user)}
                onMouseMove={() => i !== active && setActive(i)}
                className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-3 ${i === active ? 'bg-paper' : ''}`}
              >
                <img src={user.avatar} alt="" width={28} height={28} className="shrink-0 rounded-full bg-line" />
                <span className="min-w-0 truncate font-medium"><Match text={user.login} query={query} /></span>
                {user.name && <span className="min-w-0 flex-1 truncate text-[15px] text-muted">{user.name}</span>}
                {user.known && <span className="ml-auto shrink-0 text-[13px] text-muted">{recent.includes(user.login) ? 'Viewed' : 'Saved'}</span>}
              </li>
            ))}
          </ul>
        </div>
        <button className="btn btn-primary min-h-[48px] shrink-0 px-5" disabled={pending}>{pending ? 'Loading' : action}</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-[15px] text-star">{error}</p>}
    </form>
  );
}
