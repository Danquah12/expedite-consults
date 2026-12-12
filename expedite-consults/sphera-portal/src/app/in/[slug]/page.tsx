import type { Metadata } from "next"
import Link from "next/link"
import { resolvePublicProfileBySlug } from "@/lib/connectln-public-profile-resolver"
import { buildFullProfileUrl } from "@/lib/connectln-contact-info"
import { PublicProfileClient } from "@/components/connectln/PublicProfileClient"

export const dynamic = "force-dynamic"

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const profile = await resolvePublicProfileBySlug(slug)

  if (!profile) {
    return {
      title: "Member Profile Not Found | ConnectLn",
      description: "Explore verified professionals and claim your custom ConnectLn profile URL.",
    }
  }

  const canonical = buildFullProfileUrl(profile.slug)
  return {
    title: `${profile.name} — ${profile.headline} | ConnectLn`,
    description: `${profile.name} · ${profile.headline}${profile.location ? ` · ${profile.location}` : ""}. View verified profile and contact info on ConnectLn.`,
    alternates: { canonical },
    openGraph: {
      type: "profile",
      url: canonical,
      title: `${profile.name} | ConnectLn`,
      description: profile.headline,
      siteName: "ConnectLn",
      images: [
        {
          url: `https://conectln.com/api/connectin/share-card?t=${encodeURIComponent(
            `${profile.name} — ${profile.headline}`
          )}`,
          width: 1200,
          height: 630,
          alt: `${profile.name} on ConnectLn`,
        },
      ],
    },
  }
}

export default async function ConnectLnPublicProfilePage({ params }: PageProps) {
  const { slug } = await params
  const profile = await resolvePublicProfileBySlug(slug)

  if (!profile) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] dark:bg-zinc-950 flex flex-col items-center justify-center px-4 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-[#1C1917] border border-[#7C4225]/50 flex items-center justify-center overflow-hidden shadow-md">
          <img
            src="/brand/connectln-icon-256.png"
            alt="ConnectLn"
            className="h-8 w-8 object-contain"
          />
        </div>
        <h1 className="text-2xl font-black text-zinc-950 dark:text-white">
          ConnectLn Profile Not Found
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
          We couldn&apos;t find a public ConnectLn profile at{" "}
          <span className="font-mono text-[#0A66C2]">conectln.com/in/{slug}</span>.
          Sign in or claim this handle when you create your ConnectLn profile.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/connectin"
            className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-5 py-2 text-sm font-bold text-white shadow-xs"
          >
            Go to ConnectLn
          </Link>
          <Link
            href="/connectin-login"
            className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-5 py-2 text-sm font-bold text-zinc-800 dark:text-zinc-200"
          >
            Claim Profile URL
          </Link>
        </div>
      </div>
    )
  }

  return <PublicProfileClient profile={profile} />
}
