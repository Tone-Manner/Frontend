// 토큰 저장소. localStorage에 두므로 XSS가 있으면 탈취될 수 있다(배포 단계에서 재검토).
const ACCESS = 'accessToken'
const REFRESH = 'refreshToken'

export const tokens = {
  access: () => localStorage.getItem(ACCESS),
  refresh: () => localStorage.getItem(REFRESH),
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS, access)
    localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

/** 재발급까지 실패해 로그인 화면으로 돌아가야 할 때 발생시키는 이벤트 */
export const SESSION_EXPIRED_EVENT = 'auth:session-expired'
