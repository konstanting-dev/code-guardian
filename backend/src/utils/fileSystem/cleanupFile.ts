import * as fs from "fs";

export async function cleanupFile(filePath: string): Promise<void> {
  try {
    await fs.promises.unlink(filePath);
    console.log(`[Worker] Cleaned up file: ${filePath}`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error(`[Worker] Failed to cleanup file ${filePath}:`, error);
    }
  }
}
