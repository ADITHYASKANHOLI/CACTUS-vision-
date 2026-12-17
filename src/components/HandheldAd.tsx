export function HandheldAd() {
  return (
    <section id="handheld" aria-label="CACTUS VISION handheld concept" className="border-y border-white/10">
      <iframe
        title="Explore the CACTUS VISION handheld in 3D"
        src="/handheld/index.html"
        loading="lazy"
        className="block h-[clamp(660px,calc(100vw+320px),800px)] w-full border-0 min-[741px]:h-[clamp(540px,54vw,820px)]"
      />
    </section>
  );
}
