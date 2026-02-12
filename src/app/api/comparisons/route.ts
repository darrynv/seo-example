import { NextRequest, NextResponse } from 'next/server';
import { getRecentComparisons } from '@/lib/db/queries';
import { parseBoundedIntParam } from '@/lib/utils/request-parsing';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseBoundedIntParam(searchParams.get('limit'), 10, 1, 50);

  try {
    const comparisons = getRecentComparisons(limit);
    return NextResponse.json({ comparisons });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch comparisons' },
      { status: 500 }
    );
  }

}
