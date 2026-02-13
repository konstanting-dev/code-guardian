import { Request, Response, NextFunction } from 'express';
import { validateRequest } from '../validation/helpers';
import { CreateScanSchema } from '../validation/createScanSchema';
import { GetScanStatusSchema } from '../validation/getScanStatusSchema';

export class ScanController {
  createScan = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { body } = validateRequest(CreateScanSchema, req);
      const { repositoryUrl } = body;
      const { scanService } = req.services;

      const result = await scanService.createScan(repositoryUrl);

      res.status(202).json(result);
    } catch (error) {
      next(error);
    }
  };

  getScanStatus = async (
    req: Request<{ scanId: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { params } = validateRequest(GetScanStatusSchema, req);
      const { scanService } = req.services;
      const { scanId } = params;

      const result = await scanService.getScanStatus(scanId);

      if (!result) {
        res.status(404).json({
          error: 'Scan not found',
          scanId,
        });
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const scanController = new ScanController();
