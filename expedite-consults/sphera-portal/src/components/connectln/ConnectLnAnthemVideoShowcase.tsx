"use client"

import React, { useState, useRef } from "react"
import { Play, Volume2, Download, Sparkles, Film, CheckCircle2 } from "lucide-react"
import { AutoPlayInViewVideo } from "./AutoPlayInViewVideo"

export interface ConnectLnAnthemFilm {
  id: string
  slug: string
  badge: string
  title: string
  subtitle: string
  durationLabel: string
  videoUrl: string
  posterUrl: string
  linesPreview: string[]
}

export const CONNECTLN_ANTHEM_FILMS: ConnectLnAnthemFilm[] = [
  {
    id: "anthem_full",
    slug: "connectln-anthem-full",
    badge: "OFFICIAL BRAND ANTHEM · ALL 25 LINES",
    title: "ConnectLn — The Future Is Yours",
    subtitle: "Dual Neural Voiceover · Cinematic Orchestral Score · All 25 Professions",
    durationLabel: "1:33 · Full",
    videoUrl: "/videos/connectln-anthem/connectln-anthem-full.mp4?v=2",
    posterUrl: "/videos/connectln-anthem/connectln-anthem-full-poster.jpg?v=2",
    linesPreview: [
      "For Those Who Have Been Forgotten",
      "From Invisible to Unforgettable",
      "ConnectLn — The Future Is Yours",
    ],
  },
  {
    id: "anthem_ch1",
    slug: "connectln-01-for-those-forgotten",
    badge: "CHAPTER 01 · DISCOVERY",
    title: "For Those Who Have Been Forgotten",
    subtitle: "You Deserve to Be Discovered · Not Just Connections, Real Opportunities",
    durationLabel: "0:30 · Pt 1",
    videoUrl: "/videos/connectln-anthem/connectln-01-for-those-forgotten.mp4?v=2",
    posterUrl: "/videos/connectln-anthem/connectln-01-for-those-forgotten-poster.jpg?v=2",
    linesPreview: [
      "For Those Who Have Been Forgotten",
      "Your Talent Should Never Go Unnoticed",
      "Let the World Discover Your Talent",
    ],
  },
  {
    id: "anthem_ch2",
    slug: "connectln-02-breaking-barriers",
    badge: "CHAPTER 02 · IMPACT",
    title: "Breaking Barriers, Building Careers",
    subtitle: "Where Talent Is Seen and Valued · From Invisible to Unforgettable",
    durationLabel: "0:32 · Pt 2",
    videoUrl: "/videos/connectln-anthem/connectln-02-breaking-barriers.mp4",
    posterUrl: "/videos/connectln-anthem/connectln-02-breaking-barriers-poster.jpg",
    linesPreview: [
      "Breaking Barriers, Building Careers",
      "Your Career. Your Voice. Your Platform.",
      "Don't Just Network — Make an Impact",
    ],
  },
  {
    id: "anthem_ch3",
    slug: "connectln-03-future-is-yours",
    badge: "CHAPTER 03 · THE PROMISE",
    title: "Connect With Purpose · The Future Is Yours",
    subtitle: "ConnectLn: Where Everyone Matters · Built for Every Professional",
    durationLabel: "0:35 · Pt 3",
    videoUrl: "/videos/connectln-anthem/connectln-03-future-is-yours.mp4",
    posterUrl: "/videos/connectln-anthem/connectln-03-future-is-yours-poster.jpg",
    linesPreview: [
      "Connect With Purpose · Possibilities · Your Future",
      "ConnectLn — Built for Every Professional",
      "ConnectLn — Connect. Collaborate. Succeed.",
    ],
  },
]

