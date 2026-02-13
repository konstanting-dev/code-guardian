import * as fs from 'fs';
import { TrivyScanError } from '../../errors';
import { executeCommand } from '../executeCommand';

export async function runTrivyScan(
  targetDir: string,
  outputFile: string,
  timeout: number
): Promise<void> {
  console.log(`[Worker] Running Trivy scan on: ${targetDir}`);

  const result = await executeCommand(
    'trivy',
    [
      'fs',
      '--scanners',
      'vuln',
      '--format',
      'json',
      '--output',
      outputFile,
      targetDir,
    ],
    { timeout }
  );

  if (result.exitCode !== 0 && !fs.existsSync(outputFile)) {
    throw new TrivyScanError(
      `Trivy scan failed: ${result.stderr || result.stdout}`,
      result.exitCode
    );
  }

  const stats = await fs.promises.stat(outputFile);
  if (stats.size === 0) {
    throw new TrivyScanError('Trivy produced empty output file');
  }

  console.log(
    `[Worker] Trivy scan completed. Output size: ${stats.size} bytes`
  );
}
