import { notFound } from 'next/navigation';
import VibeLoopWebFeedPage from '../../page';
import { isValidCountrySlug, isValidLanguageSlug } from '@/lib/global-localization';

export const dynamic = 'force-dynamic';

export default async function CountryLanguageEditionPage({
  params,
}: {
  params: Promise<{ country: string; lang: string }>;
}) {
  const { country, lang } = await params;
  if (!isValidCountrySlug(country) || !isValidLanguageSlug(lang)) {
    notFound();
  }
  return <VibeLoopWebFeedPage />;
}
