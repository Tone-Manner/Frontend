import { ArrowUp, RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { errorMessage, errorStatus } from '../api/client'
import { chatApi } from '../api/endpoints'
import type { Message, Room } from '../api/types'
import { CONTENT_MAX, CONTENT_MIN } from '../constants'
import { SuggestionCards, SuggestionSkeleton } from './SuggestionCards'

interface Props {
  room: Room
  /** 방이 없어졌거나(404) 목록과 어긋났을 때 목록을 다시 불러오게 한다 */
  onRoomGone: () => void
}

interface Failure {
  text: string
  message: string
  /** 같은 요청을 다시 보내면 성공할 수 있는 실패(AI/내부 서비스 장애, 지연, 네트워크)인지 */
  retryable: boolean
}

export function ChatView({ room, onRoomGone }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0) // 값을 바꾸면 목록을 다시 불러온다
  const [input, setInput] = useState('')
  const [pending, setPending] = useState<string | null>(null) // 전송 중인 사용자 문장
  const [failure, setFailure] = useState<Failure | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let cancelled = false
    chatApi
      .messages(room.id)
      .then((list) => {
        if (cancelled) return
        setMessages(list)
        // "다시 불러오기"로 성공하면 사라진 버튼 대신 입력창으로 포커스를 옮긴다
        if (loadAttempt > 0) textareaRef.current?.focus()
      })
      .catch((err) => {
        if (cancelled) return
        if (errorStatus(err) === 404) onRoomGone()
        setLoadError(errorMessage(err))
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [room.id, onRoomGone, loadAttempt])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, pending, failure])

  // 입력 내용에 맞춰 입력창 높이를 늘린다(최대 8줄 정도)
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [input])

  const sending = pending !== null && failure === null
  const trimmedLength = input.trim().length
  // 목록을 불러오기 전에 보내면 늦게 도착한 목록이 전송 결과를 덮어쓸 수 있다
  const canSend = !loading && loadError === null && !sending && failure === null && trimmedLength >= CONTENT_MIN && input.length <= CONTENT_MAX

  async function send(text: string) {
    setPending(text)
    setFailure(null)
    try {
      const res = await chatApi.send(room.id, text)
      setMessages((prev) => [...prev, res.userMessage, res.aiMessage])
      setPending(null)
      textareaRef.current?.focus()
    } catch (err) {
      const status = errorStatus(err)
      if (status === 404) onRoomGone()
      // 400/404/409는 같은 요청을 반복해도 결과가 같으므로 재시도 대상이 아니다
      const retryable = status === undefined || status === 429 || status === 502 || status === 503 || status === 504
      setFailure({ text, message: errorMessage(err), retryable })
    }
  }

  function reloadMessages() {
    setLoading(true)
    setLoadError(null)
    setLoadAttempt((n) => n + 1)
  }

  function submit() {
    if (!canSend) return
    const text = input.trim()
    setInput('')
    void send(text)
  }

  function cancelFailure() {
    if (failure) setInput(failure.text)
    setFailure(null)
    setPending(null)
    textareaRef.current?.focus()
  }

  const empty = !loading && !loadError && messages.length === 0 && pending === null

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6">
          {loading && <p role="status" className="text-center text-sm text-zinc-400">불러오는 중…</p>}
          {loadError && (
            <div role="alert" className="rounded-xl bg-red-50 p-3 text-center text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={reloadMessages}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-500"
              >
                <RotateCcw size={13} /> 다시 불러오기
              </button>
            </div>
          )}
          {empty && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-20 text-center">
              <p className="text-xl font-medium">
                <span className="bg-gradient-to-r from-blue-500 to-violet-500 bg-clip-text text-transparent">
                  {room.relation}
                </span>
                에게 보낼 말을 적어 보세요
              </p>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                거친 표현도 괜찮아요. 5가지 말투로 다듬어 드려요.
              </p>
            </motion.div>
          )}

          {messages.map((m) => (
            <MessageItem key={m.id} message={m} />
          ))}

          {pending !== null && (
            <>
              <UserBubble text={pending} />
              {failure ? (
                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm dark:border-red-500/30 dark:bg-red-500/10">
                  <p className="text-red-700 dark:text-red-300">{failure.message}</p>
                  <div className="mt-3 flex gap-2">
                    {failure.retryable && (
                      <button
                        type="button"
                        onClick={() => void send(failure.text)}
                        className="flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-500"
                      >
                        <RotateCcw size={13} /> 다시 시도
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={cancelFailure}
                      className="rounded-full px-3.5 py-1.5 text-xs text-zinc-600 hover:bg-red-100 dark:text-zinc-300 dark:hover:bg-red-500/20"
                    >
                      내용 수정하기
                    </button>
                  </div>
                </div>
              ) : (
                <SuggestionSkeleton />
              )}
            </>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-2 focus-within:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900">
          <textarea
            ref={textareaRef}
            value={input}
            rows={1}
            maxLength={CONTENT_MAX}
            disabled={failure !== null}
            aria-label="다듬을 문장"
            placeholder={`${room.relation}에게 보낼 말을 입력하세요`}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // 한글 입력 중 Enter(조합 확정)로 전송되지 않도록 isComposing을 확인한다
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                submit()
              }
            }}
            className="block w-full resize-none bg-transparent px-3 pt-2 text-[15px] outline-none"
          />
          <div className="flex items-center justify-between px-2 pb-1">
            <span className={`text-xs ${input.length >= CONTENT_MAX ? 'text-red-500' : 'text-zinc-400'}`}>
              {input.length} / {CONTENT_MAX}
              {input.length >= CONTENT_MAX && ' · 최대 글자 수예요. 넘는 부분은 입력되지 않아요'}
            </span>
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="전송"
              className="rounded-full bg-blue-600 p-2 text-white hover:bg-blue-500 disabled:bg-zinc-300 dark:disabled:bg-zinc-700"
            >
              <ArrowUp size={18} />
            </button>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-zinc-400">Enter 전송 · Shift+Enter 줄바꿈 · 최소 {CONTENT_MIN}자</p>
      </div>
    </div>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
      <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-md bg-blue-600 px-4 py-2.5 text-[15px] text-white">
        {text}
      </p>
    </motion.div>
  )
}

function MessageItem({ message }: { message: Message }) {
  if (message.role === 'USER') return <UserBubble text={message.content} />
  // suggestions가 비어 있는 AI 메시지(2026-12-17 이전 대화)는 합쳐진 본문을 그대로 보여준다
  if (message.suggestions.length === 0) {
    return (
      <p className="whitespace-pre-wrap rounded-2xl border border-zinc-200 p-4 text-[15px] leading-relaxed dark:border-zinc-800">
        {message.content}
      </p>
    )
  }
  return <SuggestionCards suggestions={message.suggestions} />
}
