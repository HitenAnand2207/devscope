import { notFound } from 'next/navigation';
import Report from '../../components/Report';
import { loadSnapshot } from '../../utils/snapshots';

export const metadata = { title: 'Snapshot', robots: { index: false } };

export default async function SnapshotPage({ params }) {
  const { id } = await params;
  const entry = await loadSnapshot(id);
  // Entries from before the redesign lack the activity data this page draws.
  if (!entry?.payload?.activity) notFound();
  return <Report data={entry.payload} snapshotDate={entry.createdAt} />;
}
