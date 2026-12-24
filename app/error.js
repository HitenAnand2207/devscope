'use client';

export default function ErrorPage({ reset }) {
  return (
    <section className="on-sky bg-sky pb-20 pt-12 text-sky-text">
      <div className="wrap">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">This page could not be loaded</h1>
        <p className="mt-4 text-lg text-sky-muted">Something failed on our side. Trying again often works.</p>
        <button type="button" onClick={reset} className="btn btn-star mt-6">Try again</button>
      </div>
    </section>
  );
}
