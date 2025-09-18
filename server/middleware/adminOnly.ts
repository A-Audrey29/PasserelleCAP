import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../auth'; // Assuming verifyToken is exported from auth.js

export const adminOnly = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send('Unauthorized: No token provided or invalid format.');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyToken(token);
    // Assuming the decoded token has a 'role' property
    if (decoded && decoded.role === 'ADMIN') {
      // Attach user info to request for further use if needed
      (req as any).user = decoded; 
      next();
    } else {
      res.status(403).send('Forbidden: Admin access required.');
    }
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).send('Unauthorized: Invalid token.');
  }
};
