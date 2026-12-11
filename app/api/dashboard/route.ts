import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dataSource = getDataSource();
  const dashboard = await dataSource.getDashboard();
  return NextResponse.json(dashboard);
}
