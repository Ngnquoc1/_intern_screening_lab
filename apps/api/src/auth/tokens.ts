import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { SessionUser } from "@intern-lab/shared";

const defaultSecret =
  process.env.JWT_SECRET ??
  (() => {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set in production");
    }
    // Dev/test fallback: a per-process random secret, never a known hardcoded value.
    return crypto.randomBytes(32).toString("hex");
  })();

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
