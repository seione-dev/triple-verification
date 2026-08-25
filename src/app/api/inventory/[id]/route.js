// src/app/api/inventory/[id]/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { permissions } from "@/lib/permissions"

export async function GET(request, { params }) {
  try {
    const { id } = await params
    const item = await prisma.inventoryItem.findUnique({ where: { id } })

    if (!item) {
      return NextResponse.json(
        { error: "Item not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(item)

  } catch (error) {
    console.error("GET /api/inventory/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch item" },
      { status: 500 }
    )
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id }  = await params
    const body    = await request.json()
    const role    = body.role

    const item = await prisma.inventoryItem.findUnique({ where: { id } })

    if (!item) {
      return NextResponse.json(
        { error: "Item not found" },
        { status: 404 }
      )
    }

    // ─── Status update (manager only) ─────────────────────────
    if (body.action === "updateStatus") {
      if (!permissions.canCreateTransaction(role)) {
        return NextResponse.json(
          { error: "Only managers can update item status" },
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

    // ─── Archive (manager or renter, returned items only) ─────
    if (body.action === "archive") {
      // Only allow archiving returned items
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
        updateData = { archivedByRenter: !item.archivedByRenter }
      } else {
        return NextResponse.json(
          { error: "Invalid role for archive action" },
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

  } catch (error) {
    console.error("PATCH /api/inventory/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 500 }
    )
  }
}