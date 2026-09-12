import { NextResponse } from 'next/server';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import { getAuthUserFromRequest } from '@/lib/auth';
import Progress from '@/models/Progress';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser || !authUser.id) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    const cleanUser = {
      id: authUser.id,
      email: authUser.email,
      username: authUser.username,
    };

    if (authUser.isLocalFallback || !isMongoConfigured()) {
      return NextResponse.json({
        success: true,
        user: cleanUser,
        progress: null,
      });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json({
        success: true,
        user: cleanUser,
        progress: null,
        dbOffline: true,
      });
    }

    const progress = await Progress.findOne({ userId: authUser.id }).select('doneCardIds sendAgainIds lastActiveCardId');

    return NextResponse.json({
      success: true,
      user: cleanUser,
      progress: progress
        ? {
            doneCardIds: progress.doneCardIds || [],
            sendAgainIds: progress.sendAgainIds || [],
            lastActiveCardId: progress.lastActiveCardId || null,
          }
        : { doneCardIds: [], sendAgainIds: [] },
    });
  } catch (error) {
    console.error('[Auth /me] Error:', error.message);
    return NextResponse.json(
      { success: false, message: 'Failed to verify session' },
      { status: 500 }
    );
  }
}
