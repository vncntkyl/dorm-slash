import { useMemo } from "react"
import multiavatar from "@multiavatar/multiavatar/esm"
import { cn } from "@/lib/utils"

interface UserAvatarProps {
  seed: string
  className?: string
}

export default function UserAvatar({ seed, className }: UserAvatarProps) {
  const svg = useMemo(() => multiavatar(seed), [seed])

  const src = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    [svg]
  )

  return (
    <img
      src={src}
      alt="User avatar"
      className={cn("block size-full rounded-full object-contain", className)}
    />
  )
}
