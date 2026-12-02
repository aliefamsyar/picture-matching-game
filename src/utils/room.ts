export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export function buildInviteUrl(roomCode: string, pathname?: string): string {
  if (typeof window === 'undefined') return ''
  const url = new URL(window.location.href)
  if (pathname) {
    url.pathname = pathname
  }
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', roomCode.trim().toUpperCase())
  return url.toString()
}
