import SearchForm from './components/SearchForm';

export default function NotFound() {
  return (
    <section className="on-sky bg-sky pb-20 pt-12 text-sky-text">
      <div className="wrap">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">This page doesn’t exist</h1>
        <p className="mt-4 text-lg text-sky-muted">Snapshots are kept for 180 days, so an old link may have expired. You can open a current report instead.</p>
        <div className="mt-8 max-w-xl"><SearchForm /></div>
      </div>
    </section>
  );
}
