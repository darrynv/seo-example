import { NextRequest, NextResponse } from 'next/server';
import { getRecentAudits, getAuditCount } from '@/lib/db/queries';
import { parseBoundedIntParam } from '@/lib/utils/request-parsing';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const limit = parseBoundedIntParam(searchParams.get('limit'), 20, 1, 100);
  const offset = parseBoundedIntParam(searchParams.get('offset'), 0, 0, Number.MAX_SAFE_INTEGER);

  try {
    const audits = getRecentAudits(limit, offset);
    const total = getAuditCount();

    return NextResponse.json({
      audits,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + audits.length < total,
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch audits' },
      { status: 500 }
    );
  }
}
