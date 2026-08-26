// src/proxy.js
import { NextResponse } from "next/server"
import { getToken } from "next-auth/jwt"

export async function proxy(request) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  })

  const { pathname } = request.nextUrl

  // Protect API routes — return JSON 401, not a redirect
  if (pathname.startsWith("/api/") && !token) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
  }

  // Protect page routes — redirect to login
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  if (pathname.startsWith("/owner")   && token?.role !== "owner")   return NextResponse.redirect(new URL("/login", request.url))
  if (pathname.startsWith("/manager") && token?.role !== "manager") return NextResponse.redirect(new URL("/login", request.url))
  if (pathname.startsWith("/renter")  && token?.role !== "renter")  return NextResponse.redirect(new URL("/login", request.url))

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/owner/:path*",
    "/manager/:path*",
    "/renter/:path*",
    "/api/transactions/:path*",
    "/api/inventory/:path*",
    "/api/upload",
  ],
}