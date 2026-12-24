// A made-up year for the home page dial. The page labels it as an example.
export function exampleYear(now = Date.now()) {
  const DAY = 86_400_000;
  const today = new Date(new Date(now).toISOString().slice(0, 10)).getTime();
  const start = today - (52 * 7 + new Date(today).getUTCDay()) * DAY;
  const days = [];
  for (let t = start, i = 0; t <= today; t += DAY, i++) {
    const weekday = new Date(t).getUTCDay();
    const wave = Math.sin(i / 23) + Math.sin(i / 9.3) * 0.6 + 0.7;
    const noise = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const weekend = weekday === 0 || weekday === 6 ? 0.35 : 1;
    days.push({ date: new Date(t).toISOString().slice(0, 10), count: Math.max(0, Math.round(wave * weekend * noise * 9)) });
  }
  return days;
}
