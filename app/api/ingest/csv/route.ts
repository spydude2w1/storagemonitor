import { NextResponse } from 'next/server';
import { getDataSource } from '@/lib/data-source';
import type { CsvImportPayload } from '@/types/pipeline';

export async function POST(request: Request) {
  let body: Partial<CsvImportPayload>;
  try {
    body = (await request.json()) as Partial<CsvImportPayload>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!body.csvText || typeof body.csvText !== 'string') {
    return NextResponse.json(
      { error: 'csvText is required' },
      { status: 400 }
    );
  }

  const result = await getDataSource().importCsvExport({
    fileName: body.fileName ?? 'utilization_export.csv',
    csvText: body.csvText,
    sourceMode: body.sourceMode === 'csv_upload' ? 'csv_upload' : 'csv_paste',
    replaceExisting: Boolean(body.replaceExisting),
  });

  return NextResponse.json(result);
}
