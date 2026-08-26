// src/app/api/transactions/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { permissions, ROLES } from "@/lib/permissions"
import { requireAuth } from "@/lib/auth"
import { createTransactionSchema } from "@/lib/schemas"

export async function GET(request) {
  const { user, error } = await requireAuth()
  if (error) return error

  try {
    const { searchParams } = new URL(request.url)
    const showArchived = searchParams.get("showArchived") === "true"
    const role = user.role  // from session, never from client

    let transactions

    if (role === ROLES.RENTER) {
      transactions = await prisma.transaction.findMany({
        where: { renterName: user.name, archivedByRenter: showArchived },
        orderBy: { createdAt: "desc" },
      })
    } else if (role === ROLES.OWNER) {
      transactions = await prisma.transaction.findMany({
        where: { archivedByOwner: showArchived },
        orderBy: { createdAt: "desc" },
      })
    } else if (role === ROLES.MANAGER) {
      transactions = await prisma.transaction.findMany({
        where: { archivedByManager: showArchived },
        orderBy: { createdAt: "desc" },
      })
    } else {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json(transactions)

  } catch (error) {
    console.error("GET /api/transactions error:", error)
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 })
  }
}

export async function POST(request) {
  const { user, error } = await requireAuth()
  if (error) return error

  try {
    const body = await request.json()

    // ─── Validate ────────────────────────────────────────────────────────────
    const parsed = createTransactionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    if (!permissions.canCreateTransaction(user.role)) {
      return NextResponse.json(
        { error: "Only managers can create transactions", code: "UNAUTHORIZED" },
        { status: 403 }
      )
    }

    const transaction = await prisma.transaction.create({
      data: {
        renterName:        parsed.data.renterName,
        roomNumber:        parsed.data.roomNumber,
        amount:            parsed.data.amount,
        paymentType:       parsed.data.paymentType,
        date:              parsed.data.date,
        description:       parsed.data.description,
        receiptUrl:        parsed.data.receiptUrl,
        isLocked:          true,
        archivedByOwner:   false,
        archivedByManager: false,
        archivedByRenter:  false,
      },
    })

    return NextResponse.json(transaction, { status: 201 })

  } catch (error) {
    console.error("POST /api/transactions error:", error)
    return NextResponse.json({ error: "Failed to create transaction" }, { status: 500 })
  }
}

export async function PUT() {
  return NextResponse.json(
    { error: "Method not allowed.", code: "METHOD_NOT_ALLOWED" },
    { status: 405 }
  )
}

export async function PATCH() {
  return NextResponse.json(
    { error: "Method not allowed.", code: "METHOD_NOT_ALLOWED" },
    { status: 405 }
  )
}