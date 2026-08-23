// Casual, client-supplied device identifier — persisted in localStorage.
// This is a deterrent against accidental/casual duplicate ordering, NOT a
// security-grade fingerprint: it's trivially cleared or spoofed by a
// determined actor (incognito window, clearing site data, different browser).

const KEY = 'device_id'

export function uuidv4() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  // Fallback for older browsers without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id = uuidv4()
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    // localStorage unavailable (private mode, blocked storage, etc.) — degrade gracefully
    return null
  }
}
