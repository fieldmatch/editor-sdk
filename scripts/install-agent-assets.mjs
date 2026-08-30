#!/usr/bin/env node

import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const targetRoot = resolve(process.env.INIT_CWD || process.cwd())
const force = process.argv.includes('--force')
const startMarker = '<!-- fieldmatch-editor-sdk:start -->'
const endMarker = '<!-- fieldmatch-editor-sdk:end -->'
const environmentTemplate = `# Fieldmatch visual-editor configuration\n# Fill the blank values. Keep this file out of version control.\nNEXT_PUBLIC_FIELDMATCH_SITE_ID=\nNEXT_PUBLIC_FIELDMATCH_EDITOR_ORIGIN=https://fieldmatch-canvas-editor.vercel.app\nCMS_INTERNAL_URL=https://fieldmatch-canvas-cms.vercel.app\nREVALIDATION_SECRET=\n`
const managedBlock = `${startMarker}
## Fieldmatch editable content

**Mandatory:** before creating or changing any visitor-visible text, link, image, or video, read and use the \`$fieldmatch-editable-components\` skill installed at \`.agents/skills/fieldmatch-editable-components\`. Wrap every such item with the matching Fieldmatch SDK component.

Read and maintain \`FIELDMATCH_EDITOR.md\` as the integration registry. Keep layout, styling, interaction behavior, authorization, calculations, and application state in code; do not use those as a reason to leave their visible text, links, images, or videos unwrapped.
${endMarker}`

async function hasDirectDependency() {
  try {
    const manifest = JSON.parse(await readFile(resolve(targetRoot, 'package.json'), 'utf8'))
    return ['dependencies', 'devDependencies', 'optionalDependencies']
      .some((key) => manifest[key]?.['@open_mind/editor-sdk'])
  } catch {
    return false
  }
}

async function ensureEnvironmentFile() {
  const environmentTarget = resolve(targetRoot, '.env.local')
  let existing = ''
  try {
    existing = await readFile(environmentTarget, 'utf8')
  } catch {
    // Start with the managed defaults when the project has no local environment file.
  }

  const missing = environmentTemplate
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .filter((line) => !new RegExp(`^${line.split('=')[0]}=`, 'm').test(existing))

  if (!existing) {
    await writeFile(environmentTarget, environmentTemplate)
  } else if (missing.length) {
    await writeFile(environmentTarget, `${existing.trimEnd()}\n\n# Fieldmatch visual-editor configuration\n${missing.join('\n')}\n`)
  }
}

async function ensureNextRevalidationRoute() {
  for (const applicationRoot of ['app', 'src/app']) {
    const routeTarget = resolve(targetRoot, applicationRoot, 'api/revalidate/route.ts')
    try {
      await readFile(routeTarget, 'utf8')
      return 'existing'
    } catch {
      try {
        if (!(await stat(resolve(targetRoot, applicationRoot))).isDirectory()) continue
      } catch {
        continue
      }
      await mkdir(dirname(routeTarget), { recursive: true })
      await cp(resolve(packageRoot, 'templates/next-revalidate-route.ts'), routeTarget)
      return 'created'
    }
  }
  return 'not-next-app-router'
}

async function install() {
  if (process.env.FIELDMATCH_SKIP_AGENT_SETUP === '1') return
  if (targetRoot === packageRoot) return
  if (!force && !(await hasDirectDependency())) return

  const skillTarget = resolve(targetRoot, '.agents/skills/fieldmatch-editable-components')
  await mkdir(dirname(skillTarget), { recursive: true })
  await cp(resolve(packageRoot, 'skills/fieldmatch-editable-components'), skillTarget, {
    recursive: true,
    force: true,
  })

  await ensureEnvironmentFile()
  const revalidationRoute = await ensureNextRevalidationRoute()

  const guideTarget = resolve(targetRoot, 'FIELDMATCH_EDITOR.md')
  try {
    await readFile(guideTarget, 'utf8')
  } catch {
    await writeFile(guideTarget, await readFile(resolve(packageRoot, 'templates/FIELDMATCH_EDITOR.md'), 'utf8'))
  }

  const agentsTarget = resolve(targetRoot, 'AGENTS.md')
  let agents = ''
  try {
    agents = await readFile(agentsTarget, 'utf8')
  } catch {
    // A repository-level AGENTS.md is optional until this integration creates one.
  }

  const start = agents.indexOf(startMarker)
  const end = agents.indexOf(endMarker)
  if (start !== -1 && end !== -1 && end >= start) {
    const after = end + endMarker.length
    agents = `${agents.slice(0, start)}${managedBlock}${agents.slice(after)}`
  } else {
    agents = `${agents.trimEnd()}${agents.trim() ? '\n\n' : ''}${managedBlock}\n`
  }
  await writeFile(agentsTarget, agents)

  const routeMessage = revalidationRoute === 'created' ? ' Added app/api/revalidate/route.ts.' : revalidationRoute === 'existing' ? ' Reused the existing revalidation route.' : ''
  process.stdout.write(`[Fieldmatch] Installed the required agent skill, integration instructions, and missing .env.local entries.${routeMessage} Fill NEXT_PUBLIC_FIELDMATCH_SITE_ID and REVALIDATION_SECRET, then restart your coding agent.\n`)
}

install().catch((error) => {
  process.stderr.write(`[Fieldmatch] Agent setup skipped: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 0
})
