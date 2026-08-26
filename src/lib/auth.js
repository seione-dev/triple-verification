// src/lib/auth.js
import { getToken } from "next-auth/jwt"
import { NextResponse } from "next/server"
import { headers, cookies } from "next/headers"
import { NextRequest } from "next/server"

// ─── Core token retrieval ─────────────────────────────────────────────────────

/**
 * Reads the JWT directly from cookies — works in App Router route handlers
 * without needing authOptions, avoiding circular import issues.
 */
export async function getAuthenticatedUser() {
  // Reconstruct a minimal request-like object from current headers/cookies
  // so getToken can read the session cookie
  const cookieStore = await cookies()
  const headerStore = await headers()

  const req = new NextRequest("http://localhost", {
    headers: headerStore,
  })

  // Attach cookies manually
  const cookieHeader = cookieStore.getAll()
    .map(c => `${c.name}=${c.value}`)
    .join("; ")

  const reqWithCookies = new NextRequest("http://localhost", {
    headers: {
      ...Object.fromEntries(headerStore.entries()),
      cookie: cookieHeader,
    },
  })

  const token = await getToken({
    req: reqWithCookies,
    secret: process.env.AUTH_SECRET,
  })

  console.log("TOKEN DEBUG:", token) 
  
  if (!token) return null

  return {
    id:    token.id,
    name:  token.name,
    email: token.email,
    role:  token.role,
  }
}

// ─── Route Handler guards ─────────────────────────────────────────────────────

export async function requireAuth() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Unauthenticated", code: "UNAUTHENTICATED" },
        { status: 401 }
      ),
    }
  }
  return { user }
}

export async function requireRoles(roles) {
  const result = await requireAuth()
  if (result.error) return result

  if (!roles.includes(result.user.role)) {
    return {
      error: NextResponse.json(
        { error: "Forbidden", code: "FORBIDDEN" },
        { status: 403 }
      ),
    }
  }

  return result
}

export async function requireRole(role) {
  return requireRoles([role])
}