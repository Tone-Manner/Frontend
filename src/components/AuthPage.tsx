import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { ThemeToggle } from './ThemeToggle'

interface Props {
  onLogin: (email: string, password: string) => Promise<void>
  onSignup: (email: string, password: string) => Promise<void>
}

export function AuthPage({ onLogin, onSignup }: Props) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (isSignup && (password.length < 8 || password.length > 64)) {
      setError('비밀번호는 8~64자로 입력해 주세요.')
      return
    }
    setBusy(true)
    setError(null)
    const trimmed = email.trim()
    let signedUp = false
    try {
      if (isSignup) {
        await onSignup(trimmed, password)
        signedUp = true
      }
      await onLogin(trimmed, password)
    } catch (err) {
      if (signedUp) {
        // 가입은 끝났으므로 같은 입력으로 다시 가입하지 않게 로그인 화면으로 돌린다
        setMode('login')
        setError('가입은 완료됐어요. 로그인해 주세요.')
      } else {
        setError(errorMessage(err))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-full items-center justify-center px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 text-white">
            <Sparkles size={24} />
          </div>
          <h1 className="text-2xl font-semibold">Text Refiner</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            거친 문장을 상대에게 맞는 말투 5가지로 다듬어 드려요
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            autoComplete="email"
            aria-label="이메일"
            placeholder="이메일"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900"
          />
          <input
            type="password"
            required
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            aria-label="비밀번호"
            placeholder={isSignup ? '비밀번호 (8~64자)' : '비밀번호'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-zinc-800 dark:bg-zinc-900"
          />
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {busy ? '처리 중…' : isSignup ? '가입하고 시작하기' : '로그인'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(isSignup ? 'login' : 'signup')
            setError(null)
          }}
          className="mt-4 w-full text-center text-sm text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          {isSignup ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 회원가입'}
        </button>
      </motion.div>
    </div>
  )
}
