export function editorFrameAncestors(editorOrigin: string): string {
  const origin = new URL(editorOrigin).origin
  return `frame-ancestors 'self' ${origin}`
}
