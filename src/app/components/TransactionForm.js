// src/app/components/TransactionForm.js
"use client"

import { useState } from "react"

const EMPTY_FORM = {
  renterName:  "",
  roomNumber:  "",
  amount:      "",
  paymentType: "Cash",
  date:        "",
  description: "",
}

export default function TransactionForm({ onSubmit }) {
  const [formData, setFormData]       = useState(EMPTY_FORM)
  const [receiptFile, setReceiptFile] = useState(null)
  const [preview, setPreview]         = useState(null)
  const [uploading, setUploading]     = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  function handleFileChange(event) {
    const file = event.target.files[0]
    if (!file) return

    // Validate type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if (!allowedTypes.includes(file.type)) {
      alert("Only image files are allowed.")
      return
    }

    // Validate size — 5MB max
    if (file.size > 5 * 1024 * 1024) {
      alert("File must be under 5MB.")
      return
    }

    setReceiptFile(file)

    // Show image preview
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target.result)
    reader.readAsDataURL(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!formData.renterName || !formData.amount || !formData.date) {
      alert("Please fill in all required fields.")
      return
    }

    // Receipt is required — no proof, no transaction
    if (!receiptFile) {
      alert("A receipt image is required. Please upload proof of payment.")
      return
    }

    try {
      setUploading(true)

      // Step 1 — Upload the receipt image first
      const uploadData = new FormData()
      uploadData.append("receipt", receiptFile)

      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      })

      if (!uploadResponse.ok) {
        const err = await uploadResponse.json()
        throw new Error(err.error || "Upload failed")
      }

      const { url: receiptUrl } = await uploadResponse.json()

      // Step 2 — Build the transaction with the receipt URL
      const newTransaction = {
        renterName:  formData.renterName,
        roomNumber:  formData.roomNumber,
        amount:      parseFloat(formData.amount),
        paymentType: formData.paymentType,
        date:        formData.date,
        description: formData.description,
        receiptUrl,        // ← now has real image URL
        isLocked:    true,
      }

      // Step 3 — Submit to parent
      await onSubmit(newTransaction)

      // Reset form
      setFormData(EMPTY_FORM)
      setReceiptFile(null)
      setPreview(null)

    } catch (err) {
      alert("Error: " + err.message)
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-800">
          Record New Payment
        </h2>
        <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md">
          Locked on submission
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Renter name"
            name="renterName"
            type="text"
            placeholder="e.g. Maria Santos"
            value={formData.renterName}
            onChange={handleChange}
            required
          />
          <FormField
            label="Room number"
            name="roomNumber"
            type="text"
            placeholder="e.g. Room 201"
            value={formData.roomNumber}
            onChange={handleChange}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Amount (₱)"
            name="amount"
            type="number"
            placeholder="e.g. 5000"
            value={formData.amount}
            onChange={handleChange}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment type
            </label>
            <select
              name="paymentType"
              value={formData.paymentType}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Cash">Cash</option>
              <option value="GCash">GCash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Maya">Maya</option>
            </select>
          </div>
        </div>

        <FormField
          label="Payment date"
          name="date"
          type="date"
          value={formData.date}
          onChange={handleChange}
          required
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="e.g. January rent payment"
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {/* Receipt upload — required */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Receipt image <span className="text-red-500">*</span>
            <span className="text-xs text-gray-400 ml-1">(required proof of payment)</span>
          </label>

          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />

          {/* Image preview */}
          {preview && (
            <div className="mt-3">
              <img
                src={preview}
                alt="Receipt preview"
                className="max-h-48 rounded-lg border border-gray-200 object-contain"
              />
              <p className="text-xs text-green-600 mt-1">
                Receipt ready to upload
              </p>
            </div>
          )}

          {/* No receipt warning */}
          {!receiptFile && (
            <p className="text-xs text-amber-600 mt-1">
              You must upload a receipt before submitting.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={uploading || !receiptFile}
          className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? "Uploading receipt..." : "Record and Lock Transaction"}
        </button>

      </form>
    </div>
  )
}

function FormField({ label, name, type, placeholder, value, onChange, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  )
}