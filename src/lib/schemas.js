// src/lib/schemas.js
import { z } from "zod"

// ─── Transactions ─────────────────────────────────────────────────────────────

export const createTransactionSchema = z.object({
  renterName:  z.string().trim().min(1, "renterName is required").max(100),
  roomNumber:  z.string().trim().max(50).optional().default(""),
  amount:      z.number({ invalid_type_error: "amount must be a number" })
                .positive("amount must be greater than 0")
                .max(1_000_000, "amount seems too large"),
  paymentType: z.enum(["Cash", "Bank Transfer", "GCash", "Maya"]).optional().default("Cash"),
  date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be in YYYY-MM-DD format"),
  description: z.string().trim().max(500).optional().default(""),
  receiptUrl:  z.string().url("receiptUrl must be a valid URL").nullable().optional().default(null),
})

// ─── Inventory ────────────────────────────────────────────────────────────────

export const createInventorySchema = z.object({
  name:        z.string().trim().min(1, "name is required").max(100),
  roomNumber:  z.string().trim().min(1, "roomNumber is required").max(50),
  renterName:  z.string().trim().min(1, "renterName is required").max(100),
  description: z.string().trim().max(500).optional().default(""),
})