#!/usr/bin/env node

import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const targetRoot = resolve(process.env.INIT_CWD || process.cwd())
const force = process.argv.includes('--force')
const startMarker = '<!-- fieldmatch-editor-sdk:start -->'
const endMarker = '<!-- fieldmatch-editor-sdk:end -->'
const managedBlock = `${startMarker}
## Fieldmatch editable content

When creating or changing content that should be editable through Fieldmatch, use the \`$fieldmatch-editable-components\` skill installed at \`.agents/skills/fieldmatch-editable-components\`.

Read and maintain \`FIELDMATCH_EDITOR.md\` as the integration registry. Only content explicitly intended for customer editing should use the SDK; keep layout, styling, behavior, authorization, prices, and application state in code unless requirements say otherwise.
${endMarker}`

async function hasDirectDependency() {
  try {
    const manifest = JSON.parse(await readFile(resolve(targetRoot, 'package.json'), 'utf8'))
    return ['dependencies', 'devDependencies', 'optionalDependencies']
      .some((key) => manifest[key]?.['@fieldmatch/editor-sdk'])
  } catch {
    return false
  }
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

  process.stdout.write('[Fieldmatch] Installed agent skill and integration instructions. Restart your coding agent so it reloads AGENTS.md.\n')
}

install().catch((error) => {
  process.stderr.write(`[Fieldmatch] Agent setup skipped: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 0
})

