"use client";

const COLUMNS = [
  {
    title: "Jelajahi",
    links: [
      { label: "Konser", href: "#konser" },
      { label: "Kategori Tiket", href: "#tiket" },
      { label: "Detail Venue", href: "#venue" },
      { label: "Festivo Radio", href: "#radio" },
    ],
  },
  {
    title: "Aplikasi",
    links: [
      { label: "Festivo Mobile", href: "#top" },
      { label: "Panduan Tiket", href: "#tiket" },
      { label: "Panel Admin", href: "http://localhost:3000/login" },
      { label: "Panel Organizer", href: "http://localhost:3000/login" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-void pb-28 pt-20 sm:pb-32">
      <div className="pointer-events-none absolute -bottom-32 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-violet/20 blur-[160px]" />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid gap-12 border-b border-line pb-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="flex items-center">
              <img
                src="/festivo-logo.png"
                alt="Festivo"
                className="h-16 w-auto object-contain"
              />
            </div>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-mist-soft">
              Rumah bagi konser dan festival musik Indonesia. Festivo
              menghubungkan penonton dengan panggung, line-up, dan tiket —
              semuanya dalam satu tempat.
            </p>
            <p className="label-mono mt-5 text-mist-muted">
              Tiket konser &amp; festival musik · Indonesia
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="label-mono text-lime">{column.title}</p>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-mist-soft transition-colors hover:text-lime"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="select-none overflow-hidden border-b border-line py-6">
          <p className="whitespace-nowrap text-center font-display text-[clamp(2.8rem,16vw,14rem)] font-black uppercase leading-[0.85] tracking-[-0.04em]">
            <span className="bg-gradient-to-r from-lime via-cyan to-magenta bg-clip-text text-transparent">
              Festivo
            </span>
            <span className="text-mist">.</span>
          </p>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-mist-muted sm:flex-row sm:items-center">
          <p>© 2026 Festivo. Seluruh hak cipta dilindungi.</p>
          <div className="flex items-center gap-5">
            <a href="#top" className="transition-colors hover:text-lime">Instagram</a>
            <a href="#top" className="transition-colors hover:text-lime">TikTok</a>
            <a href="#top" className="transition-colors hover:text-lime">X</a>
            <a href="#top" className="transition-colors hover:text-lime">Spotify</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
