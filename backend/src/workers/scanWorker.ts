import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Queue, Worker, Job } from 'bullmq';

import { ScanJob, ScanStatus, ScanQueue } from '../types';
import { ScanStore } from '../stores/scanStore';
import { parseTrivyOutputStreaming } from '../utils/streamParser';
import { FileSystemUtils, TerminalUtils } from '../utils';

interface WorkerConfig {
  tempDir: string;
  trivyTimeout: number; // milliseconds
  gitCloneTimeout: number; // milliseconds
}

interface RedisConfig {
  host: string;
  port: number;
}

const DEFAULT_WORKER_CONFIG: WorkerConfig = {
  tempDir: os.tmpdir(),
  trivyTimeout: 10 * 60 * 1000, // 10 minutes
  gitCloneTimeout: 5 * 60 * 1000, // 5 minutes
};

const DEFAULT_REDIS_CONFIG: RedisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
};

const QUEUE_NAME = 'scan-jobs';

export class ScanWorker implements ScanQueue {
  private scanStore: ScanStore;
  private config: WorkerConfig;
  private redisConfig: RedisConfig;
  private queue: Queue<ScanJob>;
  private worker: Worker<ScanJob> | null = null;

  constructor(
    scanStore: ScanStore,
    config: Partial<WorkerConfig> = {},
    redisConfig: Partial<RedisConfig> = {}
  ) {
    this.scanStore = scanStore;
    this.config = { ...DEFAULT_WORKER_CONFIG, ...config };
    this.redisConfig = { ...DEFAULT_REDIS_CONFIG, ...redisConfig };

    this.queue = new Queue<ScanJob>(QUEUE_NAME, {
      connection: this.redisConfig,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 100,
        removeOnFail: 1000,
      },
    });
  }

  initialize(): void {
    if (this.worker) {
      console.log('[Worker] Worker already initialized');
      return;
    }

    console.log(
      `[Worker] Initializing BullMQ worker connected to Redis at ${this.redisConfig.host}:${this.redisConfig.port}`
    );

    this.worker = new Worker<ScanJob>(
      QUEUE_NAME,
      async (job: Job<ScanJob>) => {
        try {
          await this.processJob(job.data);
        } catch (error) {
          console.error(
            `[Worker] Fatal error processing job ${job.data.scanId}:`,
            error
          );
          await this.scanStore.update(job.data.scanId, {
            status: ScanStatus.Failed,
            errorMessage:
              error instanceof Error ? error.message : 'Unknown error',
          });
          throw error;
        }
      },
      {
        connection: this.redisConfig,
        concurrency: 1,
      }
    );

    this.worker.on('completed', (job) => {
      console.log(`[Worker] Job ${job.data.scanId} has completed`);
    });

    this.worker.on('failed', (job, error) => {
      console.error(
        `[Worker] Job ${job?.data.scanId} has failed:`,
        error.message
      );
    });

    this.worker.on('error', (error) => {
      console.error('[Worker] Worker error:', error);
    });

    console.log('[Worker] BullMQ worker initialized successfully');
  }

  async shutdown(): Promise<void> {
    if (this.worker) {
      console.log('[Worker] Shutting down BullMQ worker...');
      await this.worker.close();
      this.worker = null;
      console.log('[Worker] Worker shutdown complete');
    }
    await this.queue.close();
  }

  async queueScanJob(job: ScanJob): Promise<void> {
    console.log(`[Worker] Queuing job ${job.scanId}`);
    await this.queue.add(`scan-${job.scanId}`, job, {
      jobId: job.scanId,
    });
  }

  async getQueueLength(): Promise<number> {
    const counts = await this.queue.getJobCounts();
    return counts.waiting + counts.active + counts.delayed;
  }

  private async processJob(job: ScanJob): Promise<void> {
    const { scanId, repositoryUrl } = job;

    const workDir = path.join(this.config.tempDir, `scan-${scanId}`);
    const repoDir = path.join(workDir, 'repo');
    const outputFile = path.join(workDir, 'trivy-results.json');

    console.log(`[Worker] Processing job ${scanId} for ${repositoryUrl}`);

    try {
      await this.scanStore.updateStatus(scanId, ScanStatus.Scanning);

      await TerminalUtils.checkDiskSpace(this.config.tempDir);

      await fs.promises.mkdir(workDir, { recursive: true });

      try {
        await TerminalUtils.cloneRepository(
          repositoryUrl,
          repoDir,
          this.config.gitCloneTimeout
        );

        await TerminalUtils.runTrivyScan(
          repoDir,
          outputFile,
          this.config.trivyTimeout
        );

        console.log(`[Worker] Parsing Trivy output with streaming...`);
        const parseResult = await parseTrivyOutputStreaming(outputFile);

        console.log(
          `[Worker] Parsed ${parseResult.totalProcessed} vulnerabilities, ` +
            `found ${parseResult.criticalVulnerabilities.length} critical`
        );

        await this.scanStore.update(scanId, {
          criticalVulnerabilities: parseResult.criticalVulnerabilities,
          status: ScanStatus.Finished,
        });

        console.log(`[Worker] Job ${scanId} completed successfully`);
      } finally {
        await FileSystemUtils.cleanupFile(outputFile);
        await FileSystemUtils.cleanupDirectory(workDir);
      }
    } catch (error) {
      console.error(`[Worker] Job ${scanId} failed:`, error);

      let errorMessage: string;
      if (error instanceof Error) {
        if (error.message.includes('ENOSPC')) {
          errorMessage = 'Server storage full. Please try again later.';
        } else if (error.message.includes('EACCES')) {
          errorMessage = 'Server permission error. Please contact support.';
        } else {
          errorMessage = `Scan failed: ${error.message}`;
        }
      } else {
        errorMessage = 'An unexpected error occurred';
      }

      await this.scanStore.update(scanId, {
        status: ScanStatus.Failed,
        errorMessage,
      });
    }
  }
}
