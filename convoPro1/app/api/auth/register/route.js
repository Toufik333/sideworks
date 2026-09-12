import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import User from '@/models/User';
import Progress from '@/models/Progress';
import { signToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, username, password, guestProgress } = body;

    if (!email || !username || !password) {
      return NextResponse.json(
        { success: false, message: 'Please provide all required fields (username, email, password).' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    // Check if MongoDB is connected
    const isConfigured = isMongoConfigured();
    if (!isConfigured) {
      // Local/offline demo mode when MONGODB_URI is not set
      const demoUser = {
        id: 'local_demo_' + Date.now(),
        email: email.toLowerCase(),
        username,
        isLocalFallback: true,
      };
      const token = signToken(demoUser);

      const response = NextResponse.json({
        success: true,
        message: 'Registered in local/offline mode (MongoDB URI not set in .env yet).',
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

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      email: email.toLowerCase(),
      username,
      password: hashedPassword,
    });

    // Initialize or migrate guest progress
    const initialProgress = await Progress.create({
      userId: newUser._id,
      doneCardIds: guestProgress?.doneCardIds || [],
      sendAgainIds: guestProgress?.sendAgainIds || [],
      lastActiveCardId: guestProgress?.lastActiveCardId || null,
    });

    const userPayload = {
      id: newUser._id.toString(),
      email: newUser.email,
      username: newUser.username,
    };

    const token = signToken(userPayload);

    const response = NextResponse.json({
      success: true,
      message: 'Account registered successfully.',
      user: userPayload,
      progress: {
        doneCardIds: initialProgress.doneCardIds,
        sendAgainIds: initialProgress.sendAgainIds,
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
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Server error during registration.' },
      { status: 500 }
    );
  }
}
