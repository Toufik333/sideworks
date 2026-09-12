import { NextResponse } from 'next/server';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import { getAuthUserFromRequest } from '@/lib/auth';
import Progress from '@/models/Progress';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.isLocalFallback || !isMongoConfigured()) {
      return NextResponse.json({
        success: true,
        progress: { doneCardIds: [], sendAgainIds: [] },
      });
    }

    await connectToDatabase();
    const progress = await Progress.findOne({ userId: authUser.id });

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
    console.error('Get progress error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch progress' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const authUser = getAuthUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized. Saving to local storage only.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { doneCardIds, sendAgainIds, lastActiveCardId, newlyDoneCardId } = body;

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

    const updateFields = {};
    if (Array.isArray(doneCardIds)) updateFields.doneCardIds = doneCardIds;
    if (Array.isArray(sendAgainIds)) updateFields.sendAgainIds = sendAgainIds;
    if (lastActiveCardId) updateFields.lastActiveCardId = lastActiveCardId;

    let progress = await Progress.findOne({ userId: authUser.id });

    if (!progress) {
      progress = new Progress({
        userId: authUser.id,
        ...updateFields,
      });
    } else {
      if (updateFields.doneCardIds) progress.doneCardIds = updateFields.doneCardIds;
      if (updateFields.sendAgainIds) progress.sendAgainIds = updateFields.sendAgainIds;
      if (updateFields.lastActiveCardId) progress.lastActiveCardId = updateFields.lastActiveCardId;

      if (newlyDoneCardId) {
        if (!progress.completedAtMap) progress.completedAtMap = new Map();
        progress.completedAtMap.set(newlyDoneCardId, new Date());
      }
    }

    await progress.save();

    return NextResponse.json({
      success: true,
      message: 'Progress auto-saved to cloud.',
      savedAt: new Date().toISOString(),
      doneCount: progress.doneCardIds.length,
    });
  } catch (error) {
    console.error('Save progress error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error saving progress' },
      { status: 500 }
    );
  }
}
