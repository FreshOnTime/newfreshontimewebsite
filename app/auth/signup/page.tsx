import { redirect } from 'next/navigation';
import { SignupForm } from '@/components/auth/SignupForm';
import { accountLink, safeAccountRedirect } from '@/lib/authNavigation';

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ redirect?: string; callbackUrl?: string }> }) {
  const query = await searchParams;
  const requested = query.redirect || query.callbackUrl;
  // Someone claiming a page already has it: they need an account, not the business registration form.
  if (safeAccountRedirect(requested)?.startsWith('/claim/')) redirect(accountLink('/auth/signup/customer', requested));
  return <SignupForm requestedDestination={requested} />;
}
