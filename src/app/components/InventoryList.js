// src/app/components/InventoryList.js
"use client"

import { useState } from "react"

export default function InventoryList({ items, role, onStatusUpdate, onArchive }) {

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <p className="text-gray-400 text-sm">No items found.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">
            Inventory Items
          </h2>
          <span className="text-xs text-gray-400">
            {items.length} item{items.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <TableHeader>Item</TableHeader>
              <TableHeader>Room</TableHeader>
              <TableHeader>Renter</TableHeader>
              <TableHeader>Description</TableHeader>
              <TableHeader>Assigned</TableHeader>
              <TableHeader>Returned</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>Actions</TableHeader>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <InventoryRow
                key={item.id}
                item={item}
                role={role}
                onStatusUpdate={onStatusUpdate}
                onArchive={onArchive}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function InventoryRow({ item, role, onStatusUpdate, onArchive }) {
  const [updating, setUpdating]   = useState(false)
  const [archiving, setArchiving] = useState(false)

  const isArchivedForMe = role === "manager"
    ? item.archivedByManager
    : role === "renter"
    ? item.archivedByRenter
    : false

  async function handleToggleStatus() {
    const newStatus = item.status === "Borrowed" ? "Returned" : "Borrowed"
    try {
      setUpdating(true)
      const response = await fetch(`/api/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateStatus",
          status: newStatus,
          role:   "manager",
        }),
      })
      if (!response.ok) throw new Error("Failed to update")
      const updated = await response.json()
      onStatusUpdate(updated)
    } catch (err) {
      alert("Failed to update status.")
      console.error(err)
    } finally {
      setUpdating(false)
    }
  }

  async function handleArchive() {
    try {
      setArchiving(true)
      const response = await fetch(`/api/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "archive",
          role,
        }),
      })
      if (!response.ok) throw new Error("Failed to archive")
      const updated = await response.json()
      onArchive(updated)
    } catch (err) {
      alert("Failed to archive item.")
      console.error(err)
    } finally {
      setArchiving(false)
    }
  }

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
      <td className="px-6 py-3 font-medium text-gray-800">
        {item.name}
      </td>
      <td className="px-6 py-3 text-gray-600">
        {item.roomNumber}
      </td>
      <td className="px-6 py-3 text-gray-600">
        {item.renterName}
      </td>
      <td className="px-6 py-3 text-gray-500 max-w-xs truncate">
        {item.description || "—"}
      </td>
      <td className="px-6 py-3 text-gray-600">
        {formatDate(item.assignedAt)}
      </td>
      <td className="px-6 py-3 text-gray-600">
        {item.returnedAt ? formatDate(item.returnedAt) : "—"}
      </td>
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          <StatusBadge status={item.status} />
          {isArchivedForMe && (
            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-500 text-xs font-medium px-2 py-0.5 rounded-full border border-gray-200">
              Archived
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          {/* Status toggle — manager only, non-archived items */}
          {role === "manager" && !isArchivedForMe && (
            <button
              onClick={handleToggleStatus}
              disabled={updating}
              className="text-xs font-medium px-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              {updating
                ? "..."
                : item.status === "Borrowed"
                ? "Mark returned"
                : "Mark borrowed"}
            </button>
          )}
          {/* Archive button — manager and renter, returned items only */}
          {(role === "manager" || role === "renter") && item.status === "Returned" && (
            <button
              onClick={handleArchive}
              disabled={archiving}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
            >
              {archiving ? "..." : isArchivedForMe ? "Unarchive" : "Archive"}
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

function StatusBadge({ status }) {
  const styles = {
    "Borrowed": "bg-amber-50 text-amber-700 border-amber-200",
    "Returned": "bg-green-50 text-green-700 border-green-200",
  }
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${styles[status] || "bg-gray-100 text-gray-700"}`}>
      {status}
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
  return new Date(dateString).toLocaleDateString("en-PH", {
    year:  "numeric",
    month: "short",
    day:   "numeric",
  })
}