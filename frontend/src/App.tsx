import { useState, useEffect, useCallback } from 'react';
import { startScan, getScanStatus } from './api';
import {
  ScanStatusResponse,
  CriticalVulnerability,
  isValidationError,
} from './types';
import './App.css';

function App() {
  const [repoUrl, setRepoUrl] = useState('');
  const [scanId, setScanId] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<ScanStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleStart = useCallback(async () => {
    if (!repoUrl.trim()) return;

    setError(null);
    setLoading(true);
    setScanStatus(null);

    try {
      const result = await startScan(repoUrl);
      setScanId(result.scanId);
    } catch (err) {
      if (isValidationError(err)) {
        setError(
          err?.errors
            ? err.errors.map((e: any) => e.message).join('; ')
            : err.message
        );
        setLoading(false);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to start scan');
      }
      setLoading(false);
    }
  }, [repoUrl]);

  const pollStatus = useCallback(async () => {
    if (!scanId) return;

    try {
      const status = await getScanStatus(scanId);
      setScanStatus(status);

      if (status.status === 'Finished' || status.status === 'Failed') {
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get status');
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => {
    if (!scanId) return;

    pollStatus();

    const interval = setInterval(() => {
      if (
        scanStatus?.status === 'Finished' ||
        scanStatus?.status === 'Failed'
      ) {
        clearInterval(interval);
        return;
      }
      pollStatus();
    }, 2000);

    return () => clearInterval(interval);
  }, [scanId, scanStatus?.status, pollStatus]);

  const handleReset = useCallback(() => {
    setRepoUrl('');
    setScanId(null);
    setScanStatus(null);
    setError(null);
    setLoading(false);
  }, []);

  return (
    <div className="container">
      <h1>Code Guardian</h1>

      {!scanId ? (
        <div className="scan-form">
          <input
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="Enter repository URL"
            disabled={loading}
          />
          <button onClick={handleStart} disabled={loading || !repoUrl.trim()}>
            {loading ? 'Starting...' : 'Start'}
          </button>
        </div>
      ) : (
        <div className="scan-results">
          <div className="status-header">
            <p>
              <strong>Repository:</strong> {scanStatus?.repositoryUrl}
            </p>
            <p>
              <strong>Status:</strong>{' '}
              <span className={`status ${scanStatus?.status.toLowerCase()}`}>
                {scanStatus?.status}
              </span>
            </p>
          </div>

          {scanStatus?.status === 'Failed' && (
            <div className="error-box">
              <p>{scanStatus.errorMessage || 'Scan failed'}</p>
            </div>
          )}

          {scanStatus?.status === 'Finished' && (
            <div className="vulnerabilities">
              <h2>
                Critical Vulnerabilities (
                {scanStatus.criticalVulnerabilities.length})
              </h2>
              {scanStatus.criticalVulnerabilities.length === 0 ? (
                <p className="no-vulns">No critical vulnerabilities found!</p>
              ) : (
                <ul>
                  {scanStatus.criticalVulnerabilities.map(
                    (vuln: CriticalVulnerability, index: number) => (
                      <li key={index} className="vuln-item">
                        <strong>{vuln.id}</strong>
                        <p>
                          <em>{vuln.packageName}</em> ({vuln.installedVersion})
                        </p>
                        {vuln.title && <p>{vuln.title}</p>}
                        {vuln.fixedVersion && (
                          <p>Fixed in: {vuln.fixedVersion}</p>
                        )}
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          )}

          <button onClick={handleReset} className="reset-btn">
            Scan Another Repository
          </button>
        </div>
      )}

      {error && <div className="error">{error}</div>}
    </div>
  );
}

export default App;
