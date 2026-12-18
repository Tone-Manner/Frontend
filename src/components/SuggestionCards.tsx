import { Check, Copy } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { TONES } from '../constants'

/** AI가 만든 추천 문장 카드. 카드마다 복사 버튼이 있다. */
export function SuggestionCards({ suggestions }: { suggestions: string[] }) {
  const [copied, setCopied] = useState<number | null>(null)
  const [copyFailed, setCopyFailed] = useState(false)

  async function copy(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFailed(false)
      setCopied(index)
      setTimeout(() => setCopied((cur) => (cur === index ? null : cur)), 1500)
    } catch {
      // 클립보드는 HTTPS/localhost에서만 동작한다. 실패를 알려 직접 선택해 복사하게 한다
      setCopyFailed(true)
    }
  }

  return (
    <div className="space-y-2.5">
      <p role="status" aria-live="polite" className={copyFailed ? 'text-xs text-red-600 dark:text-red-400' : 'sr-only'}>
        {copyFailed ? '복사하지 못했어요. 문장을 직접 선택해 복사해 주세요.' : copied !== null ? '복사했어요' : ''}
      </p>
      {suggestions.map((text, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07 }}
          className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
              {TONES[i] ?? `제안 ${i + 1}`}
            </span>
            <button
              type="button"
              onClick={() => copy(i, text)}
              aria-label={`${TONES[i] ?? `제안 ${i + 1}`} 문장 복사`}
              className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              {copied === i ? (
                <>
                  <Check size={14} className="text-emerald-500" /> 복사됨
                </>
              ) : (
                <>
                  <Copy size={14} /> 복사
                </>
              )}
            </button>
          </div>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{text}</p>
        </motion.div>
      ))}
    </div>
  )
}

/** AI 응답을 기다리는 동안(최대 약 40초) 보여주는 자리표시 카드 */
export function SuggestionSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-2.5">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">5가지 말투로 다듬는 중이에요…</p>
      {TONES.map((tone) => (
        <div key={tone} className="shimmer rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
          <div className="mb-2 h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="mb-1.5 h-3.5 w-11/12 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3.5 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      ))}
    </div>
  )
}
