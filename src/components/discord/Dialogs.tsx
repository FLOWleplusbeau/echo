import { useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { useNavigate } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import { Avatar } from './Avatar'

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg bg-elevated p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-strong">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-normal">
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const inputCls =
  'w-full rounded bg-rail px-3 py-2 text-normal placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-blurple'
const primaryBtn =
  'w-full rounded bg-blurple py-2.5 font-medium text-white hover:bg-blurple-hover disabled:opacity-50'

export function CreateServerDialog({ onClose }: { onClose: () => void }) {
  const createServer = useMutation(api.servers.createServer)
  const joinByInvite = useMutation(api.servers.joinByInvite)
  const navigate = useNavigate()
  const [tab, setTab] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      const serverId =
        tab === 'create'
          ? await createServer({ name: name.trim() || 'My Server' })
          : await joinByInvite({ inviteCode: code.trim() })
      onClose()
      navigate({ to: '/app/guild/$serverId', params: { serverId } })
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={tab === 'create' ? 'Create a server' : 'Join a server'}
      onClose={onClose}
    >
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab('create')}
          className={`flex-1 rounded py-1.5 text-sm font-medium ${tab === 'create' ? 'bg-blurple text-white' : 'bg-rail text-muted'}`}
        >
          Create
        </button>
        <button
          onClick={() => setTab('join')}
          className={`flex-1 rounded py-1.5 text-sm font-medium ${tab === 'join' ? 'bg-blurple text-white' : 'bg-rail text-muted'}`}
        >
          Join
        </button>
      </div>
      {tab === 'create' ? (
        <input
          className={inputCls}
          placeholder="Server name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      ) : (
        <input
          className={inputCls}
          placeholder="Invite code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoFocus
        />
      )}
      <button
        className={`${primaryBtn} mt-4`}
        disabled={busy}
        onClick={submit}
      >
        {busy ? '…' : tab === 'create' ? 'Create Server' : 'Join Server'}
      </button>
    </Modal>
  )
}

export function AddDMDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const results = useQuery(api.users.searchUsers, q.trim() ? { q } : 'skip')
  const openDM = useMutation(api.dms.openDM)
  const navigate = useNavigate()

  const start = async (userId: string) => {
    const dmId = await openDM({ otherUserId: userId })
    onClose()
    navigate({ to: '/app/me/$dmId', params: { dmId } })
  }

  return (
    <Modal title="Start a conversation" onClose={onClose}>
      <input
        className={inputCls}
        placeholder="Search by name…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
      />
      <div className="mt-3 max-h-72 space-y-1 overflow-y-auto scroll-thin">
        {results?.length === 0 && (
          <p className="py-3 text-center text-sm text-muted">No users found.</p>
        )}
        {results?.map((u) => (
          <button
            key={u.userId}
            onClick={() => start(u.userId)}
            className="flex w-full items-center gap-3 rounded px-2 py-2 text-left hover:bg-hover"
          >
            <Avatar name={u.displayName} src={u.avatarUrl} size={32} />
            <span className="font-medium text-normal">{u.displayName}</span>
          </button>
        ))}
      </div>
    </Modal>
  )
}
