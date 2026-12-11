import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export async function POST() {
  const dataSource = getDataSource();
  const dashboard = await dataSource.resetDemoState();
  return NextResponse.json({ dashboard });
}
