import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import User from '@/models/User';
import Progress from '@/models/Progress';
import { signToken } from '@/lib/auth';
import { validateEmail, validateCardIds } from '@/lib/validators';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // 1. Sliding-window Rate Limiting to thwart brute-force password guessing
    const { limited, remaining } = rateLimit(request, { limit: 15, windowSecs: 60 });
    if (limited) {
      return NextResponse.json(
        { success: false, message: 'Too many login attempts. Please wait a minute before trying again.' },
        {
          status: 429,
          headers: {
            'Retry-After': '60',
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, password, guestProgress, website_hp } = body;

    // 2. Bot Trap Honeypot
    if (website_hp) {
      console.warn('[Security] Bot login attempt intercepted via honeypot.');
      return NextResponse.json(
        { success: false, message: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    // 3. Strict Input Validation
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Password is required.' },
        { status: 400 }
      );
    }

    const cleanEmail = emailCheck.value;
    const cleanGuestDone = validateCardIds(guestProgress?.doneCardIds);
    const cleanGuestSendAgain = validateCardIds(guestProgress?.sendAgainIds);

    // 4. Local / Offline mode when MongoDB URI is not set
    const isConfigured = isMongoConfigured();
    if (!isConfigured) {
      const demoUser = {
        id: 'local_demo_' + Date.now(),
        email: cleanEmail,
        username: cleanEmail.split('@')[0],
        isLocalFallback: true,
      };
      const token = signToken(demoUser);

      const response = NextResponse.json({
        success: true,
        message: 'Logged in in local/offline mode.',
        user: demoUser,
        progress: {
          doneCardIds: cleanGuestDone,
          sendAgainIds: cleanGuestSendAgain,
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

    // 5. Connect to Database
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

    // Query user and explicitly select password (since select: false is on schema)
    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user) {
      // Generic error message to prevent account enumeration
      return NextResponse.json(
        { success: false, message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Constant-time password comparison
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // 6. Retrieve or initialize progress and merge guest progress safely
    let progress = await Progress.findOne({ userId: user._id });
    if (!progress) {
      progress = await Progress.create({
        userId: user._id,
        doneCardIds: cleanGuestDone,
        sendAgainIds: cleanGuestSendAgain,
      });
    } else if (cleanGuestDone.length > 0) {
      const mergedDone = Array.from(new Set([...(progress.doneCardIds || []), ...cleanGuestDone]));
      progress.doneCardIds = mergedDone;
      await progress.save();
    }

    // 7. Trim Response Projections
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
        doneCardIds: progress.doneCardIds || [],
        sendAgainIds: progress.sendAgainIds || [],
        lastActiveCardId: progress.lastActiveCardId || null,
      },
    });

    // 8. HTTP-Only, Secure, SameSite Cookie
    response.cookies.set('convopro_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('[Login Security] Error during login:', error.message);
    return NextResponse.json(
      { success: false, message: 'Server error during login.' },
      { status: 500 }
    );
  }
}
