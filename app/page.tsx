"use client"

import type React from "react"

import { useState, useEffect, useCallback } from "react"
import { MapPin, PlusCircle, Settings } from "lucide-react"
import ViewLocations from "@/components/locations/view-locations"
import AddLocation from "@/components/locations/add-location"
import SettingsPanel from "@/components/locations/settings-panel"

export default function Home() {
  const [activeTab, setActiveTab] = useState("view" as "view" | "add" | "settings")
  // Start with null so server and initial client render match (avoid hydration mismatch
  // when data comes from localStorage). Load actual data in useEffect on the client.
  const [locations, setLocations] = useState(null as any[] | null)
  const [customFields, setCustomFields] = useState(null as any[] | null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem("locationsData")
      setLocations(saved ? JSON.parse(saved) : [])
    } catch (e) {
      console.error(e)
      setLocations([])
    }

    try {
      const raw = localStorage.getItem("customFields")
      setCustomFields(raw ? JSON.parse(raw) : [])
    } catch (e) {
      console.error("Failed to parse customFields from storage", e)
      setCustomFields([])
    }
  }, [])

  useEffect(() => {
    if (customFields === null) return
    try {
      localStorage.setItem("customFields", JSON.stringify(customFields))
    } catch (e) {
      console.error(e)
    }
  }, [customFields])

  useEffect(() => {
    if (locations === null) return
    try {
      localStorage.setItem("locationsData", JSON.stringify(locations))
    } catch (e) {
      console.error(e)
    }
  }, [locations])

  const handleAddLocation = (newLocation: any) => setLocations((prev: any[] | null) => (prev ? [...prev, newLocation] : [newLocation]))

  const handleDeleteLocation = useCallback((locationId: string) => {
    if (!window.confirm("Are you sure you want to delete this company? This action cannot be undone.")) return
    setLocations((prev: any[] | null) => (prev ? prev.filter((l: any) => l.id !== locationId) : prev))
  }, [])

  const handleUpdateLocation = useCallback((updatedLocation: any) => {
    setLocations((prev: any[] | null) => (prev ? prev.map((l: any) => (l.id === updatedLocation.id ? updatedLocation : l)) : prev))
  }, [])

  const renderContent = () => {
    switch (activeTab) {
      case "view":
        return (
          <ViewLocations
            locations={locations || []}
            onDeleteLocation={handleDeleteLocation}
            customFields={customFields || []}
            onUpdateLocation={handleUpdateLocation}
          />
        )
      case "add":
        return (
          <AddLocation
            onAddLocation={handleAddLocation}
            onAddSuccess={() => setActiveTab("view")}
            customFields={customFields || []}
          />
        )
      case "settings":
        return (
          <SettingsPanel
            locations={locations || []}
            setLocations={setLocations}
            customFields={customFields || []}
            setCustomFields={setCustomFields}
          />
        )
      default:
        return (
          <ViewLocations
            locations={locations}
            onDeleteLocation={handleDeleteLocation}
            customFields={customFields}
            onUpdateLocation={handleUpdateLocation}
          />
        )
    }
  }

  const TabButton = ({
    tab,
    icon: IconComp,
    label,
  }: {
    tab: "view" | "add" | "settings"
    icon: React.ComponentType<{ className?: string }>
    label: string
  }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex flex-col items-center justify-center p-3 sm:p-4 text-sm font-medium transition duration-200 w-full rounded-lg ${
        activeTab === tab ? "bg-blue-600 text-white shadow-md" : "text-blue-200 hover:bg-blue-700 hover:text-white"
      }`}
    >
      <IconComp className="w-5 h-5 sm:w-6 sm:h-6 mb-1" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      <nav className="flex flex-col items-center p-2 sm:p-4 bg-blue-800 shadow-xl w-16 sm:w-28 space-y-4">
        <div className="mt-2 mb-2 hidden sm:block">
          <img
            src="logo.png"
            alt="Logo"
            title="Logo"
            className="w-16 h-16 object-contain mx-auto"
            onError={(e) => {
              ;(e.currentTarget as HTMLImageElement).style.display = "none"
            }}
          />
        </div>
        <div className="mt-2 mb-4 text-white font-extrabold text-xl hidden sm:block">LM</div>
        <TabButton tab="view" icon={MapPin} label="View" />
        <TabButton tab="add" icon={PlusCircle} label="Add" />
        <TabButton tab="settings" icon={Settings} label="Settings" />
      </nav>
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="bg-white overflow-hidden shadow-2xl sm:rounded-xl">{renderContent()}</div>
        </div>
        <div className="fixed bottom-0 left-0 right-0 bg-blue-800 shadow-2xl sm:hidden">
          <div className="flex justify-around p-1">
            <TabButton tab="view" icon={MapPin} label="View" />
            <TabButton tab="add" icon={PlusCircle} label="Add" />
            <TabButton tab="settings" icon={Settings} label="Settings" />
          </div>
        </div>
      </main>
    </div>
  )
}
