import React, { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { STATUS_OPTIONS, formatCurrency } from '../lib/constants.js'

export default function ViolationDetail({ violation, hotelName, onClose, onChanged }) {
  const [status, setStatus] = useState(violation.status)
  const [assignedTo, setAssignedTo] = useState(violation.assigned_to || '')
  const [resolutionNotes, setResolutionNotes] = useState(violation.resolution_notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [screenshots, setScreenshots] = useState([])
  const [loadingScreenshots, setLoadingScreenshots] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function loadScreenshots() {
      setLoadingScreenshots(true)
      const { data } = await supabase
        .from('violation_screenshots')
        .select('*')
        .eq('violation_id', violation.id)
        .order('created_at', { ascending: true })
      if (!cancelled) {
        setScreenshots(data || [])
        setLoadingScreenshots(false)
      }
    }
    loadScreenshots()
    return () => {
      cancelled = true
    }
  }, [violation.id])

  async function save() {
    setSaving(true)
    setError(null)
    const updates = {
      status,
      assigned_to: assignedTo || null,
      resolution_notes: resolutionNotes || null,
    }
    if (status === 'resolved' && !violation.resolved_date) {
      updates.resolved_date = new Date().toISOString().slice(0, 10)
    }
    const { error: updateErr } = await supabase
      .from('violations')
      .update(updates)
      .eq('id', violation.id)

    setSaving(false)
    if (updateErr) {
      setError(updateErr.message)
      return
    }
    onChanged?.()
    onClose?.()
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">{hotelName} — {violation.ota}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">
            &times;
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Room Type" value={violation.room_type || '—'} />
            <Field label="Channel Type" value={violation.channel_type || '—'} />
            <Field label="Stay Date" value={violation.stay_date || '—'} />
            <Field label="Date Found" value={violation.found_date} />
            <Field label="Our Rate" value={formatCurrency(violation.our_rate)} />
            <Field label="OTA Rate" value={formatCurrency(violation.ota_rate)} />
            <Field label="Reported By" value={violation.reported_by || '—'} />
          </div>

          {violation.booking_url && (
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500">Listing URL</div>
              <a
                href={violation.booking_url}
                target="_blank"
                rel="noreferrer"
                className="text-brand-700 underline break-all"
              >
                {violation.booking_url}
              </a>
            </div>
          )}

          {loadingScreenshots && (
            <div className="text-xs text-slate-400">Loading screenshots…</div>
          )}

          {!loadingScreenshots && (screenshots.length > 0 || violation.screenshot_url) && (
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">
                Screenshots {screenshots.length > 0 && `(${screenshots.length})`}
              </div>
              <div className="flex flex-wrap gap-2">
                {screenshots.map((s) => (
                  <a key={s.id} href={s.url} target="_blank" rel="noreferrer">
                    <img
                      src={s.url}
                      alt="Violation screenshot"
                      className="rounded-md border border-slate-200 h-28 w-auto object-cover hover:opacity-80"
                    />
                  </a>
                ))}
                {/* Fallback for older rows saved before the multi-screenshot table existed */}
                {screenshots.length === 0 && violation.screenshot_url && (
                  <a href={violation.screenshot_url} target="_blank" rel="noreferrer">
                    <img
                      src={violation.screenshot_url}
                      alt="Violation screenshot"
                      className="rounded-md border border-slate-200 h-28 w-auto object-cover hover:opacity-80"
                    />
                  </a>
                )}
              </div>
            </div>
          )}

          {violation.notes && (
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500">Notes</div>
              <p className="text-slate-700">{violation.notes}</p>
            </div>
          )}

          <hr className="border-slate-100" />

          {error && (
            <div className="rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-md border-slate-300 text-sm"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assigned To</label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-md border-slate-300 text-sm"
              placeholder="Who's following up on this"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Resolution / Progress Notes</label>
            <textarea
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              rows={3}
              className="w-full rounded-md border-slate-300 text-sm"
              placeholder="e.g. Emailed OTA account manager 7/30, awaiting response"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-100 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 rounded-md text-sm font-medium bg-brand-700 text-white hover:bg-brand-600 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-slate-800">{value}</div>
    </div>
  )
}
