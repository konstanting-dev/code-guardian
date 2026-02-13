export type ScanStatus = 'Queued' | 'Scanning' | 'Finished' | 'Failed';

export interface CriticalVulnerability {
  id: string;
  packageName: string;
  installedVersion: string;
  fixedVersion: string | null;
  title: string | null;
  description: string | null;
  target: string;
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

export interface ApiError {
  errorCode: string;
  message: string;
  errors?: { message: string; path: string[] }[];
}

export const isValidationError = (error: unknown): error is ApiError => {
  return (
    error !== null &&
    typeof error === 'object' &&
    'errorCode' in error &&
    (error as Record<string, unknown>).errorCode === 'VALIDATION_FAILED'
  );
};
