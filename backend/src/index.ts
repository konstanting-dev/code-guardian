import dotenv from 'dotenv';
import { createApp } from './app';
import { database } from './database/connection';
import { ScanWorker } from './workers/scanWorker';
import { ScanStore } from './stores/scanStore';

dotenv.config();

const PORT = process.env.PORT || 3000;

async function main(): Promise<void> {
  await database.connect();

  const scanStore = new ScanStore();
  const scanWorker = new ScanWorker(scanStore);
  scanWorker.initialize();

  const app = createApp();

  process.on('uncaughtException', (error) => {
    console.error('[FATAL] Uncaught exception:', error);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error(
      '[FATAL] Unhandled rejection at:',
      promise,
      'reason:',
      reason
    );
    process.exit(1);
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(async () => {
      await scanWorker.shutdown();
      await database.disconnect();
      console.log('[Server] Closed.');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('[Server] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

main().catch((error) => {
  console.error('[FATAL] Failed to start server:', error);
  process.exit(1);
});
