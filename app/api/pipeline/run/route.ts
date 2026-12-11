import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';

export async function POST(request: Request) {
  let trigger: 'manual_sync' | 'scheduled_poll' = 'manual_sync';
  try {
    const body = (await request.json()) as { trigger?: string };
    if (body?.trigger === 'scheduled_poll') {
      trigger = 'scheduled_poll';
    }
  } catch {
    // Empty request body defaults to manual_sync
  }

  const dataSource = getDataSource();
  const result = await dataSource.runSyncCycle(trigger);
  return NextResponse.json(result);
}
