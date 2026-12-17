import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Festivo — Tiket Konser & Festival Musik",
  description:
    "Festivo adalah rumah bagi konser dan festival musik Indonesia. Lihat jadwal, line-up, kategori tiket, dan suasana panggung sebelum kamu berangkat.",
  openGraph: {
    title: "Festivo — Tiket Konser & Festival Musik",
    description: "Satu panggung untuk semua konser dan festival musik Indonesia.",
    type: "website",
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem('festivo-theme');if(t!=='light'&&t!=='dark')t='dark';document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&family=Unbounded:wght@500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
