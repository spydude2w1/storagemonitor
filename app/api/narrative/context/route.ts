import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';
import type { AudienceRole } from '@/types/pipeline';

const VALID_AUDIENCES = new Set<AudienceRole>([
  'Infrastructure Leadership',
  'Service Owners',
  'Capacity Review Board',
]);

export async function PATCH(request: Request) {
  let body: {
    audience?: AudienceRole;
    systemContext?: string;
    periodLabel?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const audience: AudienceRole =
    body.audience && VALID_AUDIENCES.has(body.audience)
      ? body.audience
      : 'Infrastructure Leadership';

  const dashboard = await getDataSource().updateNarrativeContext({
    audience,
    systemContext:
      body.systemContext ?? 'Global Enterprise IT & Manufacturing Storage Volumes',
    periodLabel: body.periodLabel ?? 'Nov 8 – Dec 11, 2026',
  });

  return NextResponse.json({ dashboard });
}
