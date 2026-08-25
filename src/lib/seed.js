// src/lib/seed.js
// Run this once to create test users in your database
// Command: node src/lib/seed.js

import { PrismaClient } from "@prisma/client"
import { PrismaNeon } from "@prisma/adapter-neon"
import bcrypt from "bcryptjs"
import * as dotenv from "dotenv"

dotenv.config()

const adapter = new PrismaNeon({
  connectionString: process.env.DATABASE_URL,
})

const prisma = new PrismaClient({ adapter })

async function seed() {
  console.log("Seeding users...")

  const users = [
    {
      name:     "Owner Admin",
      email:    "owner@property.com",
      password: await bcrypt.hash("owner123", 10),
      role:     "owner",
    },
    {
      name:     "Property Manager",
      email:    "manager@property.com",
      password: await bcrypt.hash("manager123", 10),
      role:     "manager",
    },
    {
      name:     "Mark Jay Icban",
      email:    "mark@renter.com",
      password: await bcrypt.hash("renter123", 10),
      role:     "renter",
    },
  ]

  for (const user of users) {
    const existing = await prisma.user.findUnique({
      where: { email: user.email },
    })

    if (existing) {
      console.log(`User ${user.email} already exists — skipping`)
      continue
    }

    await prisma.user.create({ data: user })
    console.log(`Created: ${user.email} (${user.role})`)
  }

  console.log("Done.")
  await prisma.$disconnect()
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})