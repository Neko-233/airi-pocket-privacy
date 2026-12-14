import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { languages, localizedContent, pageOrder } from '../src/content.mjs'
import { renderLanguageRedirect, renderPage, renderRootRedirect } from '../src/template.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = resolve(root, 'docs')
const checkOnly = process.argv.includes('--check')

/** Generate the compatibility redirects for all previously published pages. */
async function expectedFiles() {
  const files = new Map([
    ['index.html', renderRootRedirect()],
    ['.nojekyll', ''],
  ])

  for (const [locale, language] of Object.entries(languages)) {
    const content = localizedContent[locale]
    if (!content) throw new Error(`Missing content for ${locale}`)
    for (const page of pageOrder) {
      if (!content.navigation[page]) throw new Error(`Missing ${page} label for ${locale}`)
      files.set(`${locale}/${page}/index.html`, renderPage(locale, content, page))
    }
    files.set(`${locale}/index.html`, renderLanguageRedirect(locale, content))
    if (!language.label) throw new Error(`Missing language label for ${locale}`)
  }

  return files
}

/** Check the canonical URL, scripted redirect and fallback for every legacy route. */
async function validate(files) {
  for (const [path, html] of files) {
    if (!path.endsWith('.html')) continue
    if (!html.includes('<!doctype html>')) throw new Error(`${path}: missing doctype`)
    if (!html.includes('name="viewport"')) throw new Error(`${path}: missing viewport`)
    if (html.includes('undefined')) throw new Error(`${path}: contains undefined content`)
    if (path === 'index.html') continue
    const [locale, slug] = path.split('/')
    const target = `https://airi.moeru.ai/docs/${locale}/lite/${slug === 'index.html' ? 'privacy' : slug}/`
    for (const fragment of [
      `rel="canonical" href="${target}"`,
      `location.replace('${target}' + location.hash)`,
      `content="0; url=${target}"`,
      `<a href="${target}">`,
    ]) {
      if (!html.includes(fragment)) throw new Error(`${path}: missing ${fragment}`)
    }
  }

  const legalPages = [...files.keys()].filter((path) => path.endsWith('/index.html') && path.split('/').length === 3)
  const expectedCount = Object.keys(languages).length * pageOrder.length
  if (legalPages.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} localized legal pages, found ${legalPages.length}`)
  }
}

/** Compares generated pages and binary assets against their sources. */
async function check(files) {
  const mismatches = []
  for (const [path, expected] of files) {
    try {
      const actual = await readFile(resolve(output, path), 'utf8')
      if (actual !== expected) mismatches.push(path)
    } catch {
      mismatches.push(path)
    }
  }
  for (const asset of ['styles.css', 'site.js', 'app-icon.png', 'brand-icon.svg']) {
    const source = await readFile(resolve(root, 'static', asset))
    try {
      const actual = await readFile(resolve(output, 'assets', asset))
      if (!actual.equals(source)) mismatches.push(`assets/${asset}`)
    } catch {
      mismatches.push(`assets/${asset}`)
    }
  }
  if (mismatches.length) throw new Error(`Generated output is stale: ${mismatches.join(', ')}`)
}

/** Rebuilds the generated Pages output and copies the shared assets. */
async function build(files) {
  await rm(output, { recursive: true, force: true })
  for (const [path, contents] of files) {
    const destination = resolve(output, path)
    await mkdir(dirname(destination), { recursive: true })
    await writeFile(destination, contents)
  }
  await mkdir(resolve(output, 'assets'), { recursive: true })
  await cp(resolve(root, 'static', 'styles.css'), resolve(output, 'assets', 'styles.css'))
  await cp(resolve(root, 'static', 'site.js'), resolve(output, 'assets', 'site.js'))
  await cp(resolve(root, 'static', 'app-icon.png'), resolve(output, 'assets', 'app-icon.png'))
  await cp(resolve(root, 'static', 'brand-icon.svg'), resolve(output, 'assets', 'brand-icon.svg'))
}

const files = await expectedFiles()
await validate(files)
if (checkOnly) await check(files)
else await build(files)
console.log(`${checkOnly ? 'Checked' : 'Built'} ${Object.keys(languages).length * pageOrder.length} localized legal pages.`)
