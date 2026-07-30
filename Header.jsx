import React from 'react'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'log', label: 'Log a Violation' },
  { id: 'violations', label: 'All Violations' },
]

export default function Header({ tab, setTab }) {
  return (
    <header className="bg-brand-900 text-white">
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Rate Parity Violation Tracker</h1>
          <p className="text-brand-100 text-sm opacity-80">
            Log, track, and resolve OTA rate parity issues across the portfolio
          </p>
        </div>
        <nav className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-white text-brand-900'
                  : 'bg-brand-700 hover:bg-brand-600 text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
