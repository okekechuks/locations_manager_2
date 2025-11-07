"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { PlusCircle, Loader2 } from "lucide-react"
import { lgasByState, nigerianStates } from "@/lib/locations-data"

interface AddLocationProps {
  onAddLocation: (location: any) => void
  onAddSuccess: () => void
  customFields: any[]
}

export default function AddLocation({ onAddLocation, onAddSuccess, customFields = [] }: AddLocationProps) {
  const initialState = {
    companyName: "",
    address: "",
    email: "",
    phone: "",
    state: "",
    lga: "",
    ownerName: "",
    partnerType: "",
  }

  const [formData, setFormData] = useState(initialState)
  const [isLoading, setIsLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" })
  const [showWarning, setShowWarning] = useState(false)
  const [pendingLocation, setPendingLocation] = useState<any>(null)

  // Ensure formData has keys for any configured custom fields
  useEffect(() => {
    if (!customFields || customFields.length === 0) return
    setFormData((prev) => {
      const next = { ...prev }
      customFields.forEach((f) => {
        if (!(f.name in next)) next[f.name] = ""
      })
      return next
    })
  }, [customFields])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    if (name === "state") {
      setFormData((prev) => ({ ...prev, [name]: value, lga: "" }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  const finalizeSubmit = async (locationData: any) => {
    setIsLoading(true)
    setStatusMessage({ type: "", text: "" })
    await new Promise((res) => setTimeout(res, 300))
    try {
      onAddLocation(locationData)
      setFormData(initialState)
      setPendingLocation(null)
      onAddSuccess()
    } catch (error) {
      console.error(error)
      setStatusMessage({ type: "error", text: "Failed to add location." })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const id = crypto.randomUUID()
    const locationData = { ...formData, id, createdAt: new Date().toISOString() }

    const baseFields = [
      { key: "companyName", label: "Company Name" },
      { key: "ownerName", label: "Owner Name" },
      { key: "address", label: "Address" },
      { key: "state", label: "State" },
      { key: "lga", label: "LGA" },
      { key: "partnerType", label: "Partner Type" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
    ]

    const customFieldChecks = (customFields || []).map((f) => ({ key: f.name, label: f.label || f.name }))
    const allChecks = [...baseFields, ...customFieldChecks]

    const missing = allChecks
      .filter((f) => {
        const val = locationData[f.key]
        return val === undefined || val === null || String(val).trim() === ""
      })
      .map((f) => f.label)

    if (missing.length > 0) {
      setPendingLocation(locationData)
      setStatusMessage({ type: "", text: "" })
      setShowWarning(true)
      return
    }

    finalizeSubmit(locationData)
  }

  const StatusDisplay = () => {
    if (!statusMessage.text) return null
    const isError = statusMessage.type === "error"
    const bgColor = isError ? "bg-red-100 border-red-400" : "bg-green-100 border-green-400"
    const textColor = isError ? "text-red-700" : "text-green-700"
    return <div className={`p-3 border rounded-lg mb-4 ${bgColor} ${textColor}`}>{statusMessage.text}</div>
  }

  const inputClasses =
    "w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition duration-150"

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
        <PlusCircle className="w-6 h-6 mr-2 text-blue-500" /> Add New Company Location
      </h2>
      <StatusDisplay />
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-xl shadow-lg border border-gray-100">
        <div>
          <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">
            Company Name <span className="text-red-500">*</span>
          </label>
          <input
            id="companyName"
            type="text"
            name="companyName"
            value={formData.companyName}
            onChange={handleChange}
            className={inputClasses}
            placeholder="e.g., Acme Inc. Lagos"
          />
        </div>

        <div>
          <label htmlFor="ownerName" className="block text-sm font-medium text-gray-700 mb-1">
            Owner Name <span className="text-red-500">*</span>
          </label>
          <input
            id="ownerName"
            type="text"
            name="ownerName"
            value={formData.ownerName}
            onChange={handleChange}
            className={inputClasses}
            placeholder="e.g., John Doe"
          />
        </div>

        <div>
          <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
            Address (Street/City) <span className="text-red-500">*</span>
          </label>
          <input
            id="address"
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            className={inputClasses}
            placeholder="e.g., 123 Main St, Ikeja"
          />
        </div>

        <div>
          <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">
            State <span className="text-red-500">*</span>
          </label>
          <select id="state" name="state" value={formData.state} onChange={handleChange} className={inputClasses}>
            <option value="" disabled>
              Select a state...
            </option>
            {nigerianStates.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="lga" className="block text-sm font-medium text-gray-700 mb-1">
            Local Government (LGA) <span className="text-red-500">*</span>
          </label>
          {formData.state ? (
            lgasByState[formData.state as keyof typeof lgasByState] &&
            lgasByState[formData.state as keyof typeof lgasByState].length > 0 ? (
              <select id="lga" name="lga" value={formData.lga} onChange={handleChange} className={inputClasses}>
                <option value="" disabled>
                  Select an LGA...
                </option>
                {lgasByState[formData.state as keyof typeof lgasByState].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            ) : (
              <select id="lga" name="lga" disabled className={inputClasses}>
                <option>No predefined LGAs for this state</option>
              </select>
            )
          ) : (
            <select id="lga" name="lga" disabled className={inputClasses}>
              <option>Select a state first</option>
            </select>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Partner Type <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-6 mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="radio"
                name="partnerType"
                value="FSR"
                checked={formData.partnerType === "FSR"}
                onChange={handleChange}
              />
              <span className="text-sm font-medium text-gray-700">FSR</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="radio"
                name="partnerType"
                value="SLOT"
                checked={formData.partnerType === "SLOT"}
                onChange={handleChange}
              />
              <span className="text-sm font-medium text-gray-700">SLOT</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="radio"
                name="partnerType"
                value="Independent Agent"
                checked={formData.partnerType === "Independent Agent"}
                onChange={handleChange}
              />
              <span className="text-sm font-medium text-gray-700">Independent Agent</span>
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={inputClasses}
            placeholder="e.g., info@acme.com"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number
          </label>
          <input
            id="phone"
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className={inputClasses}
            placeholder="e.g., 0801 234 5678"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <PlusCircle className="w-5 h-5 mr-2" />}
          {isLoading ? "Saving Company..." : "Save Company"}
        </button>
      </form>

      {/* Warning modal for missing fields */}
      {showWarning && pendingLocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-30" onClick={() => setShowWarning(false)}></div>
          <div className="relative bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <h3 className="text-lg font-semibold">Incomplete fields detected</h3>
            <p className="mt-2 text-sm text-gray-600">Some fields are empty. Do you want to proceed anyway?</p>
            <div className="mt-3 text-sm text-gray-700">
              <strong>Missing fields:</strong>
              <ul className="list-disc ml-6 mt-2 text-gray-700">
                {(() => {
                  const baseFields = [
                    "Company Name",
                    "Owner Name",
                    "Address",
                    "State",
                    "LGA",
                    "Partner Type",
                    "Email",
                    "Phone",
                  ]
                  const customLabels = (customFields || []).map((f) => f.label || f.name)
                  const allLabels = [...baseFields, ...customLabels]
                  const missing = allLabels.filter((label, idx) => {
                    const key =
                      idx < baseFields.length
                        ? ["companyName", "ownerName", "address", "state", "lga", "partnerType", "email", "phone"][idx]
                        : customFields[idx - baseFields.length].name
                    const v = pendingLocation[key]
                    return v === undefined || v === null || String(v).trim() === ""
                  })
                  return missing.map((m) => <li key={m}>{m}</li>)
                })()}
              </ul>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowWarning(false)
                  setPendingLocation(null)
                }}
                className="px-4 py-2 bg-gray-200 rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowWarning(false)
                  if (pendingLocation) finalizeSubmit(pendingLocation)
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
