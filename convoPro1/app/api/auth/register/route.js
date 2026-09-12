import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase, { isMongoConfigured } from '@/lib/mongodb';
import User from '@/models/User';
import Progress from '@/models/Progress';
import { signToken } from '@/lib/auth';
import { validateEmail, validatePassword, validateUsername, validateCardIds } from '@/lib/validators';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // 1. Rate Limiting (10 registration attempts per minute per IP)
    const { limited, remaining } = rateLimit(request, { limit: 10, windowSecs: 60 });
    if (limited) {
      return NextResponse.json(
        { success: false, message: 'Too many registration attempts. Please try again in a few moments.' },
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
    const { email, username, password, guestProgress, website_hp } = body;

    // 2. Client-side Bot Protection Honeypot
    // If hidden 'website_hp' field is filled, an automated bot filled it
    if (website_hp) {
      console.warn('[Security] Bot registration attempt intercepted via honeypot.');
      // Return synthetic success to deceive the automated bot without creating an account
      return NextResponse.json(
        { success: true, message: 'Registration received.' },
        { status: 200 }
      );
    }

    // 3. Strict Input Validation & Sanitization
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return NextResponse.json({ success: false, message: emailCheck.message }, { status: 400 });
    }

    const usernameCheck = validateUsername(username);
    if (!usernameCheck.valid) {
      return NextResponse.json({ success: false, message: usernameCheck.message }, { status: 400 });
    }

    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      return NextResponse.json({ success: false, message: passwordCheck.message }, { status: 400 });
    }

    const cleanEmail = emailCheck.value;
    const cleanUsername = usernameCheck.value;
    const cleanGuestDone = validateCardIds(guestProgress?.doneCardIds);
    const cleanGuestSendAgain = validateCardIds(guestProgress?.sendAgainIds);

    // 4. Local / Offline mode when MongoDB URI is not configured
    const isConfigured = isMongoConfigured();
    if (!isConfigured) {
      const demoUser = {
        id: 'local_demo_' + Date.now(),
        email: cleanEmail,
        username: cleanUsername,
        isLocalFallback: true,
      };
      const token = signToken(demoUser);

      const response = NextResponse.json({
        success: true,
        message: 'Registered in local/offline mode.',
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

    // 5. Connect to MongoDB Atlas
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

    // Check duplicate user (case-insensitive)
    const existingUser = await User.findOne({ email: cleanEmail }).select('_id');
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      );
    }

    // 6. Secure Password Hashing (12 rounds)
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(passwordCheck.value, salt);

    // 7. Store document (enforces strict schema validation)
    const newUser = await User.create({
      email: cleanEmail,
      username: cleanUsername,
      password: hashedPassword,
    });

    // Initialize progress record for user
    const initialProgress = await Progress.create({
      userId: newUser._id,
      doneCardIds: cleanGuestDone,
      sendAgainIds: cleanGuestSendAgain,
      lastActiveCardId: null,
    });

    // 8. Trim API Response Projection (Only expose safe fields)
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
        doneCardIds: initialProgress.doneCardIds || [],
        sendAgainIds: initialProgress.sendAgainIds || [],
      },
    });

    // 9. HTTP-Only, Secure Cookie
    response.cookies.set('convopro_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('[Register Security] Error during registration:', error.message);
    return NextResponse.json(
      { success: false, message: 'Server error during registration.' },
      { status: 500 }
    );
  }
}
