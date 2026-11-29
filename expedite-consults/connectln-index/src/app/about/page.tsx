import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileCode2,
  Lock,
  Magnet,
  Radio,
  ShieldCheck,
} from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to ConnectLn OpenIndex
      </Link>

      <header className="mt-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
          About{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 bg-clip-text text-transparent">
            ConnectLn OpenIndex
          </span>
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-300">
          ConnectLn OpenIndex (index.connectln.app) is a fast, distraction-free
          public metadata index dedicated to open-source software, Creative
          Commons cinema, lossless public-domain audio, and educational
          archives.
        </p>
      </header>

      {/* Core Principles */}
      <section className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-5">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Database className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
            Public Metadata Indexing
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            ConnectLn OpenIndex does not host or stream media files. It indexes
            verified BitTorrent infohashes, file manifests, and public UDP
            announce trackers so peer-to-peer clients can discover open
            distributions efficiently.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2634] bg-[#11161F] p-5">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
            Open-Source &amp; Creative Commons
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            Every indexed entry carries explicit licensing metadata—such as GPL,
            CC BY 3.0/4.0, CC0, or Public Domain—covering Linux distributions,
            Blender Open Movies, NASA 4K archives, and Internet Archive films.
          </p>
        </div>
      </section>

      {/* Magnet URI Anatomy */}
      <section className="mt-10 rounded-2xl border border-[#1E2634] bg-[#11161F] p-6">
        <div className="flex items-center gap-2.5">
          <Magnet className="h-5 w-5 text-cyan-400" />
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
            Anatomy of a Magnet URI
          </h2>
        </div>
        <p className="mt-2 text-sm text-slate-300">
          Instead of downloading a <code className="text-cyan-300">.torrent</code>{" "}
          file from a central server, a magnet link uniquely identifies content
          by its cryptographic hash:
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-[#1E2634] bg-[#070B10] p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed">
          <span className="text-slate-400">magnet:?</span>
          <span className="text-cyan-300">xt=urn:btih:dd8255ec...</span>
          <span className="text-slate-500">&amp;</span>
          <span className="text-purple-300">dn=Big+Buck+Bunny+4K</span>
          <span className="text-slate-500">&amp;</span>
          <span className="text-emerald-300">
            tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337%2Fannounce
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-[#1E2634] bg-[#0C1119] p-4">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <FileCode2 className="h-4 w-4" />
              xt=urn:btih:...
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-400">
              Exact Topic containing the 40-character hexadecimal SHA-1 BitTorrent
              InfoHash used to locate peers via DHT and trackers.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2634] bg-[#0C1119] p-4">
            <div className="flex items-center gap-1.5 font-semibold text-purple-300">
              <Magnet className="h-4 w-4" />
              dn=...
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-400">
              Display Name shown inside your torrent client before metadata
              negotiation completes with swarm peers.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2634] bg-[#0C1119] p-4">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <Radio className="h-4 w-4" />
              tr=...
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-400">
              Tracker Announce URLs helping your client bootstrap peer lists
              quickly alongside decentralized DHT.
            </p>
          </div>
        </div>
      </section>

      {/* Safety Best Practices */}
      <section className="mt-10 rounded-2xl border border-[#1E2634] bg-[#11161F] p-6">
        <div className="flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-emerald-400" />
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
            Verification &amp; Safety Practices
          </h2>
        </div>
        <ul className="mt-4 space-y-3 text-sm text-slate-300">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong className="text-white">Verify Checksums:</strong> When
              downloading OS images like Ubuntu, Fedora, or Arch Linux, always
              verify the accompanying{" "}
              <code className="font-[family-name:var(--font-mono)] text-xs text-cyan-300">
                SHA256SUMS
              </code>{" "}
              and GPG signature files included in the torrent tree.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong className="text-white">Inspect File Trees First:</strong>{" "}
              Click any release title on ConnectLn OpenIndex to inspect exact
              filenames and sizes before copying the magnet link into your
              client.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong className="text-white">Zero Account Tracking:</strong>{" "}
              ConnectLn OpenIndex requires no login. Recent search history is
              stored locally in your workspace store and can be cleared anytime
              with one click.
            </span>
          </li>
        </ul>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/search"
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 via-sky-500 to-purple-500 px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all"
          >
            Explore Verified Releases
          </Link>
        </div>
      </section>
    </div>
  );
}
