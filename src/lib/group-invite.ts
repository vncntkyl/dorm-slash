const joinPath = "/groups/join"

export function isGroupInviteCode(code: string | null): code is string {
  return code !== null && /^[A-Za-z0-9]{20}$/.test(code)
}

export function groupInvitePath(code: string) {
  return `${joinPath}?code=${encodeURIComponent(code)}`
}

export function parseGroupInvite(value: string) {
  const input = value.trim()
  if (isGroupInviteCode(input)) return input

  try {
    const url = new URL(input)
    const code = url.searchParams.get("code")
    if (
      ["https:", "http:"].includes(url.protocol) &&
      url.pathname === joinPath &&
      isGroupInviteCode(code)
    ) {
      return code
    }
  } catch {
    return null
  }
  return null
}

export function groupInviteAuthSearch(code: string) {
  return `?groupInvite=${encodeURIComponent(code)}`
}
