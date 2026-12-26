import { SignInClient } from '@/components/auth/SignInClient';

export const metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  return <SignInClient nextParam={sp.next} />;
}
