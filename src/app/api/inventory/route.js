// src/app/api/inventory/route.js
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { permissions, ROLES } from "@/lib/permissions"

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const role         = searchParams.get("role")
    const renterName   = searchParams.get("renterName")
    const showArchived = searchParams.get("showArchived") === "true"

    let items

    if (role === ROLES.RENTER && renterName) {
      items = await prisma.inventoryItem.findMany({
        where: {
          renterName,
          archivedByRenter: showArchived ? true : false,
        },
        orderBy: { assignedAt: "desc" },
      })

    } else if (permissions.canViewAllTransactions(role)) {
      items = await prisma.inventoryItem.findMany({
        where: {
          archivedByManager: showArchived ? true : false,
        },
        orderBy: { assignedAt: "desc" },
      })

    } else {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    return NextResponse.json(items)

  } catch (error) {
    console.error("GET /api/inventory error:", error)
    return NextResponse.json(
      { error: "Failed to fetch inventory" },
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
        { error: "Only managers can add inventory items", code: "UNAUTHORIZED" },
        { status: 403 }
      )
    }

    if (!body.name || !body.roomNumber || !body.renterName) {
      return NextResponse.json(
        { error: "name, roomNumber, and renterName are required" },
        { status: 400 }
      )
    }

    const item = await prisma.inventoryItem.create({
      data: {
        name:              body.name,
        description:       body.description ?? "",
        roomNumber:        body.roomNumber,
        renterName:        body.renterName,
        status:            "Borrowed",
        archivedByManager: false,
        archivedByRenter:  false,
      },
    })

    return NextResponse.json(item, { status: 201 })

  } catch (error) {
    console.error("POST /api/inventory error:", error)
    return NextResponse.json(
      { error: "Failed to create inventory item" },
      { status: 500 }
    )
  }
}