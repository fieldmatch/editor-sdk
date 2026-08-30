# Fieldmatch editor integration

This file is the project-specific source of truth for content connected to `@open_mind/editor-sdk`. Keep it current whenever visitor-visible text, links, images, or videos are added, renamed, moved, or removed. Do not place tokens or secrets here.

## Project configuration

- Site ID: `TODO`
- CMS public URL: `TODO`
- Editor origin: `TODO`
- Editable page keys: `TODO`
- Preview mode implementation: `TODO`
- Revalidation endpoint/status: `TODO`

## Editable field registry

| Field ID | Page | Type | Component/file | Fallback source | Notes |
| --- | --- | --- | --- | --- | --- |
| `TODO` | `TODO` | `text` | `TODO` | `TODO` | `TODO` |

## Integration rules

- Render one `EditorProvider` around the editable area; do not create a provider per field.
- Fetch published content for normal visitors. Fetch draft content only in authenticated preview/editor mode.
- **Mandatory:** use the `$fieldmatch-editable-components` skill whenever adding or changing visitor-visible text, links, images, or videos. Wrap every such item with the matching SDK component.
- Every editable field must have a stable, unique ID such as `home.hero.title` and a meaningful local fallback.
- Do not silently rename or reuse an existing field ID. Treat an ID change as a content migration.
- Use `EditableText` for text, textarea, rich-text strings, and button labels; `EditableLink` for destinations; `EditableImage` for images; and `EditableVideo` for direct video URLs.
- Keep structure, styling, accessibility, behavior, permissions, prices, and application state in code. Their visible text, links, images, and videos remain editable fields.
- When wrapping custom components, make sure the final DOM element receives the props and event handlers supplied by the SDK.
- Image selection supports the Fieldmatch media library. Video currently accepts a direct HTTP(S) URL; video upload and poster editing are not provided by this SDK version.
- Keep the site CSP `frame-ancestors` restricted to the exact Fieldmatch editor origin. Never use a wildcard.

## Verification checklist

- [ ] The normal site renders local or published content without editor query parameters.
- [ ] The preview URL loads inside Fieldmatch and every intended field is highlighted and selectable.
- [ ] Text, link, image, and video fields display the correct editor control.
- [ ] Draft edits survive a refresh and remain invisible on the public site before publishing.
- [ ] Publish updates the public site and triggers revalidation successfully.
- [ ] No CMS token, preview token, or revalidation secret is shipped to the browser.
