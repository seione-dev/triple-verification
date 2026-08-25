// src/app/renter/page.js
"use client"

import { useState, useEffect } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import TransactionList from "../components/TransactionList"
import InventoryList   from "../components/InventoryList"

export default function RenterDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [transactions, setTransactions]       = useState([])
  const [items, setItems]                     = useState([])
  const [showArchivedTxn, setShowArchivedTxn] = useState(false)
  const [showArchivedInv, setShowArchivedInv] = useState(false)
  const [loading, setLoading]                 = useState(true)
  const [error, setError]                     = useState(null)

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login")
    if (status === "authenticated")  fetchAll()
  }, [status, showArchivedTxn, showArchivedInv])

  if (status === "authenticated" && session?.user?.role !== "renter") {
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
      const renterName = session?.user?.name ?? ""

      const [txnRes, invRes] = await Promise.all([
        fetch(`/api/transactions?role=renter&renterName=${encodeURIComponent(renterName)}&showArchived=${showArchivedTxn}`),
        fetch(`/api/inventory?role=renter&renterName=${encodeURIComponent(renterName)}&showArchived=${showArchivedInv}`),
      ])

      if (!txnRes.ok || !invRes.ok) throw new Error("Failed to fetch")

      const [txnData, invData] = await Promise.all([
        txnRes.json(),
        invRes.json(),
      ])

      setTransactions(txnData)
      setItems(invData)

    } catch (err) {
      setError("Could not load your data.")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleArchiveTxn(updatedTxn) {
    setTransactions(prev => prev.filter(t => t.id !== updatedTxn.id))
  }

  function handleArchiveInv(updatedItem) {
    setItems(prev => prev.filter(i => i.id !== updatedItem.id))
  }

  const totalPaid = transactions.reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Triple Verification System
            </h1>
            <p className="text-sm text-gray-500">Renter Portal</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{session?.user?.name}</span>
            <span className="bg-green-100 text-green-800 text-xs font-medium px-3 py-1 rounded-full">
              Renter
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

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-3">
            My Account
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <InfoField label="Name"       value={session?.user?.name ?? ""} />
            <InfoField label="Total paid" value={`₱${totalPaid.toLocaleString()}`} />
            <InfoField label="Payments"   value={transactions.length} />
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-sm text-gray-400">Loading your data...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Transactions */}
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-800">
                {showArchivedTxn ? "Archived Payments" : "My Payment History"}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded">
                  Read only
                </span>
                <button
                  onClick={() => setShowArchivedTxn(prev => !prev)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600"
                >
                  {showArchivedTxn ? "Show active" : "Show archived"}
                </button>
              </div>
            </div>
            <TransactionList
              transactions={transactions}
              role="renter"
              onArchive={handleArchiveTxn}
            />

            {/* Inventory */}
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-800">
                {showArchivedInv ? "Archived Items" : "My Borrowed Items"}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded">
                  Read only
                </span>
                <button
                  onClick={() => setShowArchivedInv(prev => !prev)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-gray-600"
                >
                  {showArchivedInv ? "Show active" : "Show archived"}
                </button>
              </div>
            </div>
            <InventoryList
              items={items}
              role="renter"
              onStatusUpdate={() => {}}
              onArchive={handleArchiveInv}
            />
          </>
        )}

      </main>
    </div>
  )
}

function InfoField({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-800">{value}</p>
    </div>
  )
}