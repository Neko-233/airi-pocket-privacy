# AIRI Lite legacy links

The current [AIRI Lite support and legal documents](https://airi.moeru.ai/docs/en/lite/support/)
are maintained in [moeru-ai/airi-docs](https://github.com/moeru-ai/airi-docs/tree/main/content/en/lite).
Make changes under `content/<locale>/lite/` there.

GitHub Pages serves this repository's `docs/` directory for installed app versions and
existing links. Each localized privacy, terms, or account deletion URL redirects to
its counterpart on the main site. The original wording in `src/content.mjs` is
archival. Only the route list, language names, and navigation labels are used here.

Run `npm run build` to regenerate the pages and `npm run check` to verify them.
Both commands use Node.js without third-party dependencies.
