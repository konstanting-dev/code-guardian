import { executeCommand } from '../executeCommand';
import { DiskSpaceError } from '../../errors';

export async function checkDiskSpace(directory: string): Promise<void> {
  // Use df command to check disk space
  try {
    const result = await executeCommand(
      'df',
      ['-B1', directory], // -B1 for bytes
      { timeout: 5000 }
    );

    const lines = result.stdout.trim().split('\n');
    if (lines.length >= 2) {
      const parts = lines[1].split(/\s+/);
      const available = parseInt(parts[3], 10);

      // Require at least 1GB free space
      const minRequired = 1024 * 1024 * 1024;
      if (available < minRequired) {
        throw new DiskSpaceError(
          `Insufficient disk space. Available: ${Math.round(available / 1024 / 1024)}MB, Required: 1GB`
        );
      }
    }
  } catch (error) {
    if (error instanceof DiskSpaceError) {
      throw error;
    }

    console.warn('[Worker] Could not check disk space:', error);
  }
}
