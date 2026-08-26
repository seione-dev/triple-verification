// src/app/api/transactions/[id]/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"

export async function GET(request, { params }) {
  try {
    // ─── 1. Authenticate ────────────────────────────────────────────────────
    const { user, error } = await requireAuth()
    if (error) return error

    const { id } = await params
    const transaction = await prisma.transaction.findUnique({ where: { id } })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      )
    }

    // ─── 2. Renters can only access their own transactions ───────────────────
    if (user.role === "renter" && transaction.renterName !== user.name) {
      return NextResponse.json(
        { error: "Forbidden", code: "FORBIDDEN" },
        { status: 403 }
      )
    }

    return NextResponse.json(transaction)

  } catch (err) {
    console.error("GET /api/transactions/[id] error:", err)
    return NextResponse.json(
      { error: "Failed to fetch transaction" },
      { status: 500 }
    )
  }
}

// ─── Archive — each role toggles its own independent flag ────────────────────
export async function PATCH(request, { params }) {
  try {
    // ─── 1. Authenticate ────────────────────────────────────────────────────
    const { user, error } = await requireAuth()
    if (error) return error

    const { id } = await params
    const transaction = await prisma.transaction.findUnique({ where: { id } })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      )
    }

    // ─── 2. Authorize by session role — body.role is ignored ────────────────
    const { role, name: renterName } = user
    let updateData = {}

    if (role === "owner") {
      updateData = { archivedByOwner: !transaction.archivedByOwner }

    } else if (role === "manager") {
      updateData = { archivedByManager: !transaction.archivedByManager }

    } else if (role === "renter") {
      // Renters can only archive their own transactions
      if (transaction.renterName !== renterName) {
        return NextResponse.json(
          { error: "Forbidden", code: "FORBIDDEN" },
          { status: 403 }
        )
      }
      updateData = { archivedByRenter: !transaction.archivedByRenter }

    } else {
      return NextResponse.json(
        { error: "Forbidden", code: "FORBIDDEN" },
        { status: 403 }
      )
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data:  updateData,
    })

    return NextResponse.json(updated)

  } catch (err) {
    console.error("PATCH /api/transactions/[id] error:", err)
    return NextResponse.json(
      { error: "Failed to archive transaction" },
      { status: 500 }
    )
  }
}

// ─── Block all edit/delete attempts ──────────────────────────────────────────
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

  } catch (err) {
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    )
  }
}