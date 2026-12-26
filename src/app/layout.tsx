import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { APP_CONFIG, getSiteUrl } from '@/lib/config';
import { LiveAnnouncerProvider } from '@/components/ui/LiveAnnouncer';
import { ServiceWorkerRegister } from '@/components/ui/ServiceWorkerRegister';
import './globals.css';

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
  themeColor: '#111214',
  colorScheme: 'dark',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${APP_CONFIG.name}`,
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
    title: APP_CONFIG.name,
    description: 'RetroAchievements trophy display.',
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: APP_CONFIG.name,
    description: 'RetroAchievements trophy display.',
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
      className={`${instrumentSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="bg-[#111214] font-sans text-[#F2F3F5] antialiased selection:bg-[#9FB6DA]/30 selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#F2F3F5] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#111214]"
        >
          Skip to content
        </a>
        <LiveAnnouncerProvider>
          <ServiceWorkerRegister />
          <div id="main-content" className="flex min-h-dvh flex-col">
            {children}
          </div>
        </LiveAnnouncerProvider>
      </body>
    </html>
  );
}
