import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/lib/services/authService';
import { loginSchema, validateInput } from '@/lib/utils/validation';
import { setAuthCookies } from '@/lib/utils/cookies';
import prisma from '@/lib/prisma';
import { managedPasswordLogin, managedSessionResponse, managedError, supabaseAuthEnabled } from '@/lib/supabaseAuth';
import { ACCESS_SECONDS, newSessionDeadline } from '@/lib/sessionPolicy';

/** The only sign-in errors a visitor should read. */
const signInRefusals = new Set([
  'Invalid credentials',
  'Account is banned',
  'Sign in using your verified email',
  'Account does not have password authentication enabled',
]);

export async function handleLogin(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const validation = validateInput(loginSchema, body);
    if (!validation.isValid) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validation.errors
        },
        { status: 400 }
      );
    }

    const sessionExpiresAt = newSessionDeadline(validation.data!.rememberMe);
    if (supabaseAuthEnabled()) {
      const { identifier, password } = validation.data!;
      const email = identifier.toLowerCase();
      const account = await prisma.user.findFirst({ where: { OR: [{ email: { equals: email, mode: 'insensitive' } }, { phoneNumber: identifier }] } });
      if (!account || account.supabaseAuthId) {
        try {
          if (!identifier.includes('@') || account?.isBanned) return NextResponse.json({ error: 'Invalid credentials. Use your email address.' }, { status: 401 });
          return await managedSessionResponse(await managedPasswordLogin(email, password), true, sessionExpiresAt);
        } catch (error) { return managedError(error); }
      }
    }
    // Login user
    const result = await authService.login(validation.data!);

    // Create response
    const response = NextResponse.json(
      {
        message: 'Login successful',
        user: result.user
      },
      { status: 200 }
    );

    // Set auth cookies
    setAuthCookies(response, result.accessToken, result.refreshToken, ACCESS_SECONDS, sessionExpiresAt);

    return response;
  } catch (error) {
    if (error instanceof Error && signInRefusals.has(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

    // Anything else is our fault, not a wrong password. Never return its text to the visitor.
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Sign in is temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }
}
