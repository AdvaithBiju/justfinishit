import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

const PIPELINE = [
  { key: 1, label: 'Mapping your free time' },
  { key: 2, label: 'Breaking down your tasks' },
  { key: 3, label: 'Building your week'      },
]

export default function Step3({ step1Data, step2Data, onDone, onError }) {
  const [statuses, setStatuses] = useState({ 1: 'idle', 2: 'idle', 3: 'idle' })
  const [error, setError]       = useState('')

  useEffect(() => {
    const { availability, profile } = step1Data
    const { tasks }                 = step2Data
    const now = new Date()
    const payload = {
      availability,
      profile,
      tasks,
      meals: {},
      energy_hints: '',
      now: {
        day:  ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][now.getDay()],
        time: now.toTimeString().slice(0, 5),
        date: now.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' }),
      },
    }

    const es = new EventSource('/schedule/stream?' + new URLSearchParams({ payload: JSON.stringify(payload) }))

    es.onmessage = ev => {
      const data = JSON.parse(ev.data)
      if (data.step === 'error') {
        es.close(); setError(data.msg); return
      }
      if (typeof data.step === 'number') {
        setStatuses(s => ({ ...s, [data.step]: data.status }))
      }
      if (data.step === 'complete') {
        es.close(); onDone(data.schedule)
      }
    }

    es.onerror = () => {
      es.close()
      setError('Connection failed — make sure the Flask server is running on port 5050.')
    }

    return () => es.close()
  }, [])

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-sm text-red-500 mb-6">{error}</p>
          <button onClick={onError} className="text-sm text-gray-500 underline hover:text-black transition-colors">
            ← Go back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6">
      <div className="max-w-sm w-full">
        <h2 className="text-2xl font-semibold text-gray-900 text-center mb-2">Building your schedule</h2>
        <p className="text-sm text-gray-400 text-center mb-14">Three AI agents are working on your week…</p>

        <div className="space-y-7">
          {PIPELINE.map(({ key, label }) => {
            const s = statuses[key]
            return (
              <div key={key} className="flex items-center gap-4">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                  s === 'done'    ? 'bg-black'     :
                  s === 'running' ? 'bg-gray-100'  : 'bg-gray-50 border border-gray-200'
                }`}>
                  {s === 'done'
                    ? <Check className="w-4 h-4 text-white" strokeWidth={2.5} />
                    : s === 'running'
                      ? <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                      : <span className="text-xs text-gray-400 font-medium">{key}</span>
                  }
                </div>
                <span className={`text-sm transition-colors ${
                  s === 'done'    ? 'text-gray-900 font-medium' :
                  s === 'running' ? 'text-gray-700'             : 'text-gray-400'
                }`}>
                  {label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
