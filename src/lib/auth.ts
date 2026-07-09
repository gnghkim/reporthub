import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";

const ADMIN_COOKIE = "admin_session";
const ADMIN_MAX_AGE = 12 * 60 * 60; // 12h
const ACCESS_MAX_AGE = 24 * 60 * 60; // 24h

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET 환경변수가 설정되지 않았습니다.");
  return new TextEncoder().encode(secret);
}

async function sign(payload: JWTPayload, maxAgeSec: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAgeSec)
    .sign(secretKey());
}

async function verify(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload;
  } catch {
    return null;
  }
}

function cookieOpts(maxAgeSec: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}

export async function createAdminSession(): Promise<void> {
  const token = await sign({ role: "admin" }, ADMIN_MAX_AGE);
  (await cookies()).set(ADMIN_COOKIE, token, cookieOpts(ADMIN_MAX_AGE));
}

export async function destroyAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  const payload = await verify(token);
  return payload?.role === "admin";
}

export async function grantReportAccess(reportId: string): Promise<void> {
  const token = await sign({ report: reportId }, ACCESS_MAX_AGE);
  (await cookies()).set(`ra_${reportId}`, token, cookieOpts(ACCESS_MAX_AGE));
}

export async function hasReportAccess(reportId: string): Promise<boolean> {
  const token = (await cookies()).get(`ra_${reportId}`)?.value;
  if (!token) return false;
  const payload = await verify(token);
  return payload?.report === reportId;
}
