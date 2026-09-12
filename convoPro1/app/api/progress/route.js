import { NextResponse } from 'next/server';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import { getAuthUserFromRequest } from '@/lib/auth';
import Progress from '@/models/Progress';
import { validateCardIds, sanitizeString } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser || !authUser.id) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.isLocalFallback || !isMongoConfigured()) {
      return NextResponse.json({
        success: true,
        progress: { doneCardIds: [], sendAgainIds: [] },
      });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { success: false, dbDisconnected: true, message: 'Database disconnected' },
        { status: 503 }
      );
    }

    // Strict Owner-Only Access: query strictly by authUser.id
    const progress = await Progress.findOne({ userId: authUser.id })
      .select('doneCardIds sendAgainIds lastActiveCardId')
      .lean();

    return NextResponse.json({
      success: true,
      progress: progress
        ? {
            doneCardIds: progress.doneCardIds || [],
            sendAgainIds: progress.sendAgainIds || [],
            lastActiveCardId: progress.lastActiveCardId || null,
          }
        : { doneCardIds: [], sendAgainIds: [] },
    });
  } catch (error) {
    console.error('[Progress Security] Get progress error:', error.message);
    return NextResponse.json({ success: false, message: 'Failed to fetch progress' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser || !authUser.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized. Saving to local storage only.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { doneCardIds, sendAgainIds, lastActiveCardId, newlyDoneCardId } = body;

    // Strict Input Validation & Sanitization: block injection of arbitrary types/scripts
    const cleanDoneCardIds = Array.isArray(doneCardIds) ? validateCardIds(doneCardIds) : null;
    const cleanSendAgainIds = Array.isArray(sendAgainIds) ? validateCardIds(sendAgainIds) : null;
    const cleanLastActive = lastActiveCardId ? sanitizeString(lastActiveCardId, 100) : null;
    const cleanNewlyDone = newlyDoneCardId ? sanitizeString(newlyDoneCardId, 100) : null;

    if (authUser.isLocalFallback || !isMongoConfigured()) {
      return NextResponse.json({
        success: true,
        message: 'Saved to local session.',
        savedAt: new Date().toISOString(),
      });
    }

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        {
          success: false,
          dbDisconnected: true,
          message: 'Database is not linked or responding. Please add your IP to Mongo.',
        },
        { status: 503 }
      );
    }

    // Strict Owner-Only Access: query only by authenticated user's ID
    let progress = await Progress.findOne({ userId: authUser.id });

    if (!progress) {
      progress = new Progress({
        userId: authUser.id,
        doneCardIds: cleanDoneCardIds || [],
        sendAgainIds: cleanSendAgainIds || [],
        lastActiveCardId: cleanLastActive,
      });
    } else {
      if (cleanDoneCardIds !== null) progress.doneCardIds = cleanDoneCardIds;
      if (cleanSendAgainIds !== null) progress.sendAgainIds = cleanSendAgainIds;
      if (cleanLastActive !== null) progress.lastActiveCardId = cleanLastActive;

      if (cleanNewlyDone) {
        if (!progress.completedAtMap) progress.completedAtMap = new Map();
        progress.completedAtMap.set(cleanNewlyDone, new Date());
      }
    }

    await progress.save();

    return NextResponse.json({
      success: true,
      message: 'Progress auto-saved to cloud.',
      savedAt: new Date().toISOString(),
      doneCount: progress.doneCardIds ? progress.doneCardIds.length : 0,
    });
  } catch (error) {
    console.error('[Progress Security] Save progress error:', error.message);
    return NextResponse.json(
      { success: false, message: 'Server error saving progress' },
      { status: 500 }
    );
  }
}
