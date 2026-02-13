import z from 'zod/v4';

export const GetScanStatusSchema = z.object({
  params: z.object({
    scanId: z.uuid({ message: 'Invalid scanId format' }),
  }),
});
