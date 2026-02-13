import { Collection, WithId, Document } from "mongodb";
import { ScanRecord, ScanStatus, CriticalVulnerability } from "../types";
import { database } from "../database/connection";

interface ScanDocument extends Document {
  scanId: string;
  repositoryUrl: string;
  status: ScanStatus;
  criticalVulnerabilities: CriticalVulnerability[];
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

function toScanRecord(doc: WithId<ScanDocument>): ScanRecord {
  return {
    scanId: doc.scanId,
    repositoryUrl: doc.repositoryUrl,
    status: doc.status,
    criticalVulnerabilities: doc.criticalVulnerabilities,
    errorMessage: doc.errorMessage,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    completedAt: doc.completedAt,
  };
}

export class ScanStore {
  private collectionName = "scans";

  private getCollection(): Collection<ScanDocument> {
    return database.getDb().collection<ScanDocument>(this.collectionName);
  }

  async create(scanId: string, repositoryUrl: string): Promise<ScanRecord> {
    const now = new Date();
    const record: ScanDocument = {
      scanId,
      repositoryUrl,
      status: ScanStatus.Queued,
      criticalVulnerabilities: [],
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    await this.getCollection().insertOne(record);
    return {
      scanId,
      repositoryUrl,
      status: ScanStatus.Queued,
      criticalVulnerabilities: [],
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };
  }

  async get(scanId: string): Promise<ScanRecord | undefined> {
    const doc = await this.getCollection().findOne({ scanId });
    if (!doc) {
      return undefined;
    }
    return toScanRecord(doc);
  }

  async update(scanId: string, data: Partial<ScanDocument>): Promise<boolean> {
    const now = new Date();
    const update: Partial<ScanDocument> = {
      ...data,
      updatedAt: now,
    };

    if (data.status === ScanStatus.Finished || data.status === ScanStatus.Failed) {
      update.completedAt = now;
    }

    const result = await this.getCollection().updateOne({ scanId }, { $set: update });

    return result.matchedCount > 0;
  }

  async updateStatus(scanId: string, status: ScanStatus): Promise<boolean> {
    const now = new Date();
    const update: Partial<ScanDocument> = {
      status,
      updatedAt: now,
    };

    if (status === ScanStatus.Finished || status === ScanStatus.Failed) {
      update.completedAt = now;
    }

    const result = await this.getCollection().updateOne({ scanId }, { $set: update });

    return result.matchedCount > 0;
  }

  async exists(scanId: string): Promise<boolean> {
    const count = await this.getCollection().countDocuments({ scanId }, { limit: 1 });
    return count > 0;
  }

  async delete(scanId: string): Promise<boolean> {
    const result = await this.getCollection().deleteOne({ scanId });
    return result.deletedCount > 0;
  }

  async clear(): Promise<void> {
    await this.getCollection().deleteMany({});
  }
}
