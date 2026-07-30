import React, { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Header from './components/Header.jsx'
import Dashboard from './components/Dashboard.jsx'
import ViolationForm from './components/ViolationForm.jsx'
import ViolationsList from './components/ViolationsList.jsx'

export default function App() {
  const [tab, setTab] = useState('dashboard') // dashboard | log | violations
  const [hotels, setHotels] = useState([])
  const [violations, setViolations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [{ data: hotelData, error: hotelErr }, { data: violationData, error: violationErr }] =
      await Promise.all([
        supabase.from('hotels').select('*').eq('active', true).order('name'),
        supabase.from('violations').select('*').order('created_at', { ascending: false }),
      ])

    if (hotelErr || violationErr) {
      setError((hotelErr || violationErr).message)
    } else {
      setHotels(hotelData || [])
      setViolations(violationData || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const hotelNameById = React.useMemo(() => {
    const map = {}
    hotels.forEach((h) => (map[h.id] = h.name))
    return map
  }, [hotels])

  return (
    <div className="min-h-screen">
      <Header tab={tab} setTab={setTab} />
      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            Couldn't load data: {error}. Double-check your Supabase URL/anon key and that the
            schema.sql migration has been run.
          </div>
        )}

        {tab === 'dashboard' && (
          <Dashboard violations={violations} hotels={hotels} loading={loading} />
        )}

        {tab === 'log' && (
          <ViolationForm
            hotels={hotels}
            onSaved={() => {
              loadData()
              setTab('violations')
            }}
          />
        )}

        {tab === 'violations' && (
          <ViolationsList
            violations={violations}
            hotels={hotels}
            hotelNameById={hotelNameById}
            loading={loading}
            onChanged={loadData}
          />
        )}
      </main>
    </div>
  )
}
