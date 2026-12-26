import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, JetBrains_Mono, Oxanium } from 'next/font/google';
import { APP_CONFIG, getSiteUrl } from '@/lib/config';
import { LiveAnnouncerProvider } from '@/components/ui/LiveAnnouncer';
import './globals.css';

const oxanium = Oxanium({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-oxanium',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0A0F1F',
  colorScheme: 'dark',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${APP_CONFIG.name} — RetroAchievements Trophy Cabinet`,
    template: `%s · ${APP_CONFIG.name}`,
  },
  description: APP_CONFIG.description,
  applicationName: APP_CONFIG.name,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: APP_CONFIG.name,
    title: `${APP_CONFIG.name} — RetroAchievements Trophy Cabinet`,
    description: APP_CONFIG.description,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${APP_CONFIG.name} — RetroAchievements Trophy Cabinet`,
    description: APP_CONFIG.description,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: APP_CONFIG.shortName,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${oxanium.variable} ${instrumentSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-[#0A0F1F] text-[#F0F4FA] antialiased selection:bg-[#4C8DFF]/35 selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#4C8DFF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <LiveAnnouncerProvider>
          <div id="main-content" className="min-h-dvh flex flex-col">
            {children}
          </div>
        </LiveAnnouncerProvider>
      </body>
    </html>
  );
}
