import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/lib/services/authService';
import { signupSchema, validateInput } from '@/lib/utils/validation';
import { setAuthCookies } from '@/lib/utils/cookies';
import { managedSignupSchema, startManagedSignup, managedError, supabaseAuthEnabled } from '@/lib/supabaseAuth';

type SignupResult = Awaited<ReturnType<typeof authService.signup>>;
type RegistrationOptions = {
  validateBusinessName?: (value: unknown) => { success: true; name?: string } | { success: false };
  afterLegacySignup?: (result: SignupResult) => Promise<void>;
  explicitClientErrors?: boolean;
};

/** Shared registration pipeline; the options preserve each public alias's legacy contract. */
export function createRegistrationHandler(options: RegistrationOptions = {}) {
 return async function handleSignup(request: NextRequest) {
  try {
    const body = await request.json();

    if (supabaseAuthEnabled()) {
      const managed = managedSignupSchema.safeParse(body);
      if (!managed.success) return NextResponse.json({ error: managed.error.issues[0]?.message || 'Invalid registration' }, { status: 400 });
      try {
        await startManagedSignup(managed.data);
        return NextResponse.json({ verificationRequired: true, message: 'Check your email to verify your account.' }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
      } catch (error) { return managedError(error); }
    }
    // Validate input
    const validation = validateInput(signupSchema, body);
    if (!validation.isValid) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validation.errors
        },
        { status: 400 }
      );
    }

    // Create user
    const business = options.validateBusinessName?.(body.businessName);
    if (business && !business.success) return NextResponse.json({ error: 'Enter a valid business name' }, { status: 400 });
    const result = await authService.signup({...validation.data!, ...(business?.success && business.name ? { businessName: business.name } : {})});

    // Create response
    const response = NextResponse.json(
      {
        message: 'User registered successfully',
        user: result.user
      },
      { status: 201 }
    );

    // Set auth cookies
    setAuthCookies(response, result.accessToken, result.refreshToken);

    if (options.afterLegacySignup) await options.afterLegacySignup(result);
    return response;
  } catch (error) {
    console.error('Signup error:', error);
    if (options.explicitClientErrors) {
      if (error instanceof SyntaxError) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'An account with these details already exists' }, { status: 409 });
    }
    
    if (error instanceof Error) {
      if (error.message.includes('already exists')) {
        return NextResponse.json(
          { error: error.message },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
 };
}
