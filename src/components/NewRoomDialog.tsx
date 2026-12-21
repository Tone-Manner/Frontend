import { X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { errorMessage } from '../api/client'
import { validateRelation } from '../constants'
import { useModal } from '../hooks/useModal'
import { RelationPicker, type Relation } from './RelationPicker'

interface Props {
  onCreate: (relation: string) => Promise<void>
  onClose: () => void
}

export function NewRoomDialog({ onCreate, onClose }: Props) {
  const [relation, setRelation] = useState<Relation>({ text: '', custom: false })
  const dialogRef = useRef<HTMLDivElement>(null)
  useModal(dialogRef, onClose)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const invalid = validateRelation(relation.text) !== null

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await onCreate(relation.text.trim())
    } catch (err) {
      // 403(무료 한도 초과)은 서버 문구에 방 삭제/업그레이드 안내가 들어 있다
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 8 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 8 }}
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="새 대화 만들기"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl outline-none dark:bg-zinc-900"
      >
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-semibold">누구에게 보낼 말인가요?</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <X size={18} />
          </button>
        </div>
        <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
          대화방을 만들 때 정한 대상은 나중에 바꿀 수 없어요.
        </p>
        <RelationPicker value={relation} onChange={setRelation} />
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={invalid || busy}
          onClick={submit}
          className="mt-5 w-full rounded-xl bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {busy ? '만드는 중…' : '대화 시작'}
        </button>
      </motion.div>
    </motion.div>
  )
}
