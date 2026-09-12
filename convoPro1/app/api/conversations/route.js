import { NextResponse } from 'next/server';
import { allConversations, getCategorySummary, metadata } from '@/lib/conversations';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');

  let list = allConversations;

  if (category && category !== 'all') {
    list = list.filter((c) => c.category_slug === category || c.category === category);
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter((c) => {
      const titleMatch = c.title?.toLowerCase().includes(q);
      const speakerMatch = c.speakers?.some((s) => s.toLowerCase().includes(q));
      const sectionMatch = c.sections?.some((sec) => sec.subheading?.toLowerCase().includes(q));
      return titleMatch || speakerMatch || sectionMatch;
    });
  }

  return NextResponse.json({
    success: true,
    metadata,
    categories: getCategorySummary(),
    total: list.length,
    conversations: list,
  });
}
