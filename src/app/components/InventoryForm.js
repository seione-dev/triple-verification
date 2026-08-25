// src/app/components/InventoryForm.js
// Used by Manager to assign a new item to a room

"use client"

import { useState } from "react"

const EMPTY_FORM = {
  name:        "",
  description: "",
  roomNumber:  "",
  renterName:  "",
}

export default function InventoryForm({ onSubmit }) {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!formData.name || !formData.roomNumber || !formData.renterName) {
      alert("Item name, room number, and renter name are required.")
      return
    }

    try {
      setSaving(true)
      await onSubmit({ ...formData, role: "manager" })
      setFormData(EMPTY_FORM)
    } catch (err) {
      alert("Failed to add item.")
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-base font-semibold text-gray-800 mb-5">
        Assign New Item
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Item name"
            name="name"
            placeholder="e.g. Electric fan"
            value={formData.name}
            onChange={handleChange}
            required
          />
          <FormField
            label="Room number"
            name="roomNumber"
            placeholder="e.g. Room 201"
            value={formData.roomNumber}
            onChange={handleChange}
            required
          />
        </div>

        <FormField
          label="Renter name"
          name="renterName"
          placeholder="e.g. Maria Santos"
          value={formData.renterName}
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
            placeholder="Optional notes about the item"
            rows={2}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Assign Item to Room"}
        </button>

      </form>
    </div>
  )
}

function FormField({ label, name, placeholder, value, onChange, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type="text"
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