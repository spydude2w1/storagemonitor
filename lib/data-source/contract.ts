import type {
  CsvImportPayload,
  DashboardContract,
  ExportSourceFile,
  NarrativeContextUpdate,
  PipelineRun,
  ResourceTrendResult,
} from '@/types/pipeline';
import type { ParsedCsvExportResult } from '@/lib/pipeline/csv-parser';

export interface UtilizationDataSource {
  getDashboard(): Promise<DashboardContract>;
  getResourceDetail(resourceId: string): Promise<ResourceTrendResult | null>;
  getFileDetail(fileId: string): Promise<ExportSourceFile | null>;
  runSyncCycle(trigger?: 'manual_sync' | 'scheduled_poll'): Promise<{
    run: PipelineRun;
    ingestedFileName: string | null;
    dashboard: DashboardContract;
  }>;
  importCsvExport(payload: CsvImportPayload): Promise<{
    parseResult: ParsedCsvExportResult;
    file: ExportSourceFile;
    run: PipelineRun;
    dashboard: DashboardContract;
  }>;
  updateNarrativeContext(
    input: NarrativeContextUpdate
  ): Promise<DashboardContract>;
  resetDemoState(): Promise<DashboardContract>;
}
