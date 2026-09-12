import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import User from '@/models/User';
import Progress from '@/models/Progress';
import { signToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password, guestProgress } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Please provide both email and password.' },
        { status: 400 }
      );
    }

    const isConfigured = isMongoConfigured();
    if (!isConfigured) {
      // Demo / offline login mode
      const demoUser = {
        id: 'local_demo_' + Date.now(),
        email: email.toLowerCase(),
        username: email.split('@')[0],
        isLocalFallback: true,
      };
      const token = signToken(demoUser);

      const response = NextResponse.json({
        success: true,
        message: 'Logged in in local/offline mode (MongoDB URI not set in .env yet).',
        user: demoUser,
        progress: {
          doneCardIds: guestProgress?.doneCardIds || [],
          sendAgainIds: guestProgress?.sendAgainIds || [],
        },
      });

      response.cookies.set('convopro_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60,
        path: '/',
      });

      return response;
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

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'No account found with this email address.' },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'Invalid password. Please try again.' },
        { status: 401 }
      );
    }

    // Get or create progress
    let progress = await Progress.findOne({ userId: user._id });
    if (!progress) {
      progress = await Progress.create({
        userId: user._id,
        doneCardIds: guestProgress?.doneCardIds || [],
        sendAgainIds: guestProgress?.sendAgainIds || [],
      });
    } else if (guestProgress?.doneCardIds?.length) {
      // Merge guest progress with user progress
      const mergedDone = Array.from(new Set([...progress.doneCardIds, ...guestProgress.doneCardIds]));
      progress.doneCardIds = mergedDone;
      await progress.save();
    }

    const userPayload = {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
    };

    const token = signToken(userPayload);

    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully.',
      user: userPayload,
      progress: {
        doneCardIds: progress.doneCardIds,
        sendAgainIds: progress.sendAgainIds,
      },
    });

    response.cookies.set('convopro_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Server error during login.' },
      { status: 500 }
    );
  }
}
