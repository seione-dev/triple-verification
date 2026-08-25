// src/app/components/TransactionList.js
"use client"

import { useState } from "react"

export default function TransactionList({ transactions, role, onArchive }) {

  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <p className="text-gray-400 text-sm">No transactions recorded yet.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">Transactions</h2>
          <span className="text-xs text-gray-400">
            {transactions.length} record{transactions.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <TableHeader>Renter</TableHeader>
              <TableHeader>Room</TableHeader>
              <TableHeader>Amount</TableHeader>
              <TableHeader>Type</TableHeader>
              <TableHeader>Date</TableHeader>
              <TableHeader>Description</TableHeader>
              <TableHeader>Receipt</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>{role === "owner" || role === "renter" ? "Action" : ""}</TableHeader>
            </tr>
          </thead>
          <tbody>
            {transactions.map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                role={role}
                onArchive={onArchive}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TransactionRow({ transaction, role, onArchive }) {
  const [archiving, setArchiving] = useState(false)

  // Determine if this transaction is archived from this role's perspective
  const isArchivedForMe = role === "owner"
    ? transaction.archivedByOwner
    : role === "renter"
    ? transaction.archivedByRenter
    : false

  async function handleArchive() {
    try {
      setArchiving(true)
      const response = await fetch(`/api/transactions/${transaction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      })
      if (!response.ok) throw new Error("Failed to archive")
      const updated = await response.json()
      onArchive(updated)
    } catch (err) {
      alert("Failed to archive transaction.")
      console.error(err)
    } finally {
      setArchiving(false)
    }
  }

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
      <td className="px-6 py-3 font-medium text-gray-800">
        {transaction.renterName}
      </td>
      <td className="px-6 py-3 text-gray-600">
        {transaction.roomNumber}
      </td>
      <td className="px-6 py-3 font-medium text-gray-800">
        ₱{transaction.amount.toLocaleString()}
      </td>
      <td className="px-6 py-3">
        <PaymentTypeBadge type={transaction.paymentType} />
      </td>
      <td className="px-6 py-3 text-gray-600">
        {formatDate(transaction.date)}
      </td>
      <td className="px-6 py-3 text-gray-500 max-w-xs truncate">
        {transaction.description || "—"}
      </td>
      <td className="px-6 py-3">
        {transaction.receiptUrl ? (
          <a
            href={transaction.receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline font-medium"
          >
            View receipt
          </a>
        ) : (
          <span className="text-xs text-gray-400">No receipt</span>
        )}
      </td>
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          {transaction.isLocked && (
            <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full border border-green-200">
              Locked
            </span>
          )}
          {isArchivedForMe && (
            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-500 text-xs font-medium px-2 py-0.5 rounded-full border border-gray-200">
              Archived
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-3 text-right">
        {(role === "owner" || role === "renter") && (
          <button
            onClick={handleArchive}
            disabled={archiving}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
          >
            {archiving ? "..." : isArchivedForMe ? "Unarchive" : "Archive"}
          </button>
        )}
      </td>
    </tr>
  )
}

function PaymentTypeBadge({ type }) {
  const styles = {
    "Cash":          "bg-gray-100 text-gray-700",
    "GCash":         "bg-blue-50 text-blue-700",
    "Bank Transfer": "bg-purple-50 text-purple-700",
    "Maya":          "bg-green-50 text-green-700",
  }
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${styles[type] || "bg-gray-100 text-gray-700"}`}>
      {type}
    </span>
  )
}

function TableHeader({ children }) {
  return (
    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
      {children}
    </th>
  )
}

function formatDate(dateString) {
  if (!dateString) return "—"
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}