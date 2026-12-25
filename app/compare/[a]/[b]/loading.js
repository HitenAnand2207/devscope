export default function Loading() {
  return (
    <section className="bg-sky pb-16 pt-8 text-sky-text" role="status">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_460px] lg:gap-16">
        <p className="font-display text-3xl font-medium">Reading the last year from GitHub</p>
        <svg viewBox="0 0 440 440" className="dial-wait mx-auto w-full max-w-[460px]" aria-hidden="true">
          <circle cx="220" cy="220" r="142" fill="none" stroke="#1c212d" strokeWidth="92" />
        </svg>
      </div>
    </section>
  );
}
