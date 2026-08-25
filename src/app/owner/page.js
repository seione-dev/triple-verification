// src/app/owner/page.js
"use client"

import { useState, useEffect } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import TransactionList from "../components/TransactionList"

export default function OwnerDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [transactions, setTransactions]   = useState([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState(null)
  const [showArchived, setShowArchived]   = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    if (status === "authenticated")  fetchTransactions()
  }, [status, showArchived])

  if (status === "authenticated" && session?.user?.role !== "owner") {
    router.push("/login")
    return null
  }

  async function fetchTransactions() {
    try {
      setLoading(true)
      const url = showArchived
        ? "/api/transactions?role=owner&showArchived=true"
        : "/api/transactions?role=owner"
      const response = await fetch(url)
      if (!response.ok) throw new Error("Failed to fetch")
      const data = await response.json()
      setTransactions(data)
    } catch (err) {
      setError("Could not load transactions.")
    } finally {
      setLoading(false)
    }
  }

  function handleArchive(updatedTransaction) {
    setTransactions(prev =>
      prev.filter(t => t.id !== updatedTransaction.id)
    )
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    )
  }

  const totalRevenue = transactions.reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Triple Verification System
            </h1>
            <p className="text-sm text-gray-500">Owner Portal</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{session?.user?.name}</span>
            <span className="bg-purple-100 text-purple-800 text-xs font-medium px-3 py-1 rounded-full">
              Owner
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SummaryCard label="Total transactions" value={transactions.length} />
          <SummaryCard label="Locked records"     value={transactions.filter(t => t.isLocked).length} />
          <SummaryCard label="Total revenue"      value={`₱${totalRevenue.toLocaleString()}`} />
        </div>

        {/* Archive toggle */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">
            {showArchived ? "Archived Transactions" : "Active Transactions"}
          </h2>
          <button
            onClick={() => setShowArchived(prev => !prev)}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600"
          >
            {showArchived ? "Show active" : "Show archived"}
          </button>
        </div>

        {loading && (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-sm text-gray-400">Loading...</p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        {!loading && !error && (
          <TransactionList
            transactions={transactions}
            role="owner"
            onArchive={handleArchive}
          />
        )}

      </main>
    </div>
  )
}

function SummaryCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-xl font-semibold text-gray-900">{value}</p>
    </div>
  )
}