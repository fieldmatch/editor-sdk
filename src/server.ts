import type { ContentResponse } from './protocol'

export interface GetSiteContentOptions {
  siteId: string
  page: string
  mode?: 'published' | 'draft'
  apiUrl?: string
  previewToken?: string
  fetcher?: typeof fetch
}

export async function getSiteContent(options: GetSiteContentOptions): Promise<ContentResponse> {
  const mode = options.mode ?? 'published'
  if (mode === 'draft' && !options.previewToken) throw new Error('A preview token is required for draft content.')
  const apiUrl = options.apiUrl ?? process.env.CMS_INTERNAL_URL ?? process.env.NEXT_PUBLIC_CMS_URL
  if (!apiUrl) throw new Error('CMS API URL is not configured.')
  const request = options.fetcher ?? fetch
  const response = await request(`${apiUrl}/api/v1/sites/${encodeURIComponent(options.siteId)}/pages/${encodeURIComponent(options.page)}/content?mode=${mode}`, {
    headers: options.previewToken ? { authorization: `Bearer ${options.previewToken}` } : undefined,
    cache: mode === 'draft' ? 'no-store' : 'force-cache',
    ...(mode === 'published' ? { next: { tags: [`agency-site:${options.siteId}`, `agency-page:${options.siteId}:${options.page}`], revalidate: 300 } } : {}),
  } as RequestInit)
  if (!response.ok) throw new Error(`Content request failed (${response.status}).`)
  return response.json() as Promise<ContentResponse>
}
