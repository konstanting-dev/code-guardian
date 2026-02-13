import * as fs from 'fs';
import { pipeline, Transform, TransformCallback } from 'stream';
import { promisify } from 'util';
import { parser } from 'stream-json';
import { streamArray } from 'stream-json/streamers/StreamArray';
import { pick } from 'stream-json/filters/Pick';

import {
  TrivyVulnerability,
  TrivyResult,
  CriticalVulnerability,
  StreamParseResult,
} from '../types';

const pipelineAsync = promisify(pipeline);

function toCriticalVulnerability(
  vuln: TrivyVulnerability,
  target: string
): CriticalVulnerability {
  return {
    id: vuln.VulnerabilityID,
    packageName: vuln.PkgName,
    installedVersion: vuln.InstalledVersion,
    fixedVersion: vuln.FixedVersion ?? null,
    title: vuln.Title ?? null,
    description: vuln.Description ?? null,
    target,
  };
}

class CriticalVulnerabilityExtractor extends Transform {
  private criticalVulnerabilities: CriticalVulnerability[] = [];
  private totalProcessed = 0;

  constructor() {
    super({ objectMode: true });
  }

  _transform(
    chunk: { key: number; value: TrivyResult },
    _encoding: BufferEncoding,
    callback: TransformCallback
  ): void {
    try {
      const result = chunk.value;
      const target = result.Target || 'unknown';
      const vulnerabilities = result.Vulnerabilities || [];

      for (const vuln of vulnerabilities) {
        this.totalProcessed++;

        if (vuln.Severity === 'CRITICAL') {
          this.criticalVulnerabilities.push(
            toCriticalVulnerability(vuln, target)
          );
        }
      }

      callback();
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)));
    }
  }

  getResults(): StreamParseResult {
    return {
      criticalVulnerabilities: this.criticalVulnerabilities,
      totalProcessed: this.totalProcessed,
    };
  }
}

export async function parseTrivyOutputStreaming(
  filePath: string
): Promise<StreamParseResult> {
  await fs.promises.access(filePath, fs.constants.R_OK);

  const extractor = new CriticalVulnerabilityExtractor();

  await pipelineAsync(
    fs.createReadStream(filePath, {
      highWaterMark: 64 * 1024,
    }),
    parser(),
    pick({ filter: 'Results' }),
    streamArray(),
    extractor
  );

  return extractor.getResults();
}
