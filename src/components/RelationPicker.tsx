import { RELATION_MAX, RELATION_PRESETS, validateRelation } from '../constants'

export interface Relation {
  text: string
  /** 직접 입력한 값인지. 칩 이름과 같은 글자를 직접 입력하는 중에도 입력칸이 비워지지 않게 구분한다 */
  custom: boolean
}

interface Props {
  value: Relation
  onChange: (value: Relation) => void
}

/** 관계 선택 칩 + 직접 입력 */
export function RelationPicker({ value, onChange }: Props) {
  const custom = value.custom ? value.text : ''
  const customError = custom ? validateRelation(custom) : null

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {RELATION_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={!value.custom && value.text === preset}
            onClick={() => onChange({ text: preset, custom: false })}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              !value.custom && value.text === preset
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
        onChange={(e) => onChange({ text: e.target.value, custom: true })}
        aria-label="대상 직접 입력"
        placeholder="직접 입력 (예: 옆집 이웃)"
        className="mt-3 w-full rounded-xl border border-zinc-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-800"
      />
      {customError && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{customError}</p>}
    </div>
  )
}
