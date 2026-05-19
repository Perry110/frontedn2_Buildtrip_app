import { useState } from 'react'

interface SharePlaceButtonProps {
  placeId: string
  placeName?: string
  className?: string
}

function buildPlaceShareUrl(placeId: string): string {
  if (typeof window === 'undefined') return `/places/${placeId}`
  return `${window.location.origin}/places/${placeId}`
}

export function SharePlaceButton({
  placeId,
  placeName,
  className,
}: SharePlaceButtonProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const shareUrl = buildPlaceShareUrl(placeId)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      const input = document.createElement('input')
      input.value = shareUrl
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCopied(false)
          setOpen(true)
        }}
        className={
          className ??
          'border border-primary text-primary px-6 py-4 rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/5 transition-colors'
        }
      >
        <span className="material-symbols-outlined">share</span>
        SHARE
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[90] bg-scrim/45 flex items-center justify-center px-4"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <SharePlaceDialog
            placeName={placeName}
            shareUrl={shareUrl}
            copied={copied}
            onClose={() => setOpen(false)}
            onCopy={() => void copyLink()}
          />
        </div>
      )}
    </>
  )
}

function SharePlaceDialog({
  placeName,
  shareUrl,
  copied,
  onClose,
  onCopy,
}: {
  placeName?: string
  shareUrl: string
  copied: boolean
  onClose: () => void
  onCopy: () => void
}) {
  return (
    <div
      className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant shadow-xl rounded-2xl overflow-hidden"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-labelledby="share-place-title"
    >
      <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
        <h3
          id="share-place-title"
          className="font-headline-md text-primary uppercase tracking-wide"
        >
          Share place
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-on-surface-variant hover:text-primary"
          aria-label="Close"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      <div className="px-6 py-5 space-y-4">
        {placeName && (
          <p className="text-sm text-on-surface-variant">
            Share link to <span className="font-semibold text-on-surface">{placeName}</span>
          </p>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 min-w-0 px-3 py-2 text-sm border border-outline-variant bg-surface-container-low rounded-lg text-on-surface"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            onClick={onCopy}
            className="shrink-0 px-4 py-2 bg-primary text-on-primary font-label-caps text-[10px] tracking-widest uppercase rounded-lg hover:bg-primary-strong transition-colors"
          >
            {copied ? 'COPIED' : 'COPY'}
          </button>
        </div>
        <p className="text-xs text-on-surface-variant">
          Anyone with this link can open the place detail page (sign-in may be required).
        </p>
      </div>
    </div>
  )
}
