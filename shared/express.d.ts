import { Request } from 'express';
import { User, Fiche } from './schema';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
        orgId?: string | null;
      };
      ficheAccess?: {
        role: string;
        userId: string;
        orgId?: string | null;
      };
      validatedData?: any;
    }
  }
}