// src/app/api/inventory/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAuth, requireRoles } from "@/lib/auth"
import { createInventorySchema } from "@/lib/schemas"

export async function GET(request) {
  try {
    // ─── 1. Authenticate ────────────────────────────────────────────────────
    const { user, error } = await requireAuth()
    if (error) return error

    const { role, name: renterName } = user

    // ─── 2. Parse non-auth query params (archive toggle only) ───────────────
    const { searchParams } = new URL(request.url)
    const showArchived = searchParams.get("showArchived") === "true"

    // ─── 3. Fetch based on session role ─────────────────────────────────────
    let items

    if (role === "owner" || role === "manager") {
      items = await prisma.inventoryItem.findMany({
        where:   { archivedByManager: showArchived },
        orderBy: { assignedAt: "desc" },
      })

    } else if (role === "renter") {
      // Identity comes from the session — never from query params
      items = await prisma.inventoryItem.findMany({
        where:   { renterName, archivedByRenter: showArchived },
        orderBy: { assignedAt: "desc" },
      })

    } else {
      return NextResponse.json(
        { error: "Forbidden", code: "FORBIDDEN" },
        { status: 403 }
      )
    }

    return NextResponse.json(items)

  } catch (err) {
    console.error("GET /api/inventory error:", err)
    return NextResponse.json(
      { error: "Failed to fetch inventory" },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    const { error } = await requireRoles(["manager"])
    if (error) return error

    const body = await request.json()

    // ─── Validate ────────────────────────────────────────────────────────────
    const parsed = createInventorySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const item = await prisma.inventoryItem.create({
      data: {
        name:              parsed.data.name,
        description:       parsed.data.description,
        roomNumber:        parsed.data.roomNumber,
        renterName:        parsed.data.renterName,
        status:            "Borrowed",
        archivedByManager: false,
        archivedByRenter:  false,
      },
    })

    return NextResponse.json(item, { status: 201 })

  } catch (err) {
    console.error("POST /api/inventory error:", err)
    return NextResponse.json({ error: "Failed to create inventory item" }, { status: 500 })
  }
}