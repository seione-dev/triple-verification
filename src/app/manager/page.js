// src/app/manager/page.js
"use client"

import { useState, useEffect } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import TransactionForm from "../components/TransactionForm"
import TransactionList from "../components/TransactionList"
import InventoryForm   from "../components/InventoryForm"
import InventoryList   from "../components/InventoryList"

export default function ManagerDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [transactions, setTransactions]         = useState([])
  const [items, setItems]                       = useState([])
  const [showTxnForm, setShowTxnForm]           = useState(false)
  const [showInvForm, setShowInvForm]           = useState(false)
  const [showArchivedTxn, setShowArchivedTxn]   = useState(false)
  const [showArchivedInv, setShowArchivedInv]   = useState(false)
  const [loading, setLoading]                   = useState(true)
  const [error, setError]                       = useState(null)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    if (status === "authenticated")  fetchAll()
  }, [status, showArchivedTxn, showArchivedInv])

  if (status === "authenticated" && session?.user?.role !== "manager") {
    router.push("/login")
    return null
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    )
  }

  async function fetchAll() {
    try {
      setLoading(true)
      const [txnRes, invRes] = await Promise.all([
        fetch(`/api/transactions?role=manager&showArchived=${showArchivedTxn}`),
        fetch(`/api/inventory?role=manager&showArchived=${showArchivedInv}`),
      ])
      if (!txnRes.ok || !invRes.ok) throw new Error("Failed to fetch")
      const [txnData, invData] = await Promise.all([
        txnRes.json(),
        invRes.json(),
      ])
      setTransactions(txnData)
      setItems(invData)
    } catch (err) {
      setError("Could not load data.")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleNewTransaction(newTransaction) {
    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newTransaction, role: "manager" }),
      })
      if (!response.ok) throw new Error("Failed to save")
      const saved = await response.json()
      setTransactions(prev => [saved, ...prev])
      setShowTxnForm(false)
    } catch (err) {
      alert("Failed to save transaction.")
      console.error(err)
    }
  }

  async function handleNewItem(newItem) {
    const response = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    })
    if (!response.ok) throw new Error("Failed to save")
    const saved = await response.json()
    setItems(prev => [saved, ...prev])
    setShowInvForm(false)
  }

  function handleStatusUpdate(updatedItem) {
    setItems(prev =>
      prev.map(item => item.id === updatedItem.id ? updatedItem : item)
    )
  }

  function handleArchiveTxn(updatedTxn) {
    setTransactions(prev => prev.filter(t => t.id !== updatedTxn.id))
  }

  function handleArchiveInv(updatedItem) {
    setItems(prev => prev.filter(i => i.id !== updatedItem.id))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Triple Verification System
            </h1>
            <p className="text-sm text-gray-500">Manager Portal</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{session?.user?.name}</span>
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-3 py-1 rounded-full">
              Manager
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

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard label="Transactions"   value={transactions.length} />
          <SummaryCard label="Locked records" value={transactions.filter(t => t.isLocked).length} />
          <SummaryCard label="Items out"      value={items.filter(i => i.status === "Borrowed").length} />
          <SummaryCard label="Items returned" value={items.filter(i => i.status === "Returned").length} />
        </div>

        {/* Transactions section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-800">
              {showArchivedTxn ? "Archived Transactions" : "Transactions"}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowArchivedTxn(prev => !prev)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600"
              >
                {showArchivedTxn ? "Show active" : "Show archived"}
              </button>
              {!showArchivedTxn && (
                <button
                  onClick={() => setShowTxnForm(prev => !prev)}
                  className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {showTxnForm ? "Cancel" : "+ New Transaction"}
                </button>
              )}
            </div>
          </div>
          {showTxnForm && !showArchivedTxn && (
            <TransactionForm onSubmit={handleNewTransaction} />
          )}
          {!loading && !error && (
            <TransactionList
              transactions={transactions}
              role="manager"
              onArchive={handleArchiveTxn}
            />
          )}
        </section>

        {/* Inventory section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-800">
              {showArchivedInv ? "Archived Items" : "Inventory"}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowArchivedInv(prev => !prev)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600"
              >
                {showArchivedInv ? "Show active" : "Show archived"}
              </button>
              {!showArchivedInv && (
                <button
                  onClick={() => setShowInvForm(prev => !prev)}
                  className="bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  {showInvForm ? "Cancel" : "+ Assign Item"}
                </button>
              )}
            </div>
          </div>
          {showInvForm && !showArchivedInv && (
            <InventoryForm onSubmit={handleNewItem} />
          )}
          {!loading && !error && (
            <InventoryList
              items={items}
              role="manager"
              onStatusUpdate={handleStatusUpdate}
              onArchive={handleArchiveInv}
            />
          )}
        </section>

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