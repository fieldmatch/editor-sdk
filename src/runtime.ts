import { parseEditorMessage, protocolVersion, type EditableFieldSchema, type EditorMessage } from './protocol'

export interface RuntimeOptions {
  siteId: string
  page: string
  editorOrigin: string
  schemas: () => EditableFieldSchema[]
  onMessage: (message: EditorMessage) => void
}

export function startEditorRuntime(options: RuntimeOptions): () => void {
  const origin = new URL(options.editorOrigin).origin
  const ready: EditorMessage = { version: protocolVersion, type: 'EDITOR_READY', payload: { siteId: options.siteId, page: options.page } }
  window.parent.postMessage(ready, origin)
  const onWindowMessage = (event: MessageEvent<unknown>) => {
    if (event.origin !== origin || event.source !== window.parent) return
    const message = parseEditorMessage(event.data)
    if (!message || message.type !== 'EDITOR_INIT' || message.payload.siteId !== options.siteId || message.payload.page !== options.page) return
    options.onMessage(message)
    window.parent.postMessage({ version: protocolVersion, nonce: message.nonce, type: 'REGISTER_FIELDS', payload: { siteId: options.siteId, page: options.page, fields: options.schemas() } } satisfies EditorMessage, origin)
  }
  window.addEventListener('message', onWindowMessage)
  return () => window.removeEventListener('message', onWindowMessage)
}
