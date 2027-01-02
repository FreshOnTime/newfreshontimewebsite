import { after, NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';
import prisma from '@/lib/prisma';
import { readRefreshSession } from '@/lib/sessionPolicy';

// Vercel Hobby has a daily sweep. Use signed-in traffic for shorter retries.
let nextSweep = 0;
export async function GET(req: NextRequest) {
  const session = readRefreshSession(req.cookies.get('refreshToken')?.value);
  const canRefresh = Boolean(session);
  // Public pages ask whether anyone is signed in. For them "no" is a normal answer, not an error.
  const optional = new URL(req.url).searchParams.get('optional') === '1';
  const unauthenticated = () => optional
    ? NextResponse.json({ user: null, canRefresh }, { headers: { 'Cache-Control': 'no-store' } })
    : NextResponse.json({ error: 'User not authenticated', canRefresh }, { status: 401 });

  try {
    const accessToken = req.cookies.get('accessToken')?.value;
    if (!accessToken || !session) {
      return unauthenticated();
    }

    let payload;
    try {
      payload = verifyToken(accessToken);
    } catch {
      return unauthenticated();
    }

    if (payload.type !== 'access') {
      return unauthenticated();
    }

    // This is the only database query for /api/auth/me. Previously withAuth
    // queried the user and this handler queried the same user again.
    const dbUser = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { addresses: true },
    });
    if (!dbUser || dbUser.isBanned) {
      return unauthenticated();
    }

    if (process.env.VERCEL_ENV === 'production' && Date.now() >= nextSweep) {
      nextSweep = Date.now() + 60_000;
      after(async () => {
        try {
          const { processEmailOutbox } = await import('@/lib/services/emailOutboxService');
          await processEmailOutbox();
        } catch {
          console.error('Email retry worker unavailable.');
        }
      });
    }
    const reg = dbUser.addresses.find((a) => a.isRegistration) || dbUser.addresses[0];

    // Shape mirrors the previous Mongo document (minus sensitive fields) so the
    // client AuthContext keeps working unchanged.
    const user = {
      _id: dbUser.id,
      sessionExpiresAt: session.expiresAt,
      userId: dbUser.id,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      email: dbUser.email,
      phoneNumber: dbUser.phoneNumber,
      role: dbUser.role,
      secondaryRoles: dbUser.secondaryRoles,
      supplierId: dbUser.supplierId,
      managedAuth: Boolean(dbUser.supabaseAuthId),
      isEmailVerified: dbUser.isEmailVerified,
      isPhoneVerified: dbUser.isPhoneVerified,
      giftCardBalance: Number(dbUser.giftCardBalance),
      registrationAddress: reg
        ? {
            recipientName: reg.recipientName,
            streetAddress: reg.streetAddress,
            streetAddress2: reg.streetAddress2 || undefined,
            town: reg.town,
            city: reg.city,
            state: reg.state,
            postalCode: reg.postalCode,
            countryCode: reg.countryCode,
            phoneNumber: reg.phoneNumber,
            type: reg.type,
          }
        : undefined,
      createdAt: dbUser.createdAt,
      updatedAt: dbUser.updatedAt,
    };

    return NextResponse.json(
      {
        message: 'User retrieved successfully',
        user,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Get current user error:', error);

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
