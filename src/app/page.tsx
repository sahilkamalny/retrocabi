import { hasLiveRaKey, isDemoModeForced } from '@/lib/config';
import { LandingClient } from '@/components/landing/LandingClient';

export default function HomePage() {
  const isDemoEnv = isDemoModeForced() || !hasLiveRaKey();
  const signInEnabled = !isDemoEnv;
  return <LandingClient isDemoEnv={isDemoEnv} signInEnabled={signInEnabled} />;
}
