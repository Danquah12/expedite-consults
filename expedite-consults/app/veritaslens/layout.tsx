import type { Metadata } from 'next';
import { Newsreader, Source_Sans_3 } from 'next/font/google';
import './veritas-desk.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-vl-display',
});

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vl-sans',
});

export const metadata: Metadata = {
  title: 'VeritasLens — Source Verification & Media Coverage',
  description:
    'Independent source verification, media coverage comparison, broadcast claim review, and transparent citation lineage.',
};

export default function VeritasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${newsreader.variable} ${sourceSans.variable} min-h-screen antialiased`}>
      {children}
    </div>
  );
}
