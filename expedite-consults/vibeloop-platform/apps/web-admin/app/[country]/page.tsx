import { notFound } from 'next/navigation';
import VibeLoopWebFeedPage from '../page';
import { isValidCountrySlug } from '@/lib/global-localization';

export const dynamic = 'force-dynamic';

export default async function CountryEditionPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  if (!isValidCountrySlug(country)) {
    notFound();
  }
  return <VibeLoopWebFeedPage />;
}
