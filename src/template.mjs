import { languages } from './content.mjs'

const base = 'https://airi.moeru.ai/docs'

/** Resolve only known document routes, never a URL supplied by a visitor. */
function destination(locale, page) {
  return `${base}/${locale}/lite/${page}/`
}

/** Keep old app links and chapter bookmarks working without forwarding query parameters. */
export function renderPage(locale, content, page) {
  const title = content.navigation[page]
  const target = destination(locale, page)
  return `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AIRI Lite · ${title}</title>
  <link rel="canonical" href="${target}">
  <script>location.replace('${target}' + location.hash)</script>
  <noscript><meta http-equiv="refresh" content="0; url=${target}"></noscript>
</head>
<body>
  <main><a href="${target}">AIRI Lite · ${title}</a></main>
</body>
</html>`
}

/** Retain the language chooser as a fallback when scripting is unavailable. */
export function renderRootRedirect() {
  const links = Object.entries(languages).map(([locale, { label }]) =>
    `<a lang="${locale}" href="${destination(locale, 'privacy')}">${label}</a>`).join('\n      ')
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AIRI Lite · Privacy Policy</title>
  <link rel="canonical" href="${destination('en', 'privacy')}">
  <script>
    // Limit language detection to supported paths and keep Traditional Chinese for Macau.
    const language = (navigator.language || 'en').toLowerCase()
    const locale = /^zh-(hant|tw|hk|mo)(-|$)/.test(language)
      ? 'zh-Hant' : language.startsWith('zh') ? 'zh-Hans' : language.startsWith('ja') ? 'ja' : 'en'
    location.replace('${base}/' + locale + '/lite/privacy/' + location.hash)
  </script>
</head>
<body>
  <main>
    <h1>AIRI Lite · Privacy Policy</h1>
    <nav aria-label="Languages">
      ${links}
    </nav>
  </main>
</body>
</html>`
}

/** Preserve each locale landing page's original privacy destination in a single hop. */
export function renderLanguageRedirect(locale, content) {
  return renderPage(locale, content, 'privacy')
}
