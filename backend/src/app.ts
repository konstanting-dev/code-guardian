import express, {
  Express,
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from 'express';
import cors from 'cors';
import { ZodError } from 'zod/v4';
import { scanController } from './controllers/scanController';
import { ScanService } from './services/scanService';
import { ScanStore } from './stores/scanStore';
import { ScanWorker } from './workers/scanWorker';

interface InjectedServices {
  scanService: ScanService;
}

export function injectServices(services: InjectedServices): RequestHandler {
  return (req, _res, next) => {
    req.services = services;
    next();
  };
}

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use((req: Request, _res: Response, next: NextFunction) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });

  const scanStore = new ScanStore();
  const scanWorker = new ScanWorker(scanStore);
  const scanService = new ScanService(scanStore, scanWorker);
  app.use(injectServices({ scanService }));

  app.post('/api/scan', scanController.createScan);
  app.get('/api/scan/:scanId', scanController.getScanStatus);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: 'Not Found',
      message: 'The requested endpoint does not exist',
    });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Error]', err);

    if (err instanceof ZodError) {
      res.status(422).json({
        message: 'Validation Failed',
        errors: err.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
        })),
        errorCode: 'VALIDATION_FAILED',
      });
      return;
    }

    const statusCode = 500;
    const message =
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message;

    res.status(statusCode).json({
      errorCode: 'INTERNAL_SERVER_ERROR',
      message,
    });
  });

  return app;
}
