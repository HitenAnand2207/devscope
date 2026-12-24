import { composeInsight, generateInsight } from '../utils/aiInsight';

function Body({ text, note }) {
  return (
    <div>
      <p className="max-w-[60ch] font-display text-xl font-medium leading-relaxed sm:text-2xl sm:leading-relaxed">{text}</p>
      {note && <p className="mt-3 text-sm text-muted">{note}</p>}
    </div>
  );
}

export function InsightFallback({ data }) {
  return <Body text={composeInsight(data)} />;
}

export default async function Insight({ data }) {
  const { text, source } = await generateInsight(data);
  return <Body text={text} note={source === 'ai' ? 'Written by AI from the numbers in this report.' : null} />;
}
