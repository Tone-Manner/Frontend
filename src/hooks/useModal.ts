import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * 모달의 키보드 동작: 열리면 안으로 포커스를 옮기고, Tab은 안에서만 돌며, Esc로 닫고,
 * 닫히면 원래 있던 곳으로 포커스를 돌려준다. 대상 요소에는 tabIndex={-1}이 필요하다.
 */
export function useModal(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  // onClose가 렌더링마다 새로 만들어져도 포커스를 다시 옮기지 않도록 ref에 담아 둔다
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    node.focus()

    function onKey(e: KeyboardEvent) {
      if (!node || e.isComposing) return // 한글 조합 중의 Esc는 조합 취소이므로 건드리지 않는다
      if (e.key === 'Escape') {
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) {
        e.preventDefault()
        return
      }
      const active = document.activeElement
      const outside = !node.contains(active)
      if (e.shiftKey && (outside || active === first || active === node)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (outside || active === last)) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (previous?.isConnected) previous.focus()
    }
  }, [ref])
}
