# @open_mind/editor-sdk

Publicly downloadable React and Next.js integration SDK for the Fieldmatch visual editor. The package contains only the website-side adapter; access to customer sites and content remains protected by the Fieldmatch CMS authentication and authorization layer.

## Install

```bash
npm install @open_mind/editor-sdk@0.2.1
npx fieldmatch-editor-sdk-init
```

No npm token or custom registry is required. The initializer also creates or supplements `.env.local` without overwriting existing values. Fill in:

```ini
NEXT_PUBLIC_FIELDMATCH_SITE_ID=your-site-id
NEXT_PUBLIC_FIELDMATCH_EDITOR_ORIGIN=https://fieldmatch-canvas-editor.vercel.app
CMS_INTERNAL_URL=https://fieldmatch-canvas-cms.vercel.app
REVALIDATION_SECRET=a-shared-secret-configured-in-the-site-record
```

For a Next.js App Router project, it also creates `app/api/revalidate/route.ts` when that route is absent. Configure the matching revalidation URL and secret in the site's Fieldmatch record. It also:

- installs the repository skill at `.agents/skills/fieldmatch-editable-components`;
- creates `FIELDMATCH_EDITOR.md`, the integration registry and checklist; and
- adds a managed Fieldmatch section to the root `AGENTS.md` without replacing existing instructions.

Restart Codex or another compatible coding agent after the first installation so it reloads `AGENTS.md`. If lifecycle scripts are disabled, run:

```bash
npx fieldmatch-editor-sdk-init
```

Set `FIELDMATCH_SKIP_AGENT_SETUP=1` to opt out of generating agent files.

## Fetch content on the server

```tsx
import { getSiteContent } from '@open_mind/editor-sdk/server'

const response = await getSiteContent({
  siteId: process.env.NEXT_PUBLIC_FIELDMATCH_SITE_ID!,
  page: 'home',
  apiUrl: process.env.FIELDMATCH_CMS_URL,
})

const content = response.fields
```

Normal traffic should use published content. Draft mode requires a server-only preview token; never expose it through a `NEXT_PUBLIC_` variable.

## Add the provider

```tsx
import { EditorProvider } from '@open_mind/editor-sdk/client'

<EditorProvider
  siteId={process.env.NEXT_PUBLIC_FIELDMATCH_SITE_ID!}
  page="home"
  editorOrigin={process.env.NEXT_PUBLIC_FIELDMATCH_EDITOR_ORIGIN!}
  initialContent={content}
>
  {children}
</EditorProvider>
```

Use one provider around the editable page area.

## Mark content as editable

```tsx
import {
  EditableImage,
  EditableLink,
  EditableText,
  EditableVideo,
} from '@open_mind/editor-sdk/client'

<EditableText id="home.hero.title" page="home" label="Hero title">
  <h1>Your local fallback title</h1>
</EditableText>

<EditableText id="home.hero.description" page="home" label="Hero description" type="textarea">
  <p>Your local fallback description.</p>
</EditableText>

<EditableLink id="home.hero.cta.href" page="home" label="CTA destination" href="/contact">
  Contact us
</EditableLink>

<EditableImage
  id="home.hero.image"
  page="home"
  label="Hero image"
  src="/hero.jpg"
  alt="Product on a neutral background"
/>

<EditableVideo
  id="home.hero.video"
  page="home"
  label="Hero video"
  src="https://cdn.example.com/hero.mp4"
  controls
/>
```

Field IDs are persistent content keys. Use stable names such as `page.section.element`; renaming an ID requires a content migration. Every field should retain a useful local fallback.

Image fields support the Fieldmatch media library. Video fields currently accept a direct HTTP(S) URL; this version does not upload video files.

The `$fieldmatch-editable-components` skill is mandatory whenever adding or changing visitor-visible text, links, images, or videos. It ensures every such item is wrapped using the matching SDK component. See the generated `FIELDMATCH_EDITOR.md` for the full integration workflow, CSP, preview, and verification guidance.

## License

The package is publicly downloadable but is not open-source. Use is limited to authorized Fieldmatch customers and unmodified customer integrations. See [LICENSE.md](./LICENSE.md).
