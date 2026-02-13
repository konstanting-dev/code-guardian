import { GitCloneError } from '../../errors';
import { executeCommand } from '../executeCommand';

export async function cloneRepository(
  repositoryUrl: string,
  targetDir: string,
  timeout: number
): Promise<void> {
  console.log(`[Worker] Cloning repository: ${repositoryUrl}`);

  const result = await executeCommand(
    'git',
    ['clone', '--depth', '1', '--single-branch', repositoryUrl, targetDir],
    {
      timeout,
    }
  );

  if (result.exitCode !== 0) {
    throw new GitCloneError(
      `Failed to clone repository: ${result.stderr || result.stdout}`,
      result.exitCode
    );
  }

  console.log(`[Worker] Repository cloned successfully to: ${targetDir}`);
}
