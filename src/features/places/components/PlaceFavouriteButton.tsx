import { useFavouritePlace } from '@/features/places/hooks/useFavouritePlace'

interface PlaceFavouriteButtonProps {
  placeId: string
  variant?: 'card' | 'detail'
  className?: string
}

export function PlaceFavouriteButton({
  placeId,
  variant = 'detail',
  className,
}: PlaceFavouriteButtonProps) {
  const { isFavourited, isPending, toggle } = useFavouritePlace(placeId)

  if (variant === 'card') {
    return (
      <button
        type="button"
        aria-label={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
        disabled={isPending}
        onClick={(e) => {
          e.stopPropagation()
          toggle()
        }}
        className={
          className ??
          'absolute top-3 right-3 h-8 w-8 rounded-full bg-on-media/90 backdrop-blur flex items-center justify-center hover:bg-on-media transition-colors disabled:opacity-60'
        }
      >
        <span
          className="material-symbols-outlined text-[18px] text-primary"
          style={{ fontVariationSettings: isFavourited ? "'FILL' 1" : "'FILL' 0" }}
        >
          favorite
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => toggle()}
      className={
        className ??
        `border px-6 py-4 rounded-lg font-label-caps flex items-center gap-2 transition-colors disabled:opacity-60 ${
          isFavourited
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-primary text-primary hover:bg-primary/5'
        }`
      }
    >
      <span
        className="material-symbols-outlined"
        style={{ fontVariationSettings: isFavourited ? "'FILL' 1" : "'FILL' 0" }}
      >
        favorite
      </span>
      {isFavourited ? 'FAVOURITED' : 'FAVORITE'}
    </button>
  )
}
