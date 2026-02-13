import { Request } from 'express';
import { ScanService } from '../services';

export enum ScanStatus {
  Queued = 'Queued',
  Scanning = 'Scanning',
  Finished = 'Finished',
  Failed = 'Failed',
}

export type VulnerabilitySeverity =
  | 'CRITICAL'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'UNKNOWN';

export interface TrivyVulnerability {
  VulnerabilityID: string;
  PkgName: string;
  InstalledVersion: string;
  FixedVersion?: string;
  Severity: VulnerabilitySeverity;
  Title?: string;
  Description?: string;
  References?: string[];
  Layer?: {
    DiffID?: string;
    CreatedBy?: string;
  };
  PrimaryURL?: string;
  DataSource?: {
    ID?: string;
    Name?: string;
    URL?: string;
  };
  CVSS?: Record<string, unknown>;
  CweIDs?: string[];
  PublishedDate?: string;
  LastModifiedDate?: string;
}

export interface TrivyResult {
  Target: string;
  Class?: string;
  Type?: string;
  Vulnerabilities?: TrivyVulnerability[];
  MisconfSummary?: Record<string, unknown>;
  Misconfigurations?: unknown[];
}

export interface TrivyOutput {
  SchemaVersion?: number;
  ArtifactName?: string;
  ArtifactType?: string;
  Metadata?: Record<string, unknown>;
  Results?: TrivyResult[];
}

export interface CriticalVulnerability {
  id: string;
  packageName: string;
  installedVersion: string;
  fixedVersion: string | null;
  title: string | null;
  description: string | null;
  target: string;
}

export interface ScanRecord {
  scanId: string;
  repositoryUrl: string;
  status: ScanStatus;
  criticalVulnerabilities: CriticalVulnerability[];
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

export interface ScanRequest {
  repositoryUrl: string;
}

export interface ScanResponse {
  scanId: string;
  status: ScanStatus;
}

export interface ScanStatusResponse {
  scanId: string;
  repositoryUrl: string;
  status: ScanStatus;
  criticalVulnerabilities: CriticalVulnerability[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface ScanJob {
  scanId: string;
  repositoryUrl: string;
}

export interface ScanQueue {
  queueScanJob(job: ScanJob): Promise<void>;
}

export interface StreamParseResult {
  criticalVulnerabilities: CriticalVulnerability[];
  totalProcessed: number;
}

declare global {
  namespace Express {
    interface Request {
      services: {
        scanService: ScanService;
      };
    }
  }
}
