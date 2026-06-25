import type { NextFunction, Request, Response } from "express";
import type { SessionUser, UserRole } from "@intern-lab/shared";
import type { AppServices } from "../types.js";
import { decodeSession, verifySession } from "../auth/tokens.js";

declare global {
  namespace Express {
    interface Request {
      sessionUser?: SessionUser;
      services?: AppServices;
    }
  }
}

export function attachServices(services: AppServices) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.services = services;
    next();
  };
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.lab_session;
  if (!token || !req.services) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const payload = verifySession(token);
    const user = await req.services.repo.getUserById(payload.id);
    if (!user) {
      return res.status(401).json({ error: "Unknown session user" });
    }
    req.sessionUser = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid session" });
  }
}

export async function requireWeakAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.lab_session;
  if (!token || !req.services) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const payload = decodeSession(token);
  if (!payload?.id) {
    return res.status(401).json({ error: "Malformed session" });
  }

  const user = await req.services.repo.getUserById(payload.id);
  if (!user) {
    return res.status(401).json({ error: "Unknown session user" });
  }

  req.sessionUser = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.sessionUser || !roles.includes(req.sessionUser.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}
