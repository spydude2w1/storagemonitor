import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dashboard = await getDataSource().getDashboard();
  return NextResponse.json({ files: dashboard.files });
}
