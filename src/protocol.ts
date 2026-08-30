import { z } from 'zod'

export const fieldTypes = ['text', 'textarea', 'richText', 'image', 'video', 'link', 'buttonLabel'] as const
export type FieldType = (typeof fieldTypes)[number]

export type ImageValue = { assetId: string; url: string; alt: string }
export type ContentValue = string | ImageValue | Record<string, unknown>

export const fieldSchema = z.object({
  id: z.string().min(3).max(160).regex(/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i),
  page: z.string().min(1).max(80),
  label: z.string().min(1).max(120),
  type: z.enum(fieldTypes),
  required: z.boolean().optional(),
  maxLength: z.number().int().positive().max(20_000).optional(),
  initialValue: z.unknown().optional(),
})
export type EditableFieldSchema = z.infer<typeof fieldSchema>

export interface ContentResponse {
  siteId: string
  page: string
  mode: 'published' | 'draft'
  fields: Record<string, ContentValue>
  schemas: EditableFieldSchema[]
  updatedAt: string
}

export const protocolVersion = 1 as const
const envelope = z.object({ version: z.literal(protocolVersion), nonce: z.string().optional() })

export const editorMessageSchema = z.discriminatedUnion('type', [
  envelope.extend({ type: z.literal('EDITOR_READY'), payload: z.object({ siteId: z.string(), page: z.string() }) }),
  envelope.extend({ type: z.literal('EDITOR_INIT'), payload: z.object({ siteId: z.string(), page: z.string(), permissions: z.array(z.enum(['preview', 'edit'])), content: z.record(z.string(), z.unknown()) }) }),
  envelope.extend({ type: z.literal('REGISTER_FIELDS'), payload: z.object({ siteId: z.string(), page: z.string(), fields: z.array(fieldSchema) }) }),
  envelope.extend({ type: z.literal('FIELD_SELECTED'), payload: z.object({ siteId: z.string(), page: z.string(), fieldId: z.string(), fieldType: z.enum(fieldTypes) }) }),
  envelope.extend({ type: z.literal('FIELD_HOVERED'), payload: z.object({ fieldId: z.string().nullable() }) }),
  envelope.extend({ type: z.literal('PREVIEW_UPDATE'), payload: z.object({ fieldId: z.string(), value: z.unknown() }) }),
  envelope.extend({ type: z.literal('CONTENT_SAVED'), payload: z.object({ fieldId: z.string(), savedAt: z.string() }) }),
  envelope.extend({ type: z.literal('NAVIGATE_PAGE'), payload: z.object({ page: z.string(), href: z.string() }) }),
])
export type EditorMessage = z.infer<typeof editorMessageSchema>

export function parseEditorMessage(value: unknown): EditorMessage | null {
  const parsed = editorMessageSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
