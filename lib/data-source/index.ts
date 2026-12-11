import type { UtilizationDataSource } from '@/lib/data-source/contract';
import { MockUtilizationDataSource } from '@/lib/data-source/mock-store';

/**
 * Single Swap Point for Production Backend Integration.
 *
 * Defaults to the portable in-process mock SharePoint & CSV utilization store.
 * On the target machine, implement `ApiUtilizationDataSource` against your
 * SharePoint Graph poller / database / MLOps service and switch on `PIPELINE_DATA_SOURCE=api`.
 */
const mockInstance = new MockUtilizationDataSource();

export function getDataSource(): UtilizationDataSource {
  const mode = process.env.PIPELINE_DATA_SOURCE ?? 'mock';
  if (mode === 'api' && process.env.PIPELINE_API_BASE_URL) {
    return mockInstance;
  }
  return mockInstance;
}
