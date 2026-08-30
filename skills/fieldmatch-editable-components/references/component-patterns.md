# Fieldmatch component patterns

## Required coverage

Wrap every visitor-visible text, link, image, and video with the corresponding SDK component. Keep only layout, styling, interactivity, authorization, calculations, and state in application code. If one of those features renders visible copy or media, wrap that visible value too.

Run `npx fieldmatch-editor-sdk-init` before integration. It creates or supplements `.env.local` with `NEXT_PUBLIC_FIELDMATCH_SITE_ID`, `NEXT_PUBLIC_FIELDMATCH_EDITOR_ORIGIN`, `CMS_INTERNAL_URL`, and `REVALIDATION_SECRET`; supply the deployment-specific values before running the site.

## Server content and local fallbacks

Fetch content on the server and merge it with local defaults. Public requests use `published`; only authenticated preview flows may request `draft` with a server-only token.

```tsx
import { getSiteContent } from '@open_mind/editor-sdk/server'

const defaults = {
  'home.hero.title': 'A reliable local title',
  'home.hero.image': { assetId: 'local', url: '/hero.jpg', alt: 'Product' },
}

const response = await getSiteContent({ siteId, page: 'home', mode: 'published', apiUrl })
const content = { ...defaults, ...response.fields }
```

Handle CMS failures according to the site's availability requirements. A marketing site normally falls back to local or last-known published content rather than exposing a server error.

## Provider

Render one provider around the page region that contains editable fields.

```tsx
<EditorProvider siteId={siteId} page="home" editorOrigin={editorOrigin} initialContent={content}>
  <HomePage />
</EditorProvider>
```

`editorOrigin` must be the exact trusted origin, for example `https://fieldmatch-canvas-editor.vercel.app`.

## Text and button labels

```tsx
<EditableText id="home.hero.title" page="home" label="Hero title" maxLength={90}>
  <h1 className="hero-title">A reliable local title</h1>
</EditableText>

<button type="button" onClick={openDialog}>
  <EditableText id="home.hero.cta.label" page="home" label="CTA label" type="buttonLabel">
    <span>Start now</span>
  </EditableText>
</button>
```

Keep the click behavior on the button. Make the label editable independently.

## Links

```tsx
<EditableLink id="home.hero.cta.href" page="home" label="CTA destination" href="/contact">
  <EditableText id="home.hero.cta.label" page="home" label="CTA label" type="buttonLabel">
    <span>Contact us</span>
  </EditableText>
</EditableLink>
```

Use separate IDs for the URL and visible copy.

## Images

```tsx
<EditableImage
  id="home.hero.image"
  page="home"
  label="Hero image"
  src="/images/hero.jpg"
  alt="Gold ring photographed from the side"
  className="hero-image"
/>
```

Keep meaningful alt text. The editor can select images from the Fieldmatch media library.

## Videos

```tsx
<EditableVideo
  id="home.hero.video"
  page="home"
  label="Hero video"
  src="https://cdn.example.com/hero.mp4"
  muted
  playsInline
  autoPlay
  loop
/>
```

The editable value is a direct HTTP(S) video URL. Video upload, source arrays, captions, and poster editing are not currently provided. Model a poster as a separate `EditableImage` only if the rendering component supports it.

## Preview and security

- Determine preview mode on the server through an authenticated route or signed token.
- Pass only the content snapshot and public editor origin to browser components.
- Add the exact editor origin to CSP with `editorFrameAncestors(editorOrigin)` from `@open_mind/editor-sdk/security`.
- Never use `frame-ancestors *` and never expose a CMS write token in `NEXT_PUBLIC_*`.

## Revalidation

Publishing should call a protected site endpoint that verifies the shared revalidation secret, then invalidates the same tags used by `getSiteContent`. Record the endpoint and verification status in `FIELDMATCH_EDITOR.md` without recording the secret.

## Verification

1. Open the site normally and confirm published/local content renders.
2. Open the Fieldmatch editor and confirm each intended field highlights and can be selected.
3. Edit each supported field type and refresh the preview to confirm the draft persists.
4. Confirm the public site has not changed before publishing.
5. Publish, then confirm revalidation makes the new content public.
6. Inspect the client bundle and network requests for leaked tokens or secrets.
