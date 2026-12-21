import { Menu } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './api/client'
import { chatApi, userApi } from './api/endpoints'
import type { Me, Room } from './api/types'
import { AuthPage } from './components/AuthPage'
import { ChatView } from './components/ChatView'
import { Drawer } from './components/Drawer'
import { NewRoomDialog } from './components/NewRoomDialog'
import { Sidebar } from './components/Sidebar'
import { useAuth } from './hooks/useAuth'

export default function App() {
  const { user, login, signup, logout } = useAuth()
  if (user === null) return <AuthPage onLogin={login} onSignup={signup} />
  // 다른 탭에서 계정이 바뀌면 이전 계정의 화면 상태를 버리도록 key로 다시 만든다
  return <Workspace key={user} onLogout={logout} />
}

function Workspace({ onLogout }: { onLogout: () => void }) {
  const [me, setMe] = useState<Me | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const reloadSeq = useRef(0)

  const reload = useCallback(async () => {
    const seq = ++reloadSeq.current
    try {
      const [profile, list] = await Promise.all([userApi.me(), chatApi.rooms()])
      if (seq !== reloadSeq.current) return // 더 최근에 시작한 불러오기가 있으면 이 결과는 버린다
      setMe(profile)
      setRooms(list)
      setSelectedId((cur) => (cur !== null && list.some((r) => r.id === cur) ? cur : (list[0]?.id ?? null)))
    } catch (err) {
      setNotice(errorMessage(err))
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  async function createRoom(relation: string) {
    const room = await chatApi.createRoom(relation) // 실패하면 다이얼로그가 서버 메시지를 보여준다
    setDialogOpen(false)
    await reload()
    setSelectedId(room.id)
    setDrawerOpen(false)
  }

  async function deleteRoom(id: number) {
    try {
      await chatApi.deleteRoom(id)
      setNotice(null)
    } catch (err) {
      setNotice(errorMessage(err)) // 쿼터 반환이 실패하면 방이 남으므로 같은 요청을 다시 보내면 된다
    }
    await reload()
  }

  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const selected = rooms.find((r) => r.id === selectedId) ?? null

  return (
    <div className="flex h-full">
      {/* 데스크톱: 고정 사이드바 / 모바일: 서랍 */}
      <div className="hidden md:block">
        <Sidebar
          me={me}
          rooms={rooms}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onNew={() => setDialogOpen(true)}
          onDelete={deleteRoom}
          onLogout={onLogout}
        />
      </div>
      {drawerOpen && (
        <Drawer onClose={closeDrawer}>
            <Sidebar
              me={me}
              rooms={rooms}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id)
                setDrawerOpen(false)
              }}
              onNew={() => {
                setDrawerOpen(false)
                setDialogOpen(true)
              }}
              onDelete={deleteRoom}
              onLogout={onLogout}
            />
        </Drawer>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 px-3 py-2.5 md:hidden">
          <button type="button" aria-label="메뉴 열기" onClick={() => setDrawerOpen(true)} className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <Menu size={20} />
          </button>
          <span className="truncate text-sm font-medium">{selected?.relation ?? 'Text Refiner'}</span>
        </header>

        {notice && (
          <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {notice}
          </p>
        )}

        {selected ? (
          <ChatView key={selected.id} room={selected} onRoomGone={reload} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
            <p className="text-xl font-medium">대화를 시작해 볼까요?</p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">누구에게 보낼 말인지 정하면 그 사람에게 맞게 다듬어 드려요.</p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
            >
              새 대화 만들기
            </button>
          </div>
        )}
      </main>

      <AnimatePresence>
        {dialogOpen && <NewRoomDialog onCreate={createRoom} onClose={() => setDialogOpen(false)} />}
      </AnimatePresence>
    </div>
  )
}
