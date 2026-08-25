// src/proxy.js
import { NextResponse } from "next/server"
import { getToken } from "next-auth/jwt"

export async function proxy(request) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  })

  const { pathname } = request.nextUrl

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const role = token.role

  if (pathname.startsWith("/owner")   && role !== "owner") {
    return NextResponse.redirect(new URL("/login", request.url))
  }
  if (pathname.startsWith("/manager") && role !== "manager") {
    return NextResponse.redirect(new URL("/login", request.url))
  }
  if (pathname.startsWith("/renter")  && role !== "renter") {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/owner/:path*",
    "/manager/:path*",
    "/renter/:path*",
  ],
}