import { useCallback, useEffect, useState } from 'react'
import { authApi } from '../api/endpoints'
import { SESSION_EXPIRED_EVENT, subjectOf, tokens } from '../api/tokens'

function currentUser(): string | null {
  const token = tokens.access()
  return token ? (subjectOf(token) ?? 'unknown') : null
}

/** 로그인 상태. 토큰이 있으면 로그인된 것으로 보고, 만료되면 첫 API 호출에서 재발급 또는 로그아웃 처리된다. */
export function useAuth() {
  /** 로그인한 계정(이메일). 로그인하지 않았으면 null */
  const [user, setUser] = useState(currentUser)

  useEffect(() => {
    const sync = () => setUser(currentUser())
    // storage 이벤트는 다른 탭이 localStorage를 바꿨을 때만 발생한다(로그인, 로그아웃, 계정 전환)
    window.addEventListener('storage', sync)
    window.addEventListener(SESSION_EXPIRED_EVENT, sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(SESSION_EXPIRED_EVENT, sync)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password)
    tokens.set(res.accessToken, res.refreshToken)
    setUser(currentUser())
  }, [])

  // 가입만 한다. 로그인은 화면에서 이어서 호출해, 가입은 됐는데 로그인만 실패한 경우를 구분한다
  const signup = useCallback(async (email: string, password: string) => {
    await authApi.signup(email, password)
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = tokens.refresh()
    tokens.clear()
    setUser(null)
    if (refreshToken) {
      // 서버 로그아웃 실패는 사용자에게 의미가 없다(로컬 토큰은 이미 지웠다)
      await authApi.logout(refreshToken).catch(() => undefined)
    }
  }, [])

  return { user, login, signup, logout }
}
