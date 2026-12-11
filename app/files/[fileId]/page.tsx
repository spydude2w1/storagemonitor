import React from 'react';
import { notFound } from 'next/navigation';
import { getDataSource } from '@/lib/data-source';
import { FileDetailClient } from '@/components/views/file-detail-client';

export const dynamic = 'force-dynamic';

export default async function FileDetailPage({
  params,
}: {
  params: Promise<{ fileId: string }>;
}) {
  const { fileId } = await params;
  const file = await getDataSource().getFileDetail(fileId);

  if (!file) {
    notFound();
  }

  return <FileDetailClient key={file.file_id} file={file} />;
}
