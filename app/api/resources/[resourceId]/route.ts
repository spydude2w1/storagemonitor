import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  const { resourceId } = await context.params;
  const resource = await getDataSource().getResourceDetail(resourceId);
  if (!resource) {
    return NextResponse.json(
      { error: `Resource "${resourceId}" not found` },
      { status: 404 }
    );
  }
  return NextResponse.json({ resource });
}
