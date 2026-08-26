// src/app/api/inventory/[id]/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"

export async function GET(request, { params }) {
  try {
    // ─── 1. Authenticate ────────────────────────────────────────────────────
    const { user, error } = await requireAuth()
    if (error) return error

    const { id } = await params
    const item = await prisma.inventoryItem.findUnique({ where: { id } })

    if (!item) {
      return NextResponse.json(
        { error: "Item not found" },
        { status: 404 }
      )
    }

    // ─── 2. Renters can only access their own items ──────────────────────────
    if (user.role === "renter" && item.renterName !== user.name) {
      return NextResponse.json(
        { error: "Forbidden", code: "FORBIDDEN" },
        { status: 403 }
      )
    }

    return NextResponse.json(item)

  } catch (err) {
    console.error("GET /api/inventory/[id] error:", err)
    return NextResponse.json(
      { error: "Failed to fetch item" },
      { status: 500 }
    )
  }
}

export async function PATCH(request, { params }) {
  try {
    // ─── 1. Authenticate ────────────────────────────────────────────────────
    const { user, error } = await requireAuth()
    if (error) return error

    const { id } = await params
    const body   = await request.json()
    const { role, name: renterName } = user

    const item = await prisma.inventoryItem.findUnique({ where: { id } })

    if (!item) {
      return NextResponse.json(
        { error: "Item not found" },
        { status: 404 }
      )
    }

    // ─── 2. Status update (managers only) ───────────────────────────────────
    if (body.action === "updateStatus") {
      if (role !== "manager") {
        return NextResponse.json(
          { error: "Only managers can update item status", code: "FORBIDDEN" },
          { status: 403 }
        )
      }

      const allowedStatuses = ["Borrowed", "Returned"]
      if (!allowedStatuses.includes(body.status)) {
        return NextResponse.json(
          { error: "Status must be Borrowed or Returned" },
          { status: 400 }
        )
      }

      const updated = await prisma.inventoryItem.update({
        where: { id },
        data: {
          status:     body.status,
          returnedAt: body.status === "Returned" ? new Date() : null,
        },
      })

      return NextResponse.json(updated)
    }

    // ─── 3. Archive (manager or renter, returned items only) ────────────────
    if (body.action === "archive") {
      if (item.status !== "Returned") {
        return NextResponse.json(
          { error: "Only returned items can be archived" },
          { status: 400 }
        )
      }

      let updateData = {}

      if (role === "manager") {
        updateData = { archivedByManager: !item.archivedByManager }

      } else if (role === "renter") {
        // Renters can only archive their own items
        if (item.renterName !== renterName) {
          return NextResponse.json(
            { error: "Forbidden", code: "FORBIDDEN" },
            { status: 403 }
          )
        }
        updateData = { archivedByRenter: !item.archivedByRenter }

      } else {
        return NextResponse.json(
          { error: "Forbidden", code: "FORBIDDEN" },
          { status: 403 }
        )
      }

      const updated = await prisma.inventoryItem.update({
        where: { id },
        data:  updateData,
      })

      return NextResponse.json(updated)
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    )

  } catch (err) {
    console.error("PATCH /api/inventory/[id] error:", err)
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 500 }
    )
  }
}