---
name: fieldmatch-editable-components
description: Integrate or update React and Next.js components that should be editable through @open_mind/editor-sdk. Use when creating editable text, headings, descriptions, button labels, links, images, videos, or page-level Fieldmatch content wiring. Do not use for layout-only or backend-only changes.
---

# Fieldmatch Editable Components

Connect every visitor-visible text, link, image, and video to Fieldmatch while preserving the site's structure, design, accessibility, and local fallbacks.

## Workflow

1. This skill is mandatory whenever a visitor-visible text, link, image, or video is created or changed. Read `FIELDMATCH_EDITOR.md` first. If it is absent, run `npx fieldmatch-editor-sdk-init` before integrating fields.
2. Inspect the installed SDK version, existing server content fetch, preview handling, and nearest `EditorProvider`. Reuse one provider around the editable page area; never add a provider per field.
3. Wrap every visitor-visible text, link, image, and video. Keep layout, CSS, component behavior, authorization, prices, calculated values, and application state in code, but still wrap the visible labels, copy, links, images, and videos that those features render.
4. Assign each field a stable, unique ID in `page.section.element` form. Do not silently rename or reuse IDs. An ID rename is a content migration.
5. Choose the matching SDK component and preserve the original DOM semantics, classes, accessibility attributes, behavior, and meaningful local fallback.
6. Update the field registry in `FIELDMATCH_EDITOR.md` with every ID, page, type, source component, fallback, and limitation.
7. Verify normal rendering, editor selection, draft persistence, publish behavior, revalidation, and secret handling.

## Map content to components

- Heading, short label, or inline text: `EditableText` with `type="text"`.
- Paragraph or multiline copy: `EditableText` with `type="textarea"`.
- Formatted copy: `EditableText` with `type="richText"`. This SDK version transports a string, not a structured rich-text document; do not promise unsupported formatting controls.
- Button text: `EditableText` with `type="buttonLabel"` around the label element. Keep button behavior in code.
- Link destination: `EditableLink`. Make the visible label a separate `EditableText` field when both should be editable.
- Image: `EditableImage`, with a useful `src` and accurate `alt` fallback. The editor supports Fieldmatch media-library image selection.
- Video: `EditableVideo`, with a direct HTTP(S) `src`. The current SDK edits the URL only; it does not upload videos or edit poster images.

Read [references/component-patterns.md](references/component-patterns.md) whenever implementing markup, the provider, preview mode, CSP, or revalidation.

## Invariants

- Fetch published content for public traffic and draft content only through authenticated preview mode.
- Never expose preview tokens, CMS secrets, or revalidation secrets to browser code.
- Restrict `frame-ancestors` to the exact Fieldmatch editor origin; do not use wildcards.
- Keep a meaningful local value inside every editable component so the site remains usable before registration or during CMS outages.
- For a custom child component, verify it forwards the SDK's props and event handlers to the final DOM element.
- Do not modify the SDK's installed source inside a customer repository. Extend the customer's integration code or request an SDK change from Fieldmatch.
