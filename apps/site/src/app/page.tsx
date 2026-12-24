/** A placeholder until the landing page from Figma (page "Website") is built. */
export default function Home() {
  return (
    <main className="aura flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="font-wordmark text-foreground text-4xl tracking-[-0.03em]">loopi</p>
      <h1 className="text-foreground text-6xl leading-[1.04] font-light tracking-[-0.04em] text-balance sm:text-7xl">
        Hop on. Loop in.
      </h1>
      <p className="text-muted-foreground max-w-sm text-lg font-medium text-balance">
        Live public transport for Sofia, Plovdiv, Varna and Burgas. Coming soon.
      </p>
    </main>
  );
}
