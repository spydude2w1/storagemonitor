import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const file = await getDataSource().getFileDetail(fileId);
  if (!file) {
    return NextResponse.json(
      { error: `Export file "${fileId}" not found` },
      { status: 404 }
    );
  }
  return NextResponse.json({ file });
}
