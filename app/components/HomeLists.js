'use client';
import Link from 'next/link';
import { RECENT_KEY, SAVED_KEY, useStoredList } from '../utils/useStoredList';

function List({ title, storageKey }) {
  const [users, setUsers] = useStoredList(storageKey);
  if (!users.length) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-line pb-3">
        <h2>{title}</h2>
        <button type="button" className="min-h-[44px] text-[15px] text-muted hover:text-ink" onClick={() => setUsers(() => [])}>Clear</button>
      </div>
      <ul>
        {users.map((u) => (
          <li key={u} className="border-b border-line">
            <Link href={`/u/${u}`} className="flex min-h-[52px] items-center gap-3 transition-colors hover:bg-panel">
              <img src={`https://github.com/${u}.png?size=56`} alt="" width={28} height={28} loading="lazy" className="rounded-full bg-line" />
              {u}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HomeLists() {
  return (
    <div className="wrap grid gap-12 pb-12 pt-4 empty:hidden md:grid-cols-2">
      <List title="Saved" storageKey={SAVED_KEY} />
      <List title="Recently viewed" storageKey={RECENT_KEY} />
    </div>
  );
}
