import { jwtVerify, SignJWT } from 'jose';
import { env } from '../../config/env/index.js';

const secret = new TextEncoder().encode(env.JWT_SECRET);
const ISSUER = 'gym-api';
const AUDIENCE = 'gym-app';

// Short-lived: a stolen access token expires quickly. Refresh tokens handle staying logged in.
const ACCESS_TOKEN_TTL = '15m';

export type AccessTokenPayload = {
  sub: string; // user public id
  role: string;
};

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, secret, { issuer: ISSUER, audience: AUDIENCE });
  return { sub: String(payload.sub), role: String(payload.role) };
}
