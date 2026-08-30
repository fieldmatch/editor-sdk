'use client'

import { protocolVersion, type ContentValue, type EditableFieldSchema, type EditorMessage, type FieldType } from './protocol'
import { Children, cloneElement, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactElement, type ReactNode, type VideoHTMLAttributes } from 'react'

interface EditorContextValue {
  enabled: boolean
  content: Record<string, ContentValue>
  register: (schema: EditableFieldSchema) => () => void
  select: (schema: EditableFieldSchema) => void
  hover: (id: string | null) => void
  send: (message: EditorMessage) => void
}
const EditorContext = createContext<EditorContextValue | null>(null)

export interface EditorProviderProps {
  siteId: string
  page: string
  editorOrigin: string
  initialContent: Record<string, ContentValue>
  children: ReactNode
}

export function EditorProvider({ siteId, page, editorOrigin, initialContent, children }: EditorProviderProps) {
  const [enabled, setEnabled] = useState(false)
  const [content, setContent] = useState(initialContent)
  const nonce = useRef<string | undefined>(undefined)
  const schemas = useRef(new Map<string, { schema: EditableFieldSchema; registrations: number }>())
  const register = useCallback((schema: EditableFieldSchema) => {
    const current = schemas.current.get(schema.id)
    schemas.current.set(schema.id, { schema, registrations: (current?.registrations ?? 0) + 1 })
    return () => {
      const registered = schemas.current.get(schema.id)
      if (!registered || registered.registrations <= 1) schemas.current.delete(schema.id)
      else schemas.current.set(schema.id, { ...registered, registrations: registered.registrations - 1 })
    }
  }, [])
  const send = useCallback((message: EditorMessage) => {
    if (!enabled) return
    window.parent.postMessage({ ...message, nonce: nonce.current }, new URL(editorOrigin).origin)
  }, [editorOrigin, enabled])
  const select = useCallback((schema: EditableFieldSchema) => send({ version: protocolVersion, type: 'FIELD_SELECTED', payload: { siteId, page, fieldId: schema.id, fieldType: schema.type } }), [page, send, siteId])
  const hover = useCallback((fieldId: string | null) => send({ version: protocolVersion, type: 'FIELD_HOVERED', payload: { fieldId } }), [send])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('editorMode') !== 'true' || window.parent === window) return
    let stop: (() => void) | undefined
    void import('./runtime').then(({ startEditorRuntime }) => {
      stop = startEditorRuntime({ siteId, page, editorOrigin, schemas: () => [...schemas.current.values()].map(({ schema }) => schema), onMessage(message) {
        if (message.type !== 'EDITOR_INIT') return
        nonce.current = message.nonce ?? ''
        setContent((current) => ({ ...current, ...message.payload.content } as Record<string, ContentValue>))
        setEnabled(true)
      } })
    })
    return () => stop?.()
  }, [editorOrigin, page, siteId])

  useEffect(() => {
    if (!enabled) return
    const origin = new URL(editorOrigin).origin
    const listener = (event: MessageEvent<unknown>) => {
      if (event.origin !== origin || event.source !== window.parent) return
      const candidate = event.data as Partial<EditorMessage>
      if (candidate.type === 'PREVIEW_UPDATE' && candidate.nonce === nonce.current && candidate.payload && 'fieldId' in candidate.payload) {
        const payload = candidate.payload as { fieldId: string; value: ContentValue }
        setContent((current) => ({ ...current, [payload.fieldId]: payload.value }))
      }
    }
    window.addEventListener('message', listener)
    return () => window.removeEventListener('message', listener)
  }, [editorOrigin, enabled])

  const value = useMemo(() => ({ enabled, content, register, select, hover, send }), [content, enabled, hover, register, select, send])
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
}

