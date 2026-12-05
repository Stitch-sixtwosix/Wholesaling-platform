// Node-only auth helpers (cookies + DB). Server components / actions only.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { verifyPassword } from "./password";
import { signSession, verifySession, sessionSecret, SESSION_COOKIE, type SessionData } from "./session";

const MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export async function authenticate(email: string, password: string): Promise<SessionData | null> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || !user.active) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;

  const data: SessionData = {
    uid: user.id,
    orgId: user.orgId,
    role: user.role,
    name: user.name,
    email: user.email,
    exp: Date.now() + MAX_AGE_SECONDS * 1000,
  };
  const token = await signSession(data, sessionSecret());
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return data;
}

export async function getSession(): Promise<SessionData | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySession(token, sessionSecret());
  if (!session) return null;
  // Sessions are stateless cookies, so re-check the account: a deactivated or deleted
  // user is signed out at once, and a role or organization change applies immediately.
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { active: true, role: true, orgId: true },
  });
  if (!user) {
    // The throwaway SQLite demo keeps a separate copy per server instance, so an
    // account registered on another instance may be missing here: keep it signed in.
    return (process.env.DATABASE_URL || "").startsWith("file:") ? session : null;
  }
  if (!user.active) return null;
  return { ...session, role: user.role, orgId: user.orgId };
}

export async function requireUser(): Promise<SessionData> {
  const session = await getSession();
  if (!session) {
    // A cookie that still verifies but whose account was deactivated or deleted would
    // bounce between /login and / in the middleware, so ask it to clear the cookie.
    const hasCookie = !!cookies().get(SESSION_COOKIE)?.value;
    redirect(hasCookie ? "/login?signedout=1" : "/login");
  }
  return session;
}

export async function requireAdmin(): Promise<SessionData> {
  const session = await requireUser();
  if (session.role !== "admin") redirect("/");
  return session;
}

export function destroySession() {
  cookies().delete(SESSION_COOKIE);
}

// Per-organization Apollo.io API key (set in Settings → Integrations).
export async function getOrgApolloKey(orgId: string): Promise<string | null> {
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { apolloApiKey: true },
  });
  return org?.apolloApiKey ?? null;
}