export function ConnectLnAnthemVideoShowcase() {
  const [activeFilmId, setActiveFilmId] = useState<string>(CONNECTLN_ANTHEM_FILMS[0].id)
  const [downloadedId, setDownloadedId] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const activeFilm =
    CONNECTLN_ANTHEM_FILMS.find((f) => f.id === activeFilmId) || CONNECTLN_ANTHEM_FILMS[0]

  const handleSelectFilm = (film: ConnectLnAnthemFilm) => {
    if (typeof window !== "undefined") {
      ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
      window.dispatchEvent(new Event("connectln:audio-unlocked"))
    }
    setActiveFilmId(film.id)
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.muted = false
        videoRef.current.volume = 1
        videoRef.current.load()
        videoRef.current.play().catch(() => {})
      }
    }, 60)
  }

  return (
    <div
      data-testid="connectln-anthem-video-showcase"
      style={{ overflowAnchor: "none", contain: "layout style" }}
      className="w-full rounded-2xl border border-zinc-800 bg-[#080C15] text-white shadow-xl overflow-hidden"
    >
      {/* Top Cinema Header — Locked single-row height */}
      <div className="flex flex-nowrap h-[44px] items-center justify-between gap-2 border-b border-white/10 bg-[#0C1220] px-4 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
            <Sparkles className="h-3 w-3" />
            <span>ConnectLn Official Films</span>
          </span>
          <span className="text-xs font-extrabold text-white truncate">
            {activeFilm.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-[10.5px] font-mono text-sky-300">
            <Volume2 className="h-3.5 w-3.5" />
            <span>HD Voice + Music</span>
          </span>
          <a
            href={activeFilm.videoUrl}
            download={`${activeFilm.slug}.mp4`}
            onClick={() => {
              setDownloadedId(activeFilm.id)
              setTimeout(() => setDownloadedId(null), 3000)
            }}
            data-testid="anthem-download-mp4-btn"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-white transition-colors"
          >
            {downloadedId === activeFilm.id ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                <span>Saved MP4</span>
              </>
            ) : (
              <>
                <Download className="h-3 w-3" />
                <span>Download MP4</span>
              </>
            )}
          </a>
        </div>
      </div>

      {/* Native HD MP4 Player with Automatic In-View Playback, More Videos & Audio/Subtitles */}
      <div className="relative w-full bg-black">
        <AutoPlayInViewVideo
          key={activeFilm.videoUrl}
          videoRefExternal={videoRef}
          slotId={`anthem-film-${activeFilm.id}`}
          testId="anthem-hd-video-player"
          src={activeFilm.videoUrl}
          poster={activeFilm.posterUrl}
          showStudioControls={true}
          title={activeFilm.title}
          speaker="ConnectLn Official Films"
          speakerRole={activeFilm.badge}
          description={activeFilm.subtitle}
          takeaways={activeFilm.linesPreview}
          serialPlate={activeFilm.badge}
          className="w-full aspect-video object-contain bg-black block"
        />
      </div>

      {/* Film Caption & Chapter Switcher Grid (All 4 Narrated HD Films) */}
      <div className="p-3 sm:p-4 bg-[#0A101D] border-t border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-black text-white">{activeFilm.title}</p>
            <p className="text-[11px] text-slate-400">{activeFilm.subtitle}</p>
          </div>
          <span className="rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-mono text-amber-300">
            {activeFilm.badge}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CONNECTLN_ANTHEM_FILMS.map((film) => {
            const isSelected = film.id === activeFilm.id
            return (
              <button
                key={film.id}
                type="button"
                data-testid={`anthem-film-card-${film.id}`}
                onClick={() => handleSelectFilm(film)}
                className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                  isSelected
                    ? "border-sky-400 bg-[#10203A] shadow-[0_0_18px_rgba(56,189,248,0.2)]"
                    : "border-white/10 bg-[#0D1526] hover:border-sky-400/50"
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={film.posterUrl}
                    alt={film.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <span className="h-7 w-7 rounded-full bg-black/75 border border-white/40 flex items-center justify-center text-white">
                      <Play className="h-3.5 w-3.5 fill-white ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300">
                    {film.durationLabel}
                  </span>
                </div>
                <div className="p-2">
                  <div className="text-[11px] font-extrabold text-white line-clamp-1">
                    {film.title}
                  </div>
                  <div className="text-[9.5px] font-mono text-sky-300/90 mt-0.5 flex items-center gap-1">
                    <Film className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{isSelected ? "Now Playing" : "Play with Sound"}</span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
