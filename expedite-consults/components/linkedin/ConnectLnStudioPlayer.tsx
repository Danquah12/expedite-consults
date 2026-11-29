"use client"

import React from "react"

export interface ConnectLnStudioPlayerProps {
  youtubeId?: string
  title?: string
  speaker?: string
  speakerRole?: string
  description?: string
  takeaways?: string[]
  autoPlay?: boolean
  className?: string
}

export function ConnectLnStudioPlayer({
  youtubeId,
  title,
  speaker,
  speakerRole,
  description,
  takeaways,
  autoPlay = false,
  className = "",
}: ConnectLnStudioPlayerProps) {
  const safeId = (youtubeId || "").replace(/[^a-zA-Z0-9_-]/g, "")
  const embedSrc = safeId
    ? `https://www.youtube-nocookie.com/embed/${safeId}?rel=0&modestbranding=1${autoPlay ? "&autoplay=1" : ""}`
    : ""

  return (
    <div className={`w-full overflow-hidden rounded-xl bg-black text-white ${className}`.trim()}>
      <div className="relative aspect-video w-full bg-black">
        {embedSrc ? (
          <iframe
            src={embedSrc}
            title={title || "ConnectLn Studio Player"}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-950 p-6 text-center">
            {title && <h3 className="text-base font-semibold text-white sm:text-lg">{title}</h3>}
            {description && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-300 sm:text-sm">
                {description}
              </p>
            )}
          </div>
        )}
      </div>

      {(title || speaker || speakerRole || (takeaways && takeaways.length > 0)) && (
        <div className="border-t border-zinc-800 bg-zinc-950/95 px-4 py-3 text-xs text-zinc-200">
          {title && <div className="font-semibold text-white">{title}</div>}
          {(speaker || speakerRole) && (
            <div className="mt-0.5 text-zinc-400">
              {speaker}
              {speaker && speakerRole ? " · " : ""}
              {speakerRole}
            </div>
          )}
          {takeaways && takeaways.length > 0 && (
            <ul className="mt-2 space-y-1 text-zinc-300">
              {takeaways.map((item, idx) => (
                <li key={idx} className="leading-snug">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default ConnectLnStudioPlayer
