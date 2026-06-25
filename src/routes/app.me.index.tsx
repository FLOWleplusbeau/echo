import { createFileRoute } from '@tanstack/react-router'
import { Users } from 'lucide-react'

export const Route = createFileRoute('/app/me/')({ component: FriendsHome })

function FriendsHome() {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-chat">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[#1f2023] px-4 shadow-sm">
        <Users size={22} className="text-muted" />
        <span className="font-semibold text-strong">Friends</span>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center text-center text-muted">
        <div className="mb-4 text-6xl">🛋️</div>
        <p className="max-w-sm">
          It&apos;s quiet for now. Open a conversation from the list, or hit the{' '}
          <span className="font-semibold text-normal">+</span> to start one.
        </p>
      </div>
    </div>
  )
}
