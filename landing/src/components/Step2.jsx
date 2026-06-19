import { useState } from 'react'
import { Plus, X, GripVertical, ChevronLeft } from 'lucide-react'

const TYPES = [
  { value: 'coding',   label: 'Coding'   },
  { value: 'study',    label: 'Study'    },
  { value: 'creative', label: 'Creative' },
  { value: 'admin',    label: 'Admin'    },
  { value: 'physical', label: 'Physical' },
]

let _id = 1

export default function Step2({ onBack, onNext }) {
  const [tasks, setTasks] = useState([
    { id: _id++, name: '', type: 'admin', estimatedTime: '' },
  ])
  const [dragIdx, setDragIdx] = useState(null)
  const [overIdx, setOverIdx] = useState(null)

  const update = (id, field, val) =>
    setTasks(t => t.map(x => x.id === id ? { ...x, [field]: val } : x))

  const remove = (id) => setTasks(t => t.filter(x => x.id !== id))

  const add = () => setTasks(t => [...t, { id: _id++, name: '', type: 'admin', estimatedTime: '' }])

  const onDragStart = (i)      => setDragIdx(i)
  const onDragOver  = (e, i)   => { e.preventDefault(); setOverIdx(i) }
  const onDrop      = (i)      => {
    if (dragIdx === null || dragIdx === i) return
    const arr = [...tasks]
    const [moved] = arr.splice(dragIdx, 1)
    arr.splice(i, 0, moved)
    setTasks(arr)
    setDragIdx(null); setOverIdx(null)
  }

  const valid = tasks.filter(t => t.name.trim() && t.estimatedTime.trim())

  const handleNext = () => {
    if (!valid.length) return
    onNext({ tasks: valid.map((t, i) => ({ ...t, priority: i + 1 })) })
  }

  return (
    <div className="min-h-screen bg-white px-6 py-12">
      <div className="max-w-xl mx-auto">
        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-10">
          <button onClick={onBack} className="flex items-center gap-1 hover:text-black transition-colors mr-1">
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-semibold text-black">Step 2</span><span>of 3 — Tasks</span>
        </div>

        <h2 className="text-3xl font-semibold text-gray-900 mb-2">What do you need to finish?</h2>
        <p className="text-gray-500 mb-10">
          Drag to reorder — top of the list = highest priority.
        </p>

        {/* Task list */}
        <div className="space-y-2 mb-4">
          {tasks.map((task, i) => (
            <div
              key={task.id}
              draggable
              onDragStart={() => onDragStart(i)}
              onDragOver={e => onDragOver(e, i)}
              onDrop={() => onDrop(i)}
              onDragEnd={() => { setDragIdx(null); setOverIdx(null) }}
              className={`flex items-center gap-3 border rounded-2xl px-4 py-3 transition-all select-none ${
                overIdx === i  ? 'border-black bg-gray-50 scale-[1.01]' :
                dragIdx  === i ? 'opacity-30 border-gray-200' : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {/* Rank badge */}
              <span className="w-5 h-5 rounded-full bg-black text-white text-[10px] flex items-center justify-center flex-shrink-0 font-semibold">
                {i + 1}
              </span>

              <GripVertical className="w-4 h-4 text-gray-300 cursor-grab flex-shrink-0" />

              {/* Name */}
              <input
                type="text"
                placeholder="Task name"
                value={task.name}
                onChange={e => update(task.id, 'name', e.target.value)}
                className="flex-1 text-sm focus:outline-none bg-transparent placeholder:text-gray-300"
              />

              {/* Type */}
              <select
                value={task.type}
                onChange={e => update(task.id, 'type', e.target.value)}
                className="text-xs text-gray-400 bg-transparent border-none focus:outline-none cursor-pointer hidden sm:block"
              >
                {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>

              {/* Duration */}
              <input
                type="text"
                placeholder="e.g. 2h"
                value={task.estimatedTime}
                onChange={e => update(task.id, 'estimatedTime', e.target.value)}
                className="w-16 text-sm text-right focus:outline-none bg-transparent placeholder:text-gray-300 border-l border-gray-200 pl-3"
              />

              <button onClick={() => remove(task.id)} className="text-gray-300 hover:text-gray-500 transition-colors flex-shrink-0">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Add task */}
        <button onClick={add}
          className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-200 rounded-2xl py-3 text-sm text-gray-400 hover:border-gray-400 hover:text-gray-600 transition-colors mb-10">
          <Plus className="w-4 h-4" /> Add task
        </button>

        {/* Generate */}
        <button
          onClick={handleNext}
          disabled={!valid.length}
          className={`w-full py-3.5 rounded-full font-medium transition-colors ${
            valid.length ? 'bg-black text-white hover:bg-gray-800' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Generate Schedule ✦
        </button>

        {!valid.length && (
          <p className="text-center text-xs text-gray-400 mt-3">
            Fill in at least one task name and duration
          </p>
        )}
      </div>
    </div>
  )
}
