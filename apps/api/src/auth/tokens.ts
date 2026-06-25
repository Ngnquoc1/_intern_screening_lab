import jwt from "jsonwebtoken";
import type { SessionUser } from "@intern-lab/shared";

const defaultSecret = process.env.JWT_SECRET || "jwt-demo-secret-not-for-prod";

export function signSession(user: SessionUser) {
  return jwt.sign(user, defaultSecret, {
    subject: user.id,
    expiresIn: "8h"
  });
}

export function verifySession(token: string) {
  return jwt.verify(token, defaultSecret) as SessionUser;
}

export function decodeSession(token: string) {
  return jwt.decode(token) as SessionUser | null;
}
