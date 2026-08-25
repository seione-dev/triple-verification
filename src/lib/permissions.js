// src/lib/permissions.js
// Single source of truth for what each role can do
// Used by both UI components and API routes

export const ROLES = {
  OWNER:   "owner",
  MANAGER: "manager",
  RENTER:  "renter",
}

export const permissions = {
  // Can this role view all transactions?
  canViewAllTransactions: (role) => {
    return role === ROLES.OWNER || role === ROLES.MANAGER
  },

  // Can this role create transactions?
  canCreateTransaction: (role) => {
    return role === ROLES.MANAGER
  },

  // Can this role delete transactions?
  canDeleteTransaction: (role) => {
    return role === ROLES.OWNER
  },

  // Can this role view receipts?
  canViewReceipts: (role) => {
    return true // all roles can view receipts
  },
}