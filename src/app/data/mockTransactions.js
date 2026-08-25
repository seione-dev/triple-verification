// src/app/data/mockTransactions.js
// Fake data so we can build UI without a database
// In Phase 3 this file gets replaced by real database calls

export const mockTransactions = [
  {
    id: "txn-001",
    renterName: "Maria Santos",
    roomNumber: "Room 201",
    amount: 7500,
    paymentType: "Cash",
    date: "2025-01-15",
    description: "January rent",
    receiptUrl: null,
    isLocked: true,           // ← ALWAYS true — this is the core rule
    createdAt: "2025-01-15T09:30:00Z",
  },
  {
    id: "txn-002",
    renterName: "Juan dela Cruz",
    roomNumber: "Room 103",
    amount: 4500,
    paymentType: "GCash",
    date: "2025-01-14",
    description: "January rent",
    receiptUrl: null,
    isLocked: true,
    createdAt: "2025-01-14T14:00:00Z",
  },
  {
    id: "txn-003",
    renterName: "Ana Reyes",
    roomNumber: "Room 305",
    amount: 6000,
    paymentType: "Bank Transfer",
    date: "2025-01-13",
    description: "January rent + water bill",
    receiptUrl: null,
    isLocked: true,
    createdAt: "2025-01-13T11:15:00Z",
  },
]