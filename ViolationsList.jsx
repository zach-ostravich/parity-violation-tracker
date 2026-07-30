import React, { useMemo, useState } from 'react'
import { STATUS_OPTIONS, OTA_OPTIONS, statusMeta, formatCurrency } from '../lib/constants.js'
import ViolationDetail from './ViolationDetail.jsx'

export default function ViolationsList({ violations, hotels, hotelNameById, loading, onChanged }) {
  const [hotelFilter, setHotelFilter] = useState('')
  const [otaFilter, setOtaFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)

  const filtered = useMemo(() => {
    return violations.filter((v) => {
      if (hotelFilter && v.hotel_id !== hotelFilter) return false
      if (otaFilter && v.ota !== otaFilter) return false
      if (statusFilter && v.status !== statusFilter) return false
      return true
    })
  }, [violations, hotelFilter, otaFilter, statusFilter])

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Hotel</label>
          <select
            value={hotelFilter}
            onChange={(e) => setHotelFilter(e.target.value)}
            className="rounded-md border-slate-300 text-sm"
          >
            <option value="">All hotels</option>
            {hotels.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Channel</label>
          <select
            value={otaFilter}
            onChange={(e) => setOtaFilter(e.target.value)}
            className="rounded-md border-slate-300 text-sm"
          >
            <option value="">All channels</option>
            {OTA_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border-slate-300 text-sm"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        {(hotelFilter || otaFilter || statusFilter) && (
          <button
            onClick={() => {
              setHotelFilter('')
              setOtaFilter('')
              setStatusFilter('')
            }}
            className="text-sm text-brand-700 underline"
          >
            Clear filters
          </button>
        )}
        <div className="ml-auto text-sm text-slate-400">
          {filtered.length} of {violations.length} violations
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-2">Hotel</th>
              <th className="text-left px-4 py-2">Channel</th>
              <th className="text-left px-4 py-2">Found</th>
              <th className="text-left px-4 py-2">Our Rate</th>
              <th className="text-left px-4 py-2">OTA Rate</th>
              <th className="text-left px-4 py-2">Status</th>
              <th className="text-left px-4 py-2">Assigned</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                  No violations match these filters.
                </td>
              </tr>
            )}
            {filtered.map((v) => {
              const meta = statusMeta(v.status)
              return (
                <tr
                  key={v.id}
                  onClick={() => setSelected(v)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="px-4 py-2 font-medium text-slate-800">
                    {hotelNameById[v.hotel_id] || 'Unknown hotel'}
                  </td>
                  <td className="px-4 py-2">{v.ota}</td>
                  <td className="px-4 py-2 text-slate-500">{v.found_date}</td>
                  <td className="px-4 py-2">{formatCurrency(v.our_rate)}</td>
                  <td className="px-4 py-2">{formatCurrency(v.ota_rate)}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${meta.color}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-slate-500">{v.assigned_to || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <ViolationDetail
          violation={selected}
          hotelName={hotelNameById[selected.hotel_id] || 'Unknown hotel'}
          onClose={() => setSelected(null)}
          onChanged={onChanged}
        />
      )}
    </div>
  )
}
