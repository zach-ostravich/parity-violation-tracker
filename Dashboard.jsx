import React from 'react'
import StatCard from './StatCard.jsx'
import { formatCurrency, statusMeta } from '../lib/constants.js'

function topN(items, keyFn, n = 5) {
  const counts = {}
  items.forEach((item) => {
    const key = keyFn(item) || 'Unknown'
    counts[key] = (counts[key] || 0) + 1
  })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
}

export default function Dashboard({ violations, hotels, loading }) {
  const open = violations.filter((v) => v.status !== 'resolved')
  const newCount = violations.filter((v) => v.status === 'new').length
  const inReviewCount = violations.filter((v) => v.status === 'in_review').length
  const disputedCount = violations.filter((v) => v.status === 'disputed').length
  const resolvedCount = violations.filter((v) => v.status === 'resolved').length

  const totalLeakage = open.reduce((sum, v) => {
    const diff = (Number(v.our_rate) || 0) - (Number(v.ota_rate) || 0)
    return sum + (diff > 0 ? diff : 0)
  }, 0)

  const topOtas = topN(violations, (v) => v.ota)
  const topHotels = topN(violations, (v) => v.hotel_id, 5)
  const hotelNameById = Object.fromEntries(hotels.map((h) => [h.id, h.name]))

  const recent = [...violations]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 6)

  if (loading) {
    return <div className="text-slate-500 text-sm">Loading dashboard…</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Open Violations" value={open.length} sub={`${violations.length} total logged`} />
        <StatCard label="New" value={newCount} accent="text-amber-700" />
        <StatCard label="In Review / Disputed" value={inReviewCount + disputedCount} accent="text-blue-700" />
        <StatCard label="Resolved" value={resolvedCount} accent="text-emerald-700" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <StatCard
          label="Est. Open Rate Leakage"
          value={formatCurrency(totalLeakage)}
          sub="Sum of (our rate − OTA rate) across open violations where we're undercut"
        />
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Top Offending Channels</div>
          {topOtas.length === 0 && <div className="text-sm text-slate-400">No violations logged yet</div>}
          <ul className="space-y-1">
            {topOtas.map(([name, count]) => (
              <li key={name} className="flex justify-between text-sm">
                <span>{name}</span>
                <span className="font-medium text-slate-700">{count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Hotels with Most Violations</div>
          {topHotels.length === 0 && <div className="text-sm text-slate-400">No violations logged yet</div>}
          <ul className="space-y-1">
            {topHotels.map(([hotelId, count]) => (
              <li key={hotelId} className="flex justify-between text-sm">
                <span>{hotelNameById[hotelId] || 'Unknown hotel'}</span>
                <span className="font-medium text-slate-700">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="px-4 py-3 border-b border-slate-100 text-sm font-medium text-slate-700">
          Recently Logged
        </div>
        <div className="divide-y divide-slate-100">
          {recent.length === 0 && (
            <div className="px-4 py-6 text-sm text-slate-400">
              Nothing logged yet — head to "Log a Violation" to add the first one.
            </div>
          )}
          {recent.map((v) => {
            const meta = statusMeta(v.status)
            return (
              <div key={v.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-slate-800">
                    {hotelNameById[v.hotel_id] || 'Unknown hotel'} — {v.ota}
                  </div>
                  <div className="text-slate-400 text-xs">
                    Found {v.found_date} · Ours {formatCurrency(v.our_rate)} vs OTA {formatCurrency(v.ota_rate)}
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${meta.color}`}>
                  {meta.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
