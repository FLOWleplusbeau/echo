import { useRef, useState } from 'react'
import { useMutation } from 'convex/react'
import { PlusCircle, Gift, Sticker, Smile, X } from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { formatBytes } from '#/lib/format'

type Pending = { storageId: Id<'_storage'>; name: string; contentType: string; size: number }

export function MessageInput({
  placeholder,
  channelId,
  dmId,
}: {
  placeholder: string
  channelId?: Id<'channels'>
  dmId?: Id<'dms'>
}) {
  const send = useMutation(api.messages.send)
  const setTyping = useMutation(api.presence.setTyping)
  const generateUploadUrl = useMutation(api.messages.generateUploadUrl)
  const [text, setText] = useState('')
  const [pending, setPending] = useState<Array<Pending>>([])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const lastTyped = useRef(0)

  const submit = async () => {
    const content = text.trim()
    if (!content && pending.length === 0) return
    setText('')
    const attachments = pending
    setPending([])
    await send({
      channelId,
      dmId,
      content,
      attachments: attachments.length ? attachments : undefined,
    })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submit()
    }
  }

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value)
    const now = Date.now()
    if (now - lastTyped.current > 2500) {
      lastTyped.current = now
      void setTyping({ channelId, dmId })
    }
  }

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      const uploaded: Array<Pending> = []
      for (const file of Array.from(files)) {
        const url = await generateUploadUrl()
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': file.type },
          body: file,
        })
        const { storageId } = await res.json()
        uploaded.push({
          storageId,
          name: file.name,
          contentType: file.type || 'application/octet-stream',
          size: file.size,
        })
      }
      setPending((p) => [...p, ...uploaded])
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="px-4 pb-6">
      {pending.length > 0 && (
        <div className="mb-1 flex flex-wrap gap-2 rounded-t-lg bg-input px-4 pt-3">
          {pending.map((p, i) => (
            <div
              key={i}
              className="relative flex items-center gap-2 rounded-md bg-sidebar px-3 py-2 text-sm"
            >
              <span className="max-w-40 truncate text-normal">{p.name}</span>
              <span className="text-xs text-muted">{formatBytes(p.size)}</span>
              <button
                onClick={() => setPending((arr) => arr.filter((_, j) => j !== i))}
                className="text-muted hover:text-dnd"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-end gap-3 rounded-lg bg-input px-4">
        <button
          onClick={() => fileRef.current?.click()}
          className="py-3 text-muted hover:text-normal"
          title="Upload a file"
        >
          <PlusCircle size={22} />
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
        <textarea
          rows={1}
          value={text}
          onChange={onChange}
          onKeyDown={onKeyDown}
          placeholder={uploading ? 'Uploading…' : placeholder}
          className="max-h-40 flex-1 resize-none bg-transparent py-3 text-normal placeholder:text-muted focus:outline-none"
        />
        <div className="flex items-center gap-3 py-3 text-muted">
          <Gift size={22} className="hover:text-normal" />
          <Sticker size={22} className="hover:text-normal" />
          <Smile size={22} className="hover:text-normal" />
        </div>
      </div>
    </div>
  )
}
