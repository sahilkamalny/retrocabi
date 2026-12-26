import type { Metadata } from 'next';
import { APP_CONFIG, hasLiveRaKey, isDemoModeForced } from '@/lib/config';
import { FriendsClient } from '@/components/friends/FriendsClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Friends Watchlist',
  description: `Save friends and rivals to track recent masteries on ${APP_CONFIG.name}.`,
  robots: { index: false, follow: false },
};

export default function FriendsPage() {
  const signInEnabled = !(isDemoModeForced() || !hasLiveRaKey());
  return <FriendsClient signInEnabled={signInEnabled} />;
}
