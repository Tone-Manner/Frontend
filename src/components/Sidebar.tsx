import { LogOut, MessageSquare, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Me, Room } from '../api/types'
import { FREE_ROOM_LIMIT } from '../constants'
import { ThemeToggle } from './ThemeToggle'

interface Props {
  me: Me | null
  rooms: Room[]
  selectedId: number | null
  onSelect: (id: number) => void
  onNew: () => void
  onDelete: (id: number) => Promise<void>
  onLogout: () => void
}

export function Sidebar({ me, rooms, selectedId, onSelect, onNew, onDelete, onLogout }: Props) {
  // 삭제는 실수 방지를 위해 한 번 더 눌러야 한다
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)

  async function remove(id: number) {
    setDeleting(id)
    try {
      await onDelete(id)
    } finally {
      setDeleting(null)
      setConfirmId(null)
    }
  }

  return (
    <aside className="flex h-full w-72 flex-col bg-zinc-50 dark:bg-zinc-900">
      <div className="p-3">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-full bg-zinc-200/70 px-4 py-2.5 text-sm font-medium hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          <Plus size={18} /> 새 대화
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2" aria-label="대화 목록">
        {rooms.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-zinc-400">아직 대화가 없어요</p>
        )}
        {rooms.map((room) => {
          const active = room.id === selectedId
          return (
            <div
              key={room.id}
              className={`group flex items-center gap-1 rounded-full pr-1 ${
                active ? 'bg-blue-100/70 dark:bg-blue-500/15' : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(room.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-sm"
                aria-current={active ? 'true' : undefined}
              >
                <MessageSquare size={16} className="shrink-0 text-zinc-400" />
                <span className="truncate">{room.relation || room.title}</span>
              </button>
              {confirmId === room.id ? (
                <button
                  type="button"
                  disabled={deleting === room.id}
                  onClick={() => remove(room.id)}
                  className="rounded-full bg-red-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-60"
                >
                  {deleting === room.id ? '삭제 중' : '삭제 확인'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(room.id)}
                  aria-label={`${room.relation || room.title} 대화 삭제`}
                  className="rounded-full p-2 text-zinc-400 opacity-60 hover:bg-zinc-300/60 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-zinc-700"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          )
        })}
      </nav>

      <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
        {me && (
          <div className="mb-2 px-1 text-xs text-zinc-500 dark:text-zinc-400">
            <p className="truncate">{me.email}</p>
            <p className="mt-0.5">
              {me.status === 'PRO' ? (
                'PRO · 대화 개수 제한 없음'
              ) : (
                <>
                  무료 대화 <b>{me.chatRoomCount}</b> / {FREE_ROOM_LIMIT}개 사용
                </>
              )}
            </p>
          </div>
        )}
        <div className="flex items-center justify-between">
          <ThemeToggle />
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-zinc-500 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <LogOut size={16} /> 로그아웃
          </button>
        </div>
      </div>
    </aside>
  )
}
