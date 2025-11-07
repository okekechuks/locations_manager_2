"use client"

import { useState, useMemo } from "react"
import { Search, ChevronDown } from "lucide-react"
import LocationCard from "./location-card"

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

interface ViewLocationsProps {
  locations: Location[]
  onDeleteLocation: (id: string) => void
  customFields: any[]
  onUpdateLocation: (location: Location) => void
}

const AccordionItem = ({
  state,
  locations,
  onDeleteLocation,
  customFields,
  onUpdateLocation,
}: {
  state: string
  locations: Location[]
  onDeleteLocation: (id: string) => void
  customFields: any[]
  onUpdateLocation: (location: Location) => void
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center p-4 bg-gray-50 hover:bg-gray-100 focus:outline-none"
      >
        <h3 className="text-xl font-semibold text-blue-700">
          {state}{" "}
          <span className="text-gray-500 font-normal text-base">
            ({locations.length} {locations.length === 1 ? "entry" : "entries"})
          </span>
        </h3>
        <ChevronDown
          className={`w-6 h-6 text-blue-500 transition-transform duration-300 ${isOpen ? "transform rotate-180" : ""}`}
        />
      </button>
      <div className={`p-4 space-y-4 border-t border-gray-200 ${isOpen ? "" : "hidden"}`}>
        {locations.map((loc, idx) => (
          <LocationCard
            key={loc.id}
            loc={loc}
            onDeleteLocation={onDeleteLocation}
            onUpdateLocation={onUpdateLocation}
            customFields={customFields}
            style={{ animationDelay: `${idx * 40}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

export default function ViewLocations({
  locations = [],
  onDeleteLocation,
  customFields = [],
  onUpdateLocation,
}: ViewLocationsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [sortNewestFirst, setSortNewestFirst] = useState(true)
  const [partnerFilter, setPartnerFilter] = useState("")

  const filtered = useMemo(() => {
    const q = (searchQuery || "").trim().toLowerCase()
    let list = Array.isArray(locations) ? locations.slice() : []

    if (partnerFilter) {
      list = list.filter((l) => (l.partnerType || "") === partnerFilter)
    }

    if (q) {
      list = list.filter((l) => {
        const safe = (v: any) => String(v ?? "").toLowerCase()
        return (
          safe(l.companyName).includes(q) ||
          safe(l.ownerName).includes(q) ||
          safe(l.address).includes(q) ||
          safe(l.state).includes(q) ||
          safe(l.lga).includes(q) ||
          safe(l.email).includes(q) ||
          safe(l.phone).includes(q)
        )
      })
    }

    list.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return sortNewestFirst ? tb - ta : ta - tb
    })

    return list
  }, [locations, searchQuery, sortNewestFirst, partnerFilter])

  const groupedAndFilteredLocations = useMemo(() => {
    return filtered.reduce(
      (acc: Record<string, Location[]>, loc: Location) => {
        const key = loc.state || "Unassigned"
        if (!acc[key]) acc[key] = []
        acc[key].push(loc)
        return acc
      },
      {} as Record<string, Location[]>,
    )
  }, [filtered])

  const sortedStates = Object.keys(groupedAndFilteredLocations).sort()
  const partnerTypes = Array.from(
    new Set(["FSR", "SLOT", "Independent Agent", ...(locations || []).map((l) => l.partnerType).filter(Boolean)]),
  )

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <div className="flex items-center w-full sm:w-1/2">
          <Search className="w-5 h-5 mr-2 text-gray-500" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search companies, owners, address, email..."
            className="w-full p-2 border rounded"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Partner:</label>
          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="p-2 border rounded"
          >
            <option value="">All</option>
            {partnerTypes.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>

          <label className="text-sm text-gray-600">Sort:</label>
          <select
            value={sortNewestFirst ? "new" : "old"}
            onChange={(e) => setSortNewestFirst(e.target.value === "new")}
            className="p-2 border rounded"
          >
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {locations.length === 0 ? (
          <p className="text-gray-500 italic p-4 bg-gray-50 rounded-lg">
            No locations added yet. Navigate to the "Add Location" tab to get started.
          </p>
        ) : sortedStates.length === 0 ? (
          <p className="text-gray-500 italic p-4 bg-yellow-50 rounded-lg">No locations match your search criteria.</p>
        ) : (
          sortedStates.map((state) => (
            <AccordionItem
              key={state}
              state={state}
              locations={groupedAndFilteredLocations[state]}
              onDeleteLocation={onDeleteLocation}
              customFields={customFields}
              onUpdateLocation={onUpdateLocation}
            />
          ))
        )}
      </div>
    </div>
  )
}
