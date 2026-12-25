'use client';

export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('devscope.theme', next);
    } catch {}
  }
  return (
    <button type="button" onClick={toggle} className="grid h-11 w-11 place-items-center rounded-lg text-sky-muted transition-colors hover:bg-sky-raised hover:text-sky-text" aria-label="Switch between light and dark theme">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2.500a7.500 7.500 0 0 1 0 15z" fill="currentColor" />
      </svg>
    </button>
  );
}
