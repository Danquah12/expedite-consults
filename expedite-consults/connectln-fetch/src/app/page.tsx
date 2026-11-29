import { readDatabase } from '@/lib/storage';
import { ConnectLnFetchApp } from '@/components/ConnectLnFetchApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const db = await readDatabase();

  return (
    <ConnectLnFetchApp
      initialDownloads={db.downloads}
      initialCloudFetch={db.cloudFetch}
      initialSettings={db.settings}
    />
  );
}
