import { ScanResponse, ScanStatusResponse } from './types';

const API_BASE = import.meta.env.VITE_API_URL;

export async function startScan(repositoryUrl: string): Promise<ScanResponse> {
  const response = await fetch(`${API_BASE}/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repositoryUrl }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw error;
  }

  return response.json();
}

export async function getScanStatus(
  scanId: string
): Promise<ScanStatusResponse> {
  const response = await fetch(`${API_BASE}/scan/${scanId}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to get scan status');
  }

  return response.json();
}
