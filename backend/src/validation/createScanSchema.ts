import z from 'zod/v4';

export const CreateScanSchema = z.object({
  body: z.object({
    repositoryUrl: z
      .string({ message: 'Repository URL is required' })
      .min(1, 'Repository URL cannot be empty')
      .refine(
        (url) => {
          const httpsPattern =
            /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(\.git)?$/;
          return httpsPattern.test(url);
        },
        {
          message:
            'Invalid GitHub repository URL. Expected format: https://github.com/owner/repo',
        }
      ),
  }),
});
