import * as fs from 'fs';

export async function cleanupDirectory(directory: string): Promise<void> {
  try {
    await fs.promises.rm(directory, { recursive: true, force: true });
    console.log(`[Worker] Cleaned up directory: ${directory}`);
  } catch (error) {
    console.error(`[Worker] Failed to cleanup directory ${directory}:`, error);
  }
}
