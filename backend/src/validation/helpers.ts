import { Request } from 'express';
import z, { ZodError } from 'zod/v4';

export const validateRequest = <T>(schema: z.ZodSchema<T>, req: Request): T => {
  try {
    return schema.parse({
      body: req.body,
      params: req.params,
      query: req.query,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      throw error;
    }
    throw new Error('Validation failed');
  }
};
