// src/app/api/transactions/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { permissions, ROLES } from "@/lib/permissions"

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const role         = searchParams.get("role")
    const renterName   = searchParams.get("renterName")
    const showArchived = searchParams.get("showArchived") === "true"

    let transactions

    if (role === ROLES.RENTER && renterName) {
      transactions = await prisma.transaction.findMany({
        where: {
          renterName,
          archivedByRenter: showArchived ? true : false,
        },
        orderBy: { createdAt: "desc" },
      })

    } else if (role === ROLES.OWNER) {
      transactions = await prisma.transaction.findMany({
        where: {
          archivedByOwner: showArchived ? true : false,
        },
        orderBy: { createdAt: "desc" },
      })

    } else if (role === ROLES.MANAGER) {
      transactions = await prisma.transaction.findMany({
        where: {
          archivedByManager: showArchived ? true : false,
        },
        orderBy: { createdAt: "desc" },
      })

    } else {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    return NextResponse.json(transactions)

  } catch (error) {
    console.error("GET /api/transactions error:", error)
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const role = body.role

    if (!permissions.canCreateTransaction(role)) {
      return NextResponse.json(
        { error: "Only managers can create transactions", code: "UNAUTHORIZED" },
        { status: 403 }
      )
    }

    if (!body.renterName || !body.amount || !body.date) {
      return NextResponse.json(
        { error: "renterName, amount, and date are required" },
        { status: 400 }
      )
    }

    const transaction = await prisma.transaction.create({
      data: {
        renterName:        body.renterName,
        roomNumber:        body.roomNumber  ?? "",
        amount:            parseFloat(body.amount),
        paymentType:       body.paymentType ?? "Cash",
        date:              body.date,
        description:       body.description ?? "",
        receiptUrl:        body.receiptUrl  ?? null,
        isLocked:          true,
        archivedByOwner:   false,
        archivedByManager: false,
        archivedByRenter:  false,
      },
    })

    return NextResponse.json(transaction, { status: 201 })

  } catch (error) {
    console.error("POST /api/transactions error:", error)
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    )
  }
}

export async function PUT() {
  return NextResponse.json(
    { error: "Method not allowed. Transactions are immutable.", code: "METHOD_NOT_ALLOWED" },
    { status: 405 }
  )
}

export async function PATCH() {
  return NextResponse.json(
    { error: "Method not allowed. Transactions are immutable.", code: "METHOD_NOT_ALLOWED" },
    { status: 405 }
  )
}