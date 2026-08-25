// src/app/api/transactions/[id]/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(request, { params }) {
  try {
    const { id } = await params
    const transaction = await prisma.transaction.findUnique({ where: { id } })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(transaction)

  } catch (error) {
    console.error("GET /api/transactions/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch transaction" },
      { status: 500 }
    )
  }
}

// ─── Archive — each role has its own independent flag ──────────
export async function PATCH(request, { params }) {
  try {
    const { id } = await params
    const body   = await request.json()
    const role   = body.role

    const transaction = await prisma.transaction.findUnique({ where: { id } })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      )
    }

    let updateData = {}

    if (role === "owner") {
      updateData = { archivedByOwner: !transaction.archivedByOwner }
    } else if (role === "manager") {
      updateData = { archivedByManager: !transaction.archivedByManager }
    } else if (role === "renter") {
      updateData = { archivedByRenter: !transaction.archivedByRenter }
    } else {
      return NextResponse.json(
        { error: "Invalid role for archive action" },
        { status: 403 }
      )
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data:  updateData,
    })

    return NextResponse.json(updated)

  } catch (error) {
    console.error("PATCH /api/transactions/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to archive transaction" },
      { status: 500 }
    )
  }
}

// ─── Block all edit attempts ───────────────────────────────────
export async function PUT(request, { params }) {
  return lockedResponse(await params)
}

export async function DELETE(request, { params }) {
  return lockedResponse(await params)
}

async function lockedResponse({ id }) {
  try {
    const transaction = await prisma.transaction.findUnique({ where: { id } })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        error:         "This transaction is locked and cannot be modified.",
        code:          "TRANSACTION_LOCKED",
        transactionId: id,
        isLocked:      transaction.isLocked,
      },
      { status: 403 }
    )

  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    )
  }
}