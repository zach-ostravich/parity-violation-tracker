import React, { useState } from 'react'
import { supabase, SCREENSHOT_BUCKET } from '../supabaseClient'
import { OTA_OPTIONS, CHANNEL_TYPES } from '../lib/constants.js'

const initialForm = {
  hotel_id: '',
  ota: OTA_OPTIONS[0],
  channel_type: 'OTA',
  room_type: '',
  stay_date: '',
  found_date: new Date().toISOString().slice(0, 10),
  our_rate: '',
  ota_rate: '',
  booking_url: '',
  notes: '',
  reported_by: '',
}

export default function ViolationForm({ hotels, onSaved }) {
  const [form, setForm] = useState(initialForm)
  const [screenshots, setScreenshots] = useState([]) // File[]
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  function handleFilesSelected(e) {
    const newFiles = Array.from(e.target.files || [])
    setScreenshots((prev) => [...prev, ...newFiles])
    e.target.value = '' // allow re-selecting the same file / adding more later
  }

  function removeScreenshot(index) {
    setScreenshots((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(false)

    try {
      const payload = {
        ...form,
        hotel_id: form.hotel_id || null,
        our_rate: form.our_rate === '' ? null : Number(form.our_rate),
        ota_rate: form.ota_rate === '' ? null : Number(form.ota_rate),
        stay_date: form.stay_date || null,
      }

      // Insert the violation first so we have an id to attach screenshots to
      const { data: inserted, error: insertErr } = await supabase
        .from('violations')
        .insert(payload)
        .select()
        .single()

      if (insertErr) throw insertErr

      // Upload every screenshot and record it against this violation
      if (screenshots.length > 0) {
        const uploads = screenshots.map(async (file) => {
          const fileExt = file.name.split('.').pop()
          const filePath = `${inserted.id}/${crypto.randomUUID()}.${fileExt}`
          const { error: uploadErr } = await supabase.storage
            .from(SCREENSHOT_BUCKET)
            .upload(filePath, file)
          if (uploadErr) throw uploadErr

          const { data: publicUrlData } = supabase.storage
            .from(SCREENSHOT_BUCKET)
            .getPublicUrl(filePath)

          return { violation_id: inserted.id, url: publicUrlData?.publicUrl }
        })

        const screenshotRows = await Promise.all(uploads)
        const { error: screenshotErr } = await supabase
          .from('violation_screenshots')
          .insert(screenshotRows)
        if (screenshotErr) throw screenshotErr
      }

      setSuccess(true)
      setForm(initialForm)
      setScreenshots([])
      onSaved?.()
    } catch (err) {
      setError(err.message || 'Something went wrong saving this violation.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-slate-800 mb-1">Log a Parity Violation</h2>
      <p className="text-sm text-slate-500 mb-5">
        Found a rate on an OTA that undercuts our best available rate or violates parity terms?
        Log it here — no login needed.
      </p>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-2 text-sm">
          Violation logged. Thanks — you can see it under "All Violations".
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Hotel *</label>
            <select
              required
              value={form.hotel_id}
              onChange={update('hotel_id')}
              className="w-full rounded-md border-slate-300 text-sm"
            >
              <option value="">Select a hotel…</option>
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Channel / OTA *</label>
            <select
              required
              value={form.ota}
              onChange={update('ota')}
              className="w-full rounded-md border-slate-300 text-sm"
            >
              {OTA_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Channel Type</label>
            <select
              value={form.channel_type}
              onChange={update('channel_type')}
              className="w-full rounded-md border-slate-300 text-sm"
            >
              {CHANNEL_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Room Type</label>
            <input
              type="text"
              value={form.room_type}
              onChange={update('room_type')}
              placeholder="e.g. King Standard"
              className="w-full rounded-md border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Stay Date Shopped</label>
            <input
              type="date"
              value={form.stay_date}
              onChange={update('stay_date')}
              className="w-full rounded-md border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date Found *</label>
            <input
              type="date"
              required
              value={form.found_date}
              onChange={update('found_date')}
              className="w-full rounded-md border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Our Best Available Rate</label>
            <input
              type="number"
              step="0.01"
              value={form.our_rate}
              onChange={update('our_rate')}
              placeholder="0.00"
              className="w-full rounded-md border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">OTA Rate Found *</label>
            <input
              type="number"
              step="0.01"
              required
              value={form.ota_rate}
              onChange={update('ota_rate')}
              placeholder="0.00"
              className="w-full rounded-md border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Booking / Listing URL</label>
          <input
            type="url"
            value={form.booking_url}
            onChange={update('booking_url')}
            placeholder="https://..."
            className="w-full rounded-md border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Screenshots</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="w-full text-sm"
          />
          <p className="text-xs text-slate-400 mt-1">
            Select multiple files at once, or add the field again to attach more.
          </p>
          {screenshots.length > 0 && (
            <ul className="mt-2 space-y-1">
              {screenshots.map((file, i) => (
                <li
                  key={`${file.name}-${i}`}
                  className="flex items-center justify-between text-sm bg-slate-50 rounded-md px-3 py-1.5"
                >
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeScreenshot(i)}
                    className="text-slate-400 hover:text-red-600 ml-3 text-xs font-medium"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
          <textarea
            value={form.notes}
            onChange={update('notes')}
            rows={3}
            className="w-full rounded-md border-slate-300 text-sm"
            placeholder="Anything else worth flagging — device used, promo code, cancellation terms, etc."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Your Name *</label>
          <input
            type="text"
            required
            value={form.reported_by}
            onChange={update('reported_by')}
            placeholder="So the team knows who to follow up with"
            className="w-full rounded-md border-slate-300 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-5 py-2 rounded-md bg-brand-700 text-white text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
        >
          {submitting ? 'Saving…' : 'Log Violation'}
        </button>
      </form>
    </div>
  )
}
