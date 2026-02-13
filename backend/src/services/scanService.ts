import { v4 as uuidv4 } from 'uuid';

import {
  ScanResponse,
  ScanStatusResponse,
  ScanRecord,
  ScanQueue,
} from '../types';
import { ScanStore } from '../stores/scanStore';

function toStatusResponse(record: ScanRecord): ScanStatusResponse {
  return {
    scanId: record.scanId,
    repositoryUrl: record.repositoryUrl,
    status: record.status,
    criticalVulnerabilities: record.criticalVulnerabilities,
    errorMessage: record.errorMessage,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    completedAt: record.completedAt?.toISOString() ?? null,
  };
}

export class ScanService {
  private scanStore: ScanStore;
  private scanQueue: ScanQueue;

  constructor(scanStore: ScanStore, scanQueue: ScanQueue) {
    this.scanStore = scanStore;
    this.scanQueue = scanQueue;
  }

  async createScan(repositoryUrl: string): Promise<ScanResponse> {
    const scanId = uuidv4();

    const record = await this.scanStore.create(scanId, repositoryUrl);

    await this.scanQueue.queueScanJob({
      scanId,
      repositoryUrl,
    });

    console.log(`[Service] Created scan ${scanId} for ${repositoryUrl}`);

    return {
      scanId: record.scanId,
      status: record.status,
    };
  }

  async getScanStatus(scanId: string): Promise<ScanStatusResponse | null> {
    const record = await this.scanStore.get(scanId);
    if (!record) {
      return null;
    }

    return toStatusResponse(record);
  }
}
