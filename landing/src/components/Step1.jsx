import { useState } from 'react'
import { Plus, X, ChevronLeft } from 'lucide-react'

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const LABELS = ['College','Work','Class','Gym','Meeting','Commute','Other']

export default function Step1({ onNext }) {
  const [profile, setProfile] = useState({ age: '', gender: '' })
  const [wakeTime, setWakeTime] = useState('07:00')
  const [bedTime, setBedTime]   = useState('23:00')
  const [blocks, setBlocks]     = useState([])
  const [form, setForm]         = useState({ day: 'Monday', start: '', end: '', label: 'College' })

  const addBlock = () => {
    if (!form.start || !form.end) return
    setBlocks(b => [...b, { ...form, id: Date.now() }])
    setForm(f => ({ ...f, start: '', end: '' }))
  }

  const handleNext = () => {
    const availability = {}
    DAYS.forEach(d => {
      availability[d] = [
        { start: '00:00', end: wakeTime, label: 'Sleep' },
        { start: bedTime, end: '23:59', label: 'Sleep' },
        ...blocks.filter(b => b.day === d).map(({ start, end, label }) => ({ start, end, label })),
      ]
    })
    onNext({ availability, profile })
  }

  return (
    <div className="min-h-screen bg-white px-6 py-12">
      <div className="max-w-xl mx-auto">
        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-10">
          <span className="font-semibold text-black">Step 1</span><span>of 3 — Availability</span>
        </div>

        <h2 className="text-3xl font-semibold text-gray-900 mb-2">When are you busy?</h2>
        <p className="text-gray-500 mb-10">Add fixed commitments — college, work, gym, etc.</p>

        {/* Sleep */}
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-700 mb-3">Sleep schedule</p>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs text-gray-400 mb-1">Wake up</label>
              <input type="time" value={wakeTime} onChange={e => setWakeTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gray-400 transition-colors" />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-400 mb-1">Bedtime</label>
              <input type="time" value={bedTime} onChange={e => setBedTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gray-400 transition-colors" />
            </div>
          </div>
        </div>

        {/* Fixed blocks */}
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-700 mb-3">Fixed commitments</p>
          {blocks.length > 0 && (
            <div className="space-y-2 mb-3">
              {blocks.map(b => (
                <div key={b.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
                  <span className="text-xs text-gray-500 w-16 flex-shrink-0">{b.day.slice(0,3)}</span>
                  <span className="text-sm text-gray-800 flex-1">{b.label}</span>
                  <span className="text-xs text-gray-400">{b.start}–{b.end}</span>
                  <button onClick={() => setBlocks(bl => bl.filter(x => x.id !== b.id))}
                    className="text-gray-300 hover:text-gray-600 transition-colors ml-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <select value={form.day} onChange={e => setForm(f => ({...f, day: e.target.value}))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-gray-400">
                {DAYS.map(d => <option key={d}>{d}</option>)}
              </select>
              <select value={form.label} onChange={e => setForm(f => ({...f, label: e.target.value}))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-gray-400">
                {LABELS.map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">From</label>
                <input type="time" value={form.start} onChange={e => setForm(f => ({...f, start: e.target.value}))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">To</label>
                <input type="time" value={form.end} onChange={e => setForm(f => ({...f, end: e.target.value}))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gray-400" />
              </div>
            </div>
            <button onClick={addBlock}
              className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 rounded-lg py-2.5 text-sm text-gray-500 hover:border-gray-500 hover:text-gray-700 transition-colors">
              <Plus className="w-4 h-4" /> Add commitment
            </button>
          </div>
        </div>

        {/* Profile */}
        <div className="mb-10">
          <p className="text-sm font-medium text-gray-700 mb-1">
            Profile <span className="text-gray-400 font-normal">(optional)</span>
          </p>
          <p className="text-xs text-gray-400 mb-3">Helps personalise your schedule reasons.</p>
          <div className="flex gap-3">
            <input type="number" placeholder="Age" value={profile.age}
              onChange={e => setProfile(p => ({...p, age: e.target.value}))}
              className="w-20 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gray-400 transition-colors" />
            <select value={profile.gender} onChange={e => setProfile(p => ({...p, gender: e.target.value}))}
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-gray-400 transition-colors text-gray-500">
              <option value="">Gender (optional)</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Non-binary">Non-binary</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>
        </div>

        <button onClick={handleNext}
          className="w-full bg-black text-white py-3.5 rounded-full font-medium hover:bg-gray-800 transition-colors">
          Continue →
        </button>
      </div>
    </div>
  )
}
