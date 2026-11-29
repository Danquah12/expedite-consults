export function HeroAthleteArtwork() {
  return (
    <div className="relative mx-auto w-full max-w-[500px] select-none">
      {/* Studio Crimson Backlight */}
      <div
        className="pointer-events-none absolute -inset-6 rounded-full opacity-80 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 55% 45%, rgba(220,38,38,0.38), rgba(239,68,68,0.08) 55%, transparent 75%)",
        }}
      />

      <div className="relative z-10 overflow-hidden rounded-[28px] border border-white/15 bg-[#07070A] shadow-[0_24px_55px_rgba(0,0,0,0.85)]">
        <div className="relative aspect-[4/5] w-full overflow-hidden">
          <img
            src="/fitness/hero-coach.jpg"
            alt="Coach Marcus Vance performing EZ barbell curls in strength studio"
            className="h-full w-full object-cover object-top"
            loading="eager"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#07070A] via-[#07070A]/45 to-transparent" />
          <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#07070A]/75 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
            <span className="text-[11px] font-semibold tracking-[0.14em] text-zinc-100">
              MARCUS VANCE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutGymArtwork() {
  return (
    <div className="relative mx-auto w-full max-w-[500px] select-none pb-6 pr-6">
      <div className="overflow-hidden rounded-2xl bg-[#0D0D12] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.35)] ring-1 ring-black/10">
        <img
          src="/fitness/gym-equipment.jpg"
          alt="Luxury performance gym floor with calibrated Olympic barbell plates and iron kettlebells"
          className="block aspect-[4/3] w-full object-cover object-center"
          loading="lazy"
        />
      </div>

      {/* Overlapping Bottom-Right Crimson Square Badge */}
      <div className="absolute bottom-0 right-0 flex h-32 w-32 flex-col items-center justify-center rounded-2xl bg-[#DC2626] p-4 text-center text-white shadow-[0_18px_40px_-8px_rgba(220,38,38,0.65)] ring-4 ring-white">
        <span className="font-display text-4xl font-bold leading-none tracking-tight">
          6+
        </span>
        <span className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-red-100">
          Years Training
        </span>
      </div>
    </div>
  );
}