function useEditable(schema: EditableFieldSchema) {
  const context = useContext(EditorContext)
  useEffect(() => context?.register(schema), [context, schema.id, schema.label, schema.maxLength, schema.page, schema.required, schema.type])
  const interactions = context?.enabled ? {
    onClick: (event: MouseEvent) => { event.preventDefault(); event.stopPropagation(); context.select(schema) },
    onMouseEnter: () => context.hover(schema.id), onMouseLeave: () => context.hover(null),
    'data-agency-editable': schema.id,
  } : {}
  return { context, interactions }
}

const editableStyle: CSSProperties = { outline: '1px solid color-mix(in srgb, #7c3aed 55%, transparent)', outlineOffset: '3px', cursor: 'pointer' }
const emptyEditableStyle: CSSProperties = { display: 'inline-block', minWidth: '8rem', minHeight: '1.5em', backgroundColor: 'color-mix(in srgb, #7c3aed 8%, transparent)' }

function textContent(value: ReactNode): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  const parts = Children.toArray(value)
  return parts.every((part) => typeof part === 'string' || typeof part === 'number') ? parts.join('') : undefined
}

export function EditableText({ id, page, label, type = 'text', maxLength, required, initialValue, children }: { id: string; page: string; label: string; type?: Exclude<FieldType, 'image' | 'video'>; maxLength?: number; required?: boolean; initialValue?: string; children: ReactElement<Record<string, unknown>> }) {
  const existing = children.props as { children?: ReactNode; style?: CSSProperties }
  const fallback = initialValue ?? textContent(existing.children)
  const schema = useMemo(() => ({ id, page, label, type, ...(maxLength ? { maxLength } : {}), ...(required === undefined ? {} : { required }), ...(fallback === undefined ? {} : { initialValue: fallback }) }), [fallback, id, label, maxLength, page, required, type])
  const { context, interactions } = useEditable(schema)
  const value = context?.content[id]
  const renderedValue = typeof value === 'string' ? value : existing.children
  const empty = context?.enabled && renderedValue === ''
  return cloneElement(children, { ...interactions, ...(empty ? { 'aria-label': `${label}: empty field`, title: `${label} — click to add content` } : {}), style: context?.enabled ? { ...existing.style, ...editableStyle, ...(empty ? emptyEditableStyle : {}) } : existing.style }, empty ? '\u00a0' : renderedValue)
}

export function EditableImage({ id, page, label, src, alt, assetId = 'external', className }: { id: string; page: string; label: string; src: string; alt: string; assetId?: string; className?: string }) {
  const schema = useMemo(() => ({ id, page, label, type: 'image' as const, initialValue: { assetId, url: src, alt } }), [alt, assetId, id, label, page, src])
  const { context, interactions } = useEditable(schema)
  const value = context?.content[id]
  const image = value && typeof value === 'object' && 'url' in value ? value as { url: string; alt: string } : { url: src, alt }
  return <img src={image.url} alt={image.alt} className={className} {...interactions} style={context?.enabled ? editableStyle : undefined} />
}

export function EditableVideo({ id, page, label, src, className, style, ...videoProps }: { id: string; page: string; label: string; src: string; className?: string } & Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src' | 'children'>) {
  const schema = useMemo(() => ({ id, page, label, type: 'video' as const, initialValue: src }), [id, label, page, src])
  const { context, interactions } = useEditable(schema)
  const value = context?.content[id]
  return <video {...videoProps} {...interactions} src={typeof value === 'string' ? value : src} className={className} style={context?.enabled ? { ...style, ...editableStyle } : style} />
}

export function EditableLink({ id, page, label, href, children, className }: { id: string; page: string; label: string; href: string; children: ReactNode; className?: string }) {
  const schema = useMemo(() => ({ id, page, label, type: 'link' as const, initialValue: href }), [href, id, label, page])
  const { context, interactions } = useEditable(schema)
  const value = context?.content[id]
  return <a href={typeof value === 'string' ? value : href} className={className} {...interactions} style={context?.enabled ? editableStyle : undefined}>{Children.toArray(children)}</a>
}

export function useEditableContent<T extends ContentValue>(id: string, fallback: T): T {
  const context = useContext(EditorContext)
  return (context?.content[id] as T | undefined) ?? fallback
}
