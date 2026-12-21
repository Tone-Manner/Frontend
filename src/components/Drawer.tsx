import { useEffect, useRef, type ReactNode } from 'react'
import { useModal } from '../hooks/useModal'

/** 모바일 서랍 메뉴. 화면이 데스크톱 폭으로 넓어지면 닫는다. */
export function Drawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null)
  useModal(panelRef, onClose)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 48rem)') // Tailwind md
    const onChange = () => desktop.matches && onClose()
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 md:hidden" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="메뉴"
        className="relative h-full w-72 outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
