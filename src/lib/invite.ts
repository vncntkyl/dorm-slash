export const PENDING_INVITE_CHANGED = "pending-invite-changed"
export const SEND_INVITE_CHANGED = "send-invite-changed"

export function storePendingInvite(code: string) {
  sessionStorage.setItem("u", code)
  // Storage changes do not emit a storage event in the current document.
  window.dispatchEvent(new Event(PENDING_INVITE_CHANGED))
}

export function storeSendInvite(code: string) {
  sessionStorage.setItem("s", code)
  // Storage changes do not emit a storage event in the current document.
  window.dispatchEvent(new Event(SEND_INVITE_CHANGED))
}
