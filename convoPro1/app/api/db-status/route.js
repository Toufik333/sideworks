import { NextResponse } from 'next/server';
import { getDatabaseStatus } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const retry = searchParams.get('retry') === 'true';

  try {
    const status = await getDatabaseStatus(retry);
    return NextResponse.json({
      success: true,
      ...status,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        connected: false,
        status: 'failed',
        isIpError: true,
        message: 'Database is not linked or responding. Please add your IP to Mongo.',
        lastError: err.message,
      },
      { status: 500 }
    );
  }
}
