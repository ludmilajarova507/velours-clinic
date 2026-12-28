import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
} from "./jwt";

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function requireAuth(
  allowedRoles?: UserRole[]
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Требуется авторизация" }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: NextResponse.json({ error: "Недостаточно прав доступа" }, { status: 403 }),
    };
  }
  return { session };
}

export async function requireMasterSession(): Promise<
  | { session: SessionPayload; masterId: string; error?: never }
  | { session?: never; masterId?: never; error: NextResponse }
> {
  const auth = await requireAuth(["MASTER"]);
  if (auth.error) return { error: auth.error };
  if (!auth.session.masterId) {
    return {
      error: NextResponse.json(
        { error: "Профиль специалиста не привязан к учётной записи" },
        { status: 403 }
      ),
    };
  }
  return { session: auth.session, masterId: auth.session.masterId };
}
