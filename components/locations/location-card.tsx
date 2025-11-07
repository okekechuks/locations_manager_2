"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Briefcase } from "lucide-react"
import { lgasByState, nigerianStates } from "@/lib/locations-data"

interface Location {
  id: string
  companyName: string
  ownerName: string
  address: string
  state: string
  lga: string
  email: string
  phone: string
  partnerType: string
  createdAt: string
  [key: string]: any
}

interface LocationCardProps {
  loc: Location
  onDeleteLocation: (id: string) => void
  onUpdateLocation: (location: Location) => void
  customFields: any[]
  style?: React.CSSProperties
}

export default function LocationCard({
  loc,
  onDeleteLocation,
  onUpdateLocation,
  customFields = [],
  style = {},
}: LocationCardProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({ ...loc } as Location)
  const [copyStatus, setCopyStatus] = useState("")

  useEffect(() => setEditData({ ...loc }), [loc])

  const handleEditChange = (e: any) => {
    const { name, value } = e.target
    setEditData((prev: any) => ({ ...prev, [name]: value }))
  }

  const saveEdit = () => {
    onUpdateLocation && onUpdateLocation(editData)
    setIsEditing(false)
  }

  const cancelEdit = () => {
    setEditData({ ...loc })
    setIsEditing(false)
  }

  return (
    <div
      style={style}
      className="bg-white p-5 border border-gray-200 rounded-xl shadow-md hover:shadow-lg transform transition duration-300 ease-out hover:scale-105"
    >
      {isEditing ? (
        <div>
          <div className="grid grid-cols-1 gap-3">
            <input
              name="companyName"
              value={editData.companyName || ""}
              onChange={handleEditChange}
              className="p-2 border rounded"
              placeholder="Company Name"
            />
            <input
              name="ownerName"
              value={editData.ownerName || ""}
              onChange={handleEditChange}
              className="p-2 border rounded"
              placeholder="Owner Name"
            />
            <input
              name="address"
              value={editData.address || ""}
              onChange={handleEditChange}
              className="p-2 border rounded"
              placeholder="Address"
            />
            <select
              name="state"
              value={editData.state || ""}
              onChange={(e) => {
                handleEditChange(e)
                setEditData((prev: any) => ({ ...prev, lga: "" }))
              }}
              className="p-2 border rounded"
            >
              <option value="">Select state</option>
              {nigerianStates.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {editData.state ? (
              lgasByState[editData.state as keyof typeof lgasByState] &&
              lgasByState[editData.state as keyof typeof lgasByState].length > 0 ? (
                <select
                  name="lga"
                  value={editData.lga || ""}
                  onChange={handleEditChange}
                  className="p-2 border rounded"
                >
                  <option value="">Select LGA</option>
                  {lgasByState[editData.state as keyof typeof lgasByState].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name="lga"
                  value={editData.lga || ""}
                  onChange={handleEditChange}
                  className="p-2 border rounded"
                  placeholder="LGA"
                />
              )
            ) : (
              <select disabled className="p-2 border rounded">
                <option>Select state first</option>
              </select>
            )}

            <input
              name="email"
              value={editData.email || ""}
              onChange={handleEditChange}
              className="p-2 border rounded"
              placeholder="Email"
            />
            <input
              name="phone"
              value={editData.phone || ""}
              onChange={handleEditChange}
              className="p-2 border rounded"
              placeholder="Phone"
            />

            <div className="flex gap-2">
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="partnerType"
                  value="FSR"
                  checked={(editData.partnerType || "") === "FSR"}
                  onChange={handleEditChange}
                />
                <span>FSR</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="partnerType"
                  value="SLOT"
                  checked={(editData.partnerType || "") === "SLOT"}
                  onChange={handleEditChange}
                />
                <span>SLOT</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="partnerType"
                  value="Independent Agent"
                  checked={(editData.partnerType || "") === "Independent Agent"}
                  onChange={handleEditChange}
                />
                <span>Independent Agent</span>
              </label>
            </div>

            {customFields &&
              customFields.length > 0 &&
              customFields.map((f) =>
                f.type === "select" ? (
                  <select
                    key={f.name}
                    name={f.name}
                    value={editData[f.name] || ""}
                    onChange={handleEditChange}
                    className="p-2 border rounded"
                  >
                    <option value="">Select {f.label}</option>
                    {(f.options || []).map((opt: string) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    key={f.name}
                    name={f.name}
                    value={editData[f.name] || ""}
                    onChange={handleEditChange}
                    className="p-2 border rounded"
                    placeholder={f.label}
                  />
                ),
              )}

            <div className="flex mt-2 gap-2">
              <button type="button" onClick={saveEdit} className="px-3 py-1 bg-green-600 text-white rounded">
                Save
              </button>
              <button type="button" onClick={cancelEdit} className="px-3 py-1 bg-gray-200 rounded">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Delete this location?")) onDeleteLocation(loc.id)
                }}
                className="ml-auto px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between flex-wrap">
              <h4 className="text-xl font-semibold text-blue-600 truncate mr-4">{loc.companyName}</h4>
              <span
                className={`flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full mt-1 sm:mt-0 ${
                  loc.partnerType === "FSR"
                    ? "bg-green-100 text-green-800"
                    : loc.partnerType === "SLOT"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-yellow-100 text-yellow-800"
                }`}
              >
                <Briefcase className="w-3 h-3 mr-1" />
                {loc.partnerType}
              </span>
            </div>

            <p className="text-sm text-gray-700 mt-2 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">Owner:</span>
              <span className="truncate">{loc.ownerName || "—"}</span>
            </p>
            <p className="text-sm text-gray-700 mt-1 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">Address:</span>
              <span className="truncate">{loc.address || "—"}</span>
            </p>
            <p className="text-sm text-gray-700 mt-1 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">State:</span>
              <span className="truncate">{loc.state || "—"}</span>
            </p>
            <p className="text-sm text-gray-700 mt-1 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">LGA:</span>
              <span className="truncate">{loc.lga || "—"}</span>
            </p>
            <p className="text-sm text-gray-600 mt-1 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">Email:</span>
              <span className="truncate">{loc.email || "—"}</span>
            </p>
            <p className="text-sm text-gray-600 mt-1 flex items-center">
              <span className="font-medium text-gray-900 w-24 flex-shrink-0">Phone:</span>
              <span className="truncate">{loc.phone || "—"}</span>
            </p>

            {customFields &&
              customFields.length > 0 &&
              customFields.map((field) => (
                <p key={field.name} className="text-sm text-gray-600 mt-1 flex items-center">
                  <span className="font-medium text-gray-900 w-24 flex-shrink-0">{field.label || field.name}:</span>
                  <span className="truncate">
                    {loc[field.name] !== undefined && loc[field.name] !== null ? String(loc[field.name]) : "—"}
                  </span>
                </p>
              ))}
          </div>

          <div className="ml-4 flex flex-col gap-2">
            <button
              onClick={() => setIsEditing(true)}
              className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            >
              Edit
            </button>
            <button
              onClick={async () => {
                const text = `Company: ${loc.companyName || ""}\nOwner: ${loc.ownerName || ""}\nPhone: ${loc.phone || ""}\nAddress: ${loc.address || ""}`
                try {
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text)
                  } else {
                    // fallback
                    const ta = document.createElement("textarea")
                    ta.value = text
                    ta.style.position = "fixed"
                    ta.style.left = "-9999px"
                    document.body.appendChild(ta)
                    ta.select()
                    document.execCommand("copy")
                    document.body.removeChild(ta)
                  }
                  setCopyStatus("Copied")
                  setTimeout(() => setCopyStatus(""), 2000)
                } catch (err) {
                  console.error("Copy failed", err)
                  setCopyStatus("Failed")
                  setTimeout(() => setCopyStatus(""), 2000)
                }
              }}
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 transition flex items-center justify-center"
            >
              {copyStatus === "" ? "Copy" : copyStatus}
            </button>
            <button
              onClick={() => onDeleteLocation(loc.id)}
              className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
