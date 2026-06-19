import { RotateCcw } from 'lucide-react'

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

function fmt12(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const am = h < 12
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${am ? 'am' : 'pm'}`
}

const TASK_COLORS = [
  'bg-violet-50 border-violet-100',
  'bg-blue-50 border-blue-100',
  'bg-emerald-50 border-emerald-100',
  'bg-amber-50 border-amber-100',
  'bg-rose-50 border-rose-100',
  'bg-sky-50 border-sky-100',
]

export default function Step4({ schedule, onRestart }) {
  // Assign a stable color per unique task name
  const taskNames = [...new Set(
    (schedule.days || []).flatMap(d => (d.blocks || []).map(b => b.task))
  )]
  const colorMap = Object.fromEntries(taskNames.map((n, i) => [n, TASK_COLORS[i % TASK_COLORS.length]]))

  const activeDays = DAYS.filter(d => {
    const entry = schedule.days?.find(x => x.day === d)
    return (entry?.blocks || []).some(b => !b.is_break)
  })

  return (
    <div className="min-h-screen bg-white px-6 py-12">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="inline-flex items-center gap-2 bg-black text-white text-xs font-medium px-3 py-1.5 rounded-full mb-4">
              ✦ Schedule ready
            </div>
            <h2 className="text-3xl font-semibold text-gray-900 mb-3">Your week is planned.</h2>
            {schedule.summary && (
              <p className="text-sm text-gray-500 leading-relaxed max-w-lg">{schedule.summary}</p>
            )}
          </div>
          <button
            onClick={onRestart}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-black transition-colors mt-1 flex-shrink-0 ml-6"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Start over
          </button>
        </div>

        {/* Days */}
        {activeDays.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 text-sm mb-4">No tasks could be scheduled with your current availability.</p>
            <button onClick={onRestart} className="text-sm underline text-gray-500 hover:text-black transition-colors">
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {activeDays.map(dayName => {
              const entry  = schedule.days?.find(d => d.day === dayName)
              const blocks = (entry?.blocks || []).filter(b => !b.is_break)
              return (
                <div key={dayName}>
                  <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-3">
                    {dayName}
                  </h3>
                  <div className="space-y-2">
                    {blocks.map((block, i) => (
                      <div
                        key={i}
                        className={`flex gap-4 p-4 border rounded-2xl transition-colors ${colorMap[block.task] || 'bg-gray-50 border-gray-100'}`}
                      >
                        <div className="text-xs text-gray-400 w-24 flex-shrink-0 pt-0.5 tabular-nums">
                          {fmt12(block.start)}<br />{fmt12(block.end)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-gray-900">{block.task}</span>
                            {block.session_label && (
                              <span className="text-xs text-gray-400 bg-white border border-gray-200 rounded-full px-2 py-0.5">
                                {block.session_label}
                              </span>
                            )}
                          </div>
                          {block.reason && (
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">{block.reason}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Unschedulable */}
        {schedule.unschedulable?.length > 0 && (
          <div className="mt-10 p-5 bg-amber-50 border border-amber-100 rounded-2xl">
            <p className="text-xs font-semibold text-amber-700 mb-3">Couldn't fit into your week</p>
            <div className="space-y-1">
              {schedule.unschedulable.map((item, i) => (
                <div key={i} className="text-xs text-amber-700">
                  <span className="font-medium">{item.task || item}</span>
                  {item.reason && <span className="text-amber-500"> — {item.reason}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-gray-100 text-center">
          <button onClick={onRestart}
            className="bg-black text-white px-8 py-3 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors">
            Plan another week
          </button>
        </div>
      </div>
    </div>
  )
}
