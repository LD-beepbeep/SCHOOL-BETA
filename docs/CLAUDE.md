# AI assistant working rules

1. Read `ARCHITECTURE.md` first and use it to identify the narrowest file or files relevant to the task. Read only those targets and their direct dependencies; do not load every file in `js/` or `css/` by default.
2. Follow `docs/ROADMAP.md` and preserve its requirements: do not add Unicode emoji to the UI; use Font Awesome icons only; use in-app dialogs instead of native browser `alert`, `confirm`, or `prompt`; preserve the existing glassmorphism design language. If you see any feature requests in the roadmap you can already find in the code, please let me know, but it is probably not visible for me.
3. Keep changes targeted and preserve existing behavior, user data, and the CSS/JavaScript load order documented in `ARCHITECTURE.md`.
4. For large files, make focused edits and provide a small diff or relevant snippet in explanations. Do not rewrite or reproduce an entire large file when a targeted change is sufficient.
5. Run the smallest relevant validation, including a Node syntax check for changed JavaScript. Update `ARCHITECTURE.md` when files, loading order, persistence, or Firestore structure changes.
6. If any CSS, JS, or HTML file is modified, bump the cache version in the service worker (sw.js) if needed so changes appear immediately without hard-refresh issues."
