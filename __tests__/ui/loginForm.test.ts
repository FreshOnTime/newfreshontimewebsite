import { readFileSync } from 'node:fs';

it('offers password sign-in and an account recovery path without a Google sign-in button', () => {
  const source = readFileSync('components/auth/LoginForm.tsx', 'utf8');
  expect(source).not.toContain('Continue with Google');
  expect(source).not.toContain('loginWithGoogle');
  expect(source).toContain('href="/auth/forgot"');
  expect(source).toContain('autoComplete="current-password"');
  expect(source).toContain('Set a password using your account email.');
});

it('offers an opt-in seven-day session and passes the preference to login', () => {
  const source = readFileSync('components/auth/LoginForm.tsx', 'utf8');
  expect(source).toContain('Remember me for 7 days');
  expect(source).toContain('setRememberMe');
  expect(source).toContain('login(identifier.trim(), password, rememberMe)');
  expect(source).toContain('useState(false)');
});
