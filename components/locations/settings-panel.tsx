"use client"

import type React from "react"

import { useState } from "react"
import { Settings, Save, FileUp, AlertCircle } from "lucide-react"

type Location = Record<string, any>

interface CustomField {
  name: string
  label?: string
  type: string
  options?: string[]
}

interface SettingsPanelProps {
  locations: Location[]
  setLocations: (locations: Location[]) => void
  customFields: CustomField[]
  setCustomFields: (fields: CustomField[]) => void
}

export default function SettingsPanel({ locations, setLocations, customFields, setCustomFields }: SettingsPanelProps) {
  const [message, setMessage] = useState({ type: "", text: "" })
  const [newFieldLabel, setNewFieldLabel] = useState("")
  const [newFieldType, setNewFieldType] = useState("text")
  const [newFieldOptions, setNewFieldOptions] = useState("")
  const [showColumnMapping, setShowColumnMapping] = useState(false)
  const [pendingExcelData, setPendingExcelData] = useState([] as Array<Record<string, unknown>>)
  // columnMapping maps appFieldKey -> excelColumnName
  const [columnMapping, setColumnMapping] = useState({} as Record<string, string>)

  const parseExcelFile = async (file: File): Promise<Array<Record<string, unknown>>> => {
    try {
      const arrayBuffer = await file.arrayBuffer()
      // Dynamic import of xlsx library
      const { read, utils } = (await import("xlsx")) as any
      const workbook = read(arrayBuffer, { type: "array" })
      const worksheet = workbook.Sheets[workbook.SheetNames[0]]
      const jsonData = utils.sheet_to_json(worksheet) as Array<Record<string, unknown>>
      return jsonData
    } catch (error) {
      console.error("Failed to parse Excel file:", error)
      throw new Error("Failed to parse Excel file. Ensure it is a valid .xlsx file.")
    }
  }

  const handleExcelLoadFromFile = (event: any) => {
    setMessage({ type: "", text: "" })
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      setMessage({ type: "error", text: "Please select a valid Excel file (.xlsx or .xls)." })
      event.target.value = ""
      return
    }

    parseExcelFile(file)
      .then((excelData) => {
        if (excelData.length === 0) {
          setMessage({ type: "error", text: "The Excel file is empty." })
          return
        }

        // Try to auto-map columns by header name (case-insensitive, normalized).
        const excelColumns = Object.keys(excelData[0] || {})
        const normalize = (s: string) => (s || "").toString().toLowerCase().replace(/[^a-z0-9]/g, "")

        const baseFieldKeys = [
          "companyName",
          "ownerName",
          "address",
          "state",
          "lga",
          "partnerType",
          "email",
          "phone",
        ]

        // Build a mapping: appField -> excelColumnName, but ignore id and createdAt fields from Excel.
        const mapping: Record<string, string> = {}

        const excelNormToCol: Record<string, string> = {}
        excelColumns.forEach((col) => {
          excelNormToCol[normalize(col)] = col
        })

        // helper to avoid mapping id/createdAt from Excel
        const isIdOrCreated = (n: string) => ["id", "createdat", "created_at", "createdat"] .includes(n)

        // try to match base fields using common header tokens
        const camelToSnake = (s: string) => s.replace(/([A-Z])/g, "_$1").toLowerCase()
        for (let i = 0; i < baseFieldKeys.length; i++) {
          const appField = baseFieldKeys[i]
          const candidates = [appField, camelToSnake(appField), appField.toLowerCase()]
          for (let j = 0; j < candidates.length; j++) {
            const c = candidates[j]
            const norm = (c || "").toString().toLowerCase().replace(/[^a-z0-9]/g, "")
            if (excelNormToCol[norm] && !isIdOrCreated(norm)) {
              mapping[appField] = excelNormToCol[norm]
              break
            }
          }
        }

        // also try to map custom fields by name
        const cf = customFields || []
        for (let k = 0; k < cf.length; k++) {
          const f: any = cf[k]
          const norm = ((f.name || f.label || "") as string).toLowerCase().replace(/[^a-z0-9]/g, "")
          if (norm && excelNormToCol[norm] && !isIdOrCreated(norm)) {
            mapping[f.name] = excelNormToCol[norm]
          }
        }

        // If we found at least the primary field (companyName) auto-apply mapping and import immediately.
        if (mapping.companyName) {
          // apply mapping immediately
          const applyMappingToExcel = (data: Array<Record<string, unknown>>, map: Record<string, string>) => {
            try {
              const mappedData = data.map((row: Record<string, unknown>) => {
                const newRow: Record<string, any> = {
                  id: crypto.randomUUID(),
                  createdAt: new Date().toISOString(),
                }

                Object.entries(map).forEach(([appField, excelCol]) => {
                  // always ignore if mapping targets id/createdAt
                  if (!appField || appField === "id" || appField === "createdAt") return
                  if (excelCol) {
                    const val = (row as any)[String(excelCol)]
                    if (val !== undefined) newRow[appField] = val
                  }
                })

                // Ensure required fields exist
                baseFieldKeys.forEach((key) => {
                  if (!newRow[key]) newRow[key] = ""
                })

                return newRow
              })

              setLocations(mappedData)
              setPendingExcelData([])
              setColumnMapping({})
              setShowColumnMapping(false)
              setMessage({
                type: "success",
                text: `Successfully loaded ${mappedData.length} entries from Excel file.`,
              })
            } catch (error) {
              console.error("Failed to map Excel data:", error)
              setMessage({ type: "error", text: "Failed to process Excel data." })
            }
          }

          applyMappingToExcel(excelData, mapping)
        } else {
          // Not enough confidence to auto-map: show mapping modal
          setPendingExcelData(excelData)
          setColumnMapping({})
          setShowColumnMapping(true)
        }
      })
      .catch((error) => {
        setMessage({ type: "error", text: error.message })
      })

    event.target.value = ""
  }

  const handleConfirmColumnMapping = () => {
    try {
      const baseFieldKeys = ["companyName", "ownerName", "address", "state", "lga", "partnerType", "email", "phone"]
      const mappedData = pendingExcelData.map((row: Record<string, unknown>) => {
        const newRow: Record<string, any> = {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }

          // Map Excel columns to app fields
        // columnMapping is { appFieldKey: excelColName }
        Object.entries(columnMapping).forEach(([appField, excelCol]) => {
          if (excelCol) {
            const val = (row as any)[String(excelCol)]
            if (val !== undefined) newRow[appField] = val
          }
        })

        // Ensure required fields have values
        baseFieldKeys.forEach((key) => {
          if (!newRow[key]) newRow[key] = ""
        })

        return newRow
      })

      setLocations(mappedData)
      setPendingExcelData([])
      setColumnMapping({})
      setShowColumnMapping(false)
      setMessage({
        type: "success",
        text: `Successfully loaded ${mappedData.length} entries from Excel file.`,
      })
    } catch (error) {
      console.error("Failed to map Excel data:", error)
      setMessage({ type: "error", text: "Failed to process Excel data." })
    }
  }

  const handleSaveToFile = () => {
    setMessage({ type: "", text: "" })
    try {
      const dataStr = JSON.stringify(locations, null, 2)
      const dataBlob = new Blob([dataStr], { type: "application/json" })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement("a")
      link.href = url
      link.download = "locations_backup.json"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setMessage({
        type: "success",
        text: `Successfully saved ${locations.length} entries to locations_backup.json`,
      })
    } catch (error) {
      console.error("Failed to save file:", error)
      setMessage({ type: "error", text: "Failed to save file." })
    }
  }

  const handleExportToCSV = () => {
    setMessage({ type: "", text: "" })
    try {
      const baseCols = [
        { key: "companyName", label: "Company Name" },
        { key: "ownerName", label: "Owner Name" },
        { key: "address", label: "Address" },
        { key: "state", label: "State" },
        { key: "lga", label: "LGA" },
        { key: "partnerType", label: "Partner Type" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        { key: "createdAt", label: "Created At" },
        { key: "id", label: "ID" },
      ]

      const customCols = (customFields || []).map((f) => ({ key: f.name, label: f.label || f.name }))
      const cols = [...baseCols, ...customCols]

      const escapeCsv = (val: any) => {
        if (val === null || val === undefined) return ""
        let s = typeof val === "object" ? JSON.stringify(val) : String(val)
        s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n")
        if (s.indexOf(",") !== -1 || s.indexOf('"') !== -1 || s.indexOf("\n") !== -1) {
          s = '"' + s.replace(/"/g, '""') + '"'
        }
        return s
      }

      const headerRow = cols.map((c) => escapeCsv(c.label)).join(",")
      const rows = locations.map((loc) => cols.map((c) => escapeCsv(loc[c.key])).join(","))

      const csvContent = "\uFEFF" + [headerRow, ...rows].join("\n")
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "locations_export.csv"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setMessage({ type: "success", text: `Exported ${locations.length} entries to locations_export.csv` })
    } catch (error) {
      console.error("Failed to export CSV:", error)
      setMessage({ type: "error", text: "Failed to export CSV." })
    }
  }

  const handleLoadFromFile = (event: any) => {
    setMessage({ type: "", text: "" })
    const file = event.target.files?.[0]
    if (file && file.type === "application/json") {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const loadedData = JSON.parse(e.target?.result as string)
          if (Array.isArray(loadedData)) {
            setLocations(loadedData)
            setMessage({ type: "success", text: `Successfully loaded ${loadedData.length} entries from file.` })
          } else throw new Error("Invalid file format: not an array.")
        } catch (error) {
          console.error("Failed to parse file:", error)
          setMessage({ type: "error", text: "Failed to load file. Ensure it is a valid JSON file." })
        }
      }
      reader.readAsText(file)
    } else {
      setMessage({ type: "error", text: "Please select a valid .json file." })
    }
    event.target.value = ""
  }

  const StatusDisplay = () => {
    if (!message.text) return null
    const isError = message.type === "error"
    const bgColor = isError ? "bg-red-100 border-red-400" : "bg-green-100 border-green-400"
    const textColor = isError ? "text-red-700" : "text-green-700"
    return <div className={`p-3 border rounded-lg mb-4 ${bgColor} ${textColor}`}>{message.text}</div>
  }

  const ColumnMappingModal = () => {
    if (!showColumnMapping || pendingExcelData.length === 0) return null

    const excelColumns = Object.keys(pendingExcelData[0] || {})
    const baseFields = [
      { key: "companyName", label: "Company Name (Required)" },
      { key: "ownerName", label: "Owner Name (Required)" },
      { key: "address", label: "Address (Required)" },
      { key: "state", label: "State (Required)" },
      { key: "lga", label: "LGA (Required)" },
      { key: "partnerType", label: "Partner Type (Required)" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
    ]

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="absolute inset-0 bg-black opacity-30" onClick={() => setShowColumnMapping(false)}></div>
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[80vh] overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-blue-500" />
            Map Excel Columns
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Select which Excel column corresponds to each location field. The preview shows the first row of your Excel
            file.
          </p>

          <div className="bg-blue-50 p-3 rounded-lg mb-4 text-sm text-blue-700">
            Found {excelColumns.length} columns in Excel file: {excelColumns.join(", ")}
          </div>

          <div className="space-y-3 mb-6">
            {baseFields.map((field) => (
              <div key={field.key} className="flex items-center gap-2">
                <label className="w-32 text-sm font-medium text-gray-700">{field.label}</label>
                <select
                  value={columnMapping[field.key] || ""}
                  onChange={(e: any) =>
                    setColumnMapping((prev: Record<string, string>) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="flex-1 p-2 border rounded text-sm"
                >
                  <option value="">- Skip this field -</option>
                  {excelColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="bg-gray-50 p-3 rounded-lg mb-4">
            <h4 className="font-medium text-sm mb-2">Preview of first row:</h4>
            <div className="text-xs text-gray-600 space-y-1">
              {excelColumns.map((col) => (
                <div key={col}>
                  <strong>{col}:</strong> {String(pendingExcelData[0]?.[col] || "").substring(0, 50)}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setShowColumnMapping(false)
                setPendingExcelData([])
                setColumnMapping({})
              }}
              className="px-4 py-2 bg-gray-200 rounded"
            >
              Cancel
            </button>
            <button onClick={handleConfirmColumnMapping} className="px-4 py-2 bg-blue-600 text-white rounded">
              Import {pendingExcelData.length} Rows
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
        <Settings className="w-6 h-6 mr-2 text-blue-500" /> Settings
      </h2>

      <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 space-y-4 max-w-lg">
        <p className="text-gray-700">Manage your application data by exporting or importing files.</p>
        <StatusDisplay />

        <div className="space-y-4">
          <button
            onClick={handleSaveToFile}
            className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150"
          >
            <Save className="w-5 h-5 mr-2" />
            Save Data to Text File
          </button>
          <button
            onClick={handleExportToCSV}
            className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition duration-150"
          >
            <Save className="w-5 h-5 mr-2" />
            Export to Excel (.csv)
          </button>
          <label className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition duration-150 cursor-pointer">
            <FileUp className="w-5 h-5 mr-2" />
            Load Data from Excel (.xlsx)
            <input type="file" className="hidden" accept=".xlsx,.xls" onChange={handleExcelLoadFromFile} />
          </label>
          <label className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 cursor-pointer">
            <FileUp className="w-5 h-5 mr-2" />
            Load Data from Text File
            <input type="file" className="hidden" accept=".json" onChange={handleLoadFromFile} />
          </label>
        </div>

        {/* Custom Fields Manager */}
        <div className="mt-4 border-t pt-4">
          <h3 className="text-lg font-semibold mb-2">Custom Location Fields</h3>
          <p className="text-sm text-gray-600 mb-3">Add additional fields that will appear on the Add Location form.</p>

          <div className="space-y-2">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Field Label</label>
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e: any) => setNewFieldLabel(e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="e.g., Gender"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Field Type</label>
              <select
                value={newFieldType}
                onChange={(e: any) => setNewFieldType(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="text">Text</option>
                <option value="select">Select (predefined options)</option>
              </select>
            </div>
            {newFieldType === "select" && (
              <div>
                <label className="block text-sm text-gray-700 mb-1">Options (comma separated)</label>
                <input
                  type="text"
                  value={newFieldOptions}
                  onChange={(e: any) => setNewFieldOptions(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., Male,Female"
                />
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const label = (newFieldLabel || "").trim()
                  if (!label) {
                    setMessage({ type: "error", text: "Field label is required." })
                    return
                  }
                  // Normalize field name: replace spaces, remove non-word chars, lower-case
                  const nameKey = (label || "")
                    .trim()
                    .replace(/\s+/g, "_")
                    .replace(/[^\w\-]/g, "")
                    .toLowerCase()
                  if (customFields.find((f) => f.name === nameKey)) {
                    setMessage({ type: "error", text: "A field with that name already exists." })
                    return
                  }
                  const field: any = { name: nameKey, label, type: newFieldType }
                  if (newFieldType === "select") {
                    field.options = newFieldOptions
                      .split(",")
                      .map((s: string) => s.trim())
                      .filter(Boolean)
                  }
                  setCustomFields([...customFields, field])
                  setNewFieldLabel("")
                  setNewFieldType("text")
                  setNewFieldOptions("")
                  setMessage({ type: "success", text: `Added custom field "${label}".` })
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Add Field
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewFieldLabel("")
                  setNewFieldType("text")
                  setNewFieldOptions("")
                  setMessage({ type: "", text: "" })
                }}
                className="px-4 py-2 bg-gray-200 rounded"
              >
                Clear
              </button>
            </div>
          </div>

          {customFields.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium">Configured Fields</h4>
              <ul className="mt-2 space-y-2">
                {customFields.map((f) => (
                  <li key={f.name} className="flex items-center justify-between border rounded p-2">
                    <div>
                      <div className="font-medium">
                        {f.label} <span className="text-xs text-gray-500">({f.type})</span>
                      </div>
                      {f.type === "select" && (
                        <div className="text-sm text-gray-600">Options: {(f.options || []).join(", ")}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Remove field "${f.label}"?`)) return
                        setCustomFields(customFields.filter((x) => x.name !== f.name))
                        setMessage({ type: "success", text: `Removed field "${f.label}".` })
                      }}
                      className="px-3 py-1 bg-red-100 text-red-700 rounded"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <p className="text-sm text-gray-600 italic pt-4 border-t border-gray-200">
          **Note:** Loading a file will overwrite any unsaved changes in the current session.
        </p>
      </div>

      <ColumnMappingModal />
    </div>
  )
}
