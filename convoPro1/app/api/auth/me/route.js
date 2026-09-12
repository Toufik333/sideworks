import { NextResponse } from 'next/server';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import { getAuthUserFromRequest } from '@/lib/auth';
import Progress from '@/models/Progress';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    if (authUser.isLocalFallback || !isMongoConfigured()) {
      return NextResponse.json({
        success: true,
        user: authUser,
        progress: null, // Will use client local storage
      });
    }

    await connectToDatabase();

    const progress = await Progress.findOne({ userId: authUser.id });

    return NextResponse.json({
      success: true,
      user: authUser,
      progress: progress
        ? {
            doneCardIds: progress.doneCardIds || [],
            sendAgainIds: progress.sendAgainIds || [],
            lastActiveCardId: progress.lastActiveCardId || null,
          }
        : { doneCardIds: [], sendAgainIds: [] },
    });
  } catch (error) {
    console.error('Me endpoint error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to verify session' },
      { status: 500 }
    );
  }
}
