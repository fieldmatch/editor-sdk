import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'

const execute = promisify(execFile)
const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

describe('agent asset installer', () => {
  it('installs idempotently without replacing existing AGENTS.md instructions', async () => {
    const project = await mkdtemp(resolve(tmpdir(), 'fieldmatch-sdk-'))
    temporaryDirectories.push(project)
    await writeFile(resolve(project, 'package.json'), JSON.stringify({
      dependencies: { '@open_mind/editor-sdk': '^0.2.0' },
    }))
    await mkdir(resolve(project, 'app'))
    await writeFile(resolve(project, 'AGENTS.md'), '# Existing project rules\n\nKeep this line.\n')

    const script = resolve(import.meta.dirname, '../scripts/install-agent-assets.mjs')
    const installerEnvironment = { ...process.env, INIT_CWD: project }
    await execute(process.execPath, [script], { env: installerEnvironment })
    await execute(process.execPath, [script], { env: installerEnvironment })

    const agents = await readFile(resolve(project, 'AGENTS.md'), 'utf8')
    const skill = await readFile(resolve(project, '.agents/skills/fieldmatch-editable-components/SKILL.md'), 'utf8')
    const guide = await readFile(resolve(project, 'FIELDMATCH_EDITOR.md'), 'utf8')
    const environment = await readFile(resolve(project, '.env.local'), 'utf8')
    const revalidationRoute = await readFile(resolve(project, 'app/api/revalidate/route.ts'), 'utf8')

    expect(agents).toContain('Keep this line.')
    expect(agents.match(/fieldmatch-editor-sdk:start/g)).toHaveLength(1)
    expect(agents).toContain('**Mandatory:**')
    expect(agents).toContain('$fieldmatch-editable-components')
    expect(skill).toContain('name: fieldmatch-editable-components')
    expect(guide).toContain('# Fieldmatch editor integration')
    expect(environment).toContain('NEXT_PUBLIC_FIELDMATCH_SITE_ID=')
    expect(environment).toContain('REVALIDATION_SECRET=')
    expect(revalidationRoute).toContain('x-agency-signature')
  })
})
