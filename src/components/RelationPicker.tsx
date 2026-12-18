import { useState } from 'react'
import { RELATION_MAX, RELATION_PRESETS, validateRelation } from '../constants'

interface Props {
  value: string
  onChange: (value: string) => void
}

/** 관계 선택 칩 + 직접 입력 */
export function RelationPicker({ value, onChange }: Props) {
  const [custom, setCustom] = useState('')
  const customError = custom ? validateRelation(custom) : null

  function pickCustom(next: string) {
    setCustom(next)
    onChange(next.trim())
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {RELATION_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              setCustom('')
              onChange(preset)
            }}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              value === preset
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                : 'border-zinc-200 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-800'
            }`}
          >
            {preset}
          </button>
        ))}
      </div>
      <input
        value={custom}
        maxLength={RELATION_MAX}
        onChange={(e) => pickCustom(e.target.value)}
        aria-label="대상 직접 입력"
        placeholder="직접 입력 (예: 옆집 이웃)"
        className="mt-3 w-full rounded-xl border border-zinc-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-800"
      />
      {customError && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{customError}</p>}
    </div>
  )
}
