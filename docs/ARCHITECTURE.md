# Architecture guide

## Asset loading

`index.html` loads external UI assets in the head, then base styles and feature stylesheets in cascade order. Its module scripts execute in document order: `script.js` initializes Firebase and the shared `window.DB` store before the feature bundles; inline startup and service-worker registration scripts follow those modules.

The head first preloads Font Awesome CSS and `script.js?v=3`, then loads the Tailwind CDN script, deferred Phosphor Icons script, Font Awesome stylesheet, Google Fonts stylesheet, and deferred PDF.js script, followed by local styles.

### CSS order

1. `styles.css`
2. `mobile.css`
3. `css/early-ui.css` — source order: `patches9.css` through `patches14.css`.
4. `css/features-forum.css` — source order: `features.css`, `forum.css`, then `patches16.css` through `patches26.css`.
5. `css/worksheet-whiteboard.css` — source order: `patches27.css` through `patches39.css`.
6. `css/settings-routines.css` — source order: `patches41.css` through `patches52.css`.
7. `css/worksheet-flashcards.css` — source order: `patches54.css` through `patches63.css`.
8. `css/ai-login-community.css` — source order: `patches65.css` through `patches70.css`.
9. `css/settings-hub.css` — Settings hub, Theme Profiles UI, Feedback Board, forum theme cards, and the self-hosted OpenDyslexic `@font-face` (fonts are in `fonts/`).

The seven feature stylesheets are deferred with `media="print"` and switched to `all` on load. The same seven files are listed in the `<noscript>` fallback.

### JavaScript order

1. `script.js?v=3` — Firebase initialization, authentication, user-data migration, and shared database state.
2. `js/grades-forum-core.js` — source order: `features.js`, `forum.js`, `patches.js`, `forum_fix.js`, `patches3.js`–`patches8.js`, `fix_banned.js`, `fix_localstorage.js`, `fix_subthreads.js`.
3. `js/settings-search-widgets.js` — source order: `patches9.js`–`patches13.js`, `widgets_patch.js`.
4. `js/profile-tasks-attendance.js` — source order: `patches14.js`–`patches20.js`.
5. `js/worksheet-attendance.js` — source order: `patches21.js`–`patches26.js`.
6. `js/worksheet-whiteboard.js` — source order: `patches27.js`–`patches34.js`.
7. `js/worksheet-performance.js` — source order: `patches35.js`–`patches40.js`.
8. `js/settings-profile-routines.js` — source order: `patches41.js`–`patches49.js`.
9. `js/settings-flashcards.js` — source order: `patches50.js`–`patches56.js`.
10. `js/whiteboard-flashcards-settings.js` — source order: `patches57.js`–`patches64.js`.
11. `js/ai-login-community.js` — source order: `patches65.js`–`patches70.js`.
12. `js/typography-themes.js` — typography/accessibility preferences and Theme Profiles engine (`window.SOS`), no UI.
13. `js/settings-hub.js` — reorganized Settings, live search, and the Theme / Typography / Accessibility / About pages. Needs `window.SOS` and the settings DOM built by the earlier scripts.
14. `js/feedback-board.js` — Feedback Board view and forum theme sharing (module with its own Firebase 10.12.0 imports).

The inline scripts at the end of `index.html` configure whiteboard defaults, mobile navigation, and service-worker registration after the feature modules. There are no other HTML entrypoints that load these feature bundles.
The former `patches2.js` forum-filter copy was not loaded by any entrypoint and has been removed.

## Feature files

Names below are the principal functions/hooks and representative DOM targets, not an exhaustive API or selector inventory. Most application state goes through `window.DB`; `script.js` persists that state to `users/{uid}` in Firestore and keeps a localStorage cache/fallback.

### CSS

| File | Purpose | Main selectors | Functions / persistence |
|---|---|---|---|
| `css/early-ui.css` | Earlier theme, settings, forum-search, and widget refinements. | `#p11-search-box`, `#p11-search-input-row`, `#p12-nav-search`, `.p10-stab-nav-btn`, `.formula-pill`, `.widget-item` | CSS only; no storage. |
| `css/features-forum.css` | Feature-pack, forum, routine, attendance, and early worksheet styles. | `#forum-fab`, `#full-task-list`, `#view-worksheet`, `#p19-ws-board`, `.music-card`, `.p19-ws-block`, `.task-drag-handle` | CSS only; no storage. |
| `css/worksheet-whiteboard.css` | Worksheet blocks, whiteboard tools, resize handles, and related fixes. | `#view-whiteboard`, `#p19-ws-board`, `#wb-grid-overlay`, `#wb-sticky-color-picker`, `.p19-ws-block`, `.p28-resize-handle`, `.p28-checklist-block` | CSS only; no storage. |
| `css/settings-routines.css` | Settings/profile layouts, routine and grade controls, and mind-map polish. | `#modal-profile`, `#p42-profile-sections`, `#p43-settings-profile-sections`, `#p48-tasks-section`, `#wb-mindmap-svg`, `.settings-row` | CSS only; no storage. |
| `css/worksheet-flashcards.css` | Later worksheet formula styling, flashcard stars, focus mode, and settings visibility. | `#p46-widgets-section`, `#p48-whiteboard-section`, `#p24-ws-print-btn`, `#p58-study-star-btn`, `.p19-ws-block`, `.p63-focus-mode`, `.p56-star-btn` | CSS only; no storage. |
| `css/ai-login-community.css` | AI sidebar, login/onboarding, calculator, Brain Dump, flashcard sharing, and study-mode styles. | `#login-overlay`, `#note-groq-chat-panel`, `#widget-brain-dump`, `#p68-ggb-close`, `.p67-login-wrap`, `.p70-mode-opt` | CSS only; no storage. |

### JavaScript

| File | Purpose | Main functions / hooks | Main DOM targets | Firestore and localStorage |
|---|---|---|---|---|
| `js/grades-forum-core.js` | Feature-pack, grades, music, formulas, notes, forum, and their compatibility/fix layers. | `initMusic`, `renderFormulas`, `renderGrades`, `forumInit`, `forumOpenPost`, `forumSubmitPost`, `forumSubmitReply`, `renderMathInFormulas` | `#forum-post-list`, `#forum-thread-content`, `#note-toolbar`, `#view-grades`, `#music-player-frame` | Collections: `forum_posts` and `forum_posts/{postId}/replies`, `shared_notes`, `config/moderation`. Keys include `os_tasks`, `os_notes`, `os_decks`, `os_formulas`, `os_exams`, `os_events`, `os_subjects`, `os_music_custom`, `os_theme`, `_sos_banned`. |
| `js/settings-search-widgets.js` | Settings UI, weather/formula library, global search, personalization, and widget controls. | `_fetchWeather`, `_renderWeatherWidget`, `_p11openSearch`, `_p9FlSearch`, `_p9SwitchPage`, `_wpBuildModal`, `_wpToggle` | `#weather-inner`, `#p11-search-overlay`, `#view-settings`, `#view-dashboard`, `#widget-exams` | Collection: `feedback`. Keys include `os_widgets`, `os_tasks`, `os_notes`, `os_decks`, `os_formulas`, `os_exams`, `p9_*`, `p10_*`, `p11_*`, `p12_*`, `p13_*`. |
| `js/profile-tasks-attendance.js` | Profile/task patches, attendance and routine tools, formula solver, and user preferences. | `renderTasks`, `forumSubmitPost`, `forumSubmitReply`, `p16_renderRoutine`, `p16_renderAttendance`, `_p20_renderRoutine` | `#profile-name-input`, `#widget-habits`, `#p16-fv-rows`, `#p19-ws-board` | Collections: `forum_posts` and `forum_posts/{postId}/replies`. Keys include `os_tasks`, `os_personalise`, `os_attend_courses`, `os_attend_log`, `os_habit_log`, `os_routine`, `os_worksheet`, `os_task_order`, `p12_*`, `p13_*`. |
| `js/worksheet-attendance.js` | Attendance calendar, worksheet formula library, task drag-and-drop, and whiteboard shortcuts. | `_p21_taskDnD`, `_p21_attendanceCalendar`, `_p24_*`, `_p26_formulaLibrary`, `p19_wbOpenPicker` | `#full-task-list`, `#widget-habits`, `#p19-ws-add-btn-fixed`, `#p24-formula-search-inp`, `#wb-kbd-hint` | Uses `window.DB` keys `os_attend_courses`, `os_attend_log`, `os_habit_log`, `os_task_order`, `os_worksheet`, `os_wb_stickies_*`; no direct collection calls. |
| `js/worksheet-whiteboard.js` | Worksheet block types/editor and whiteboard fullscreen, grid, sticky-note, image, and mind-map fixes. | `_p27_newBlockTypes`, `_p28_*`, `_p29_*`, `_p32_*`, `_p33_*`, `_p34_*`, `p19_wbRender` | `#p19-ws-board`, `#p28-formula-grid`, `#p29-create-formula-form`, `#wb-grid-overlay`, `#wb-sticky-color-picker`, `#view-whiteboard` | Uses `window.DB` keys `os_worksheet`, `os_worksheet_title`, `os_formulas`, `os_notes`, `os_wb_stickies_*`; no direct collection calls. |
| `js/worksheet-performance.js` | Worksheet print/resize fixes and app performance, persistence, and interaction guards. | `_p35_hookSvBar`, `_p35_fixPrintBtn`, `_p36_gridColorSync`, `_p37_*`, `_p38_*`, `_p39_*`, `_p40_*` | `#p19-ws-board`, `#p36-nst-row`, `#p36-startup-section`, `#p36-wb-section` | Uses `window.DB` keys plus `os_notes_sidebar_hidden`, `os_wb_bg_*`, `p13_task_style`, `p36_*`, `p37_hint_dismissed`; no direct collection calls. |
| `js/settings-profile-routines.js` | Recurring routines, multiple worksheets, grading settings, profile UI, and settings reorganization. | `_p41ws*`, `p16_saveRoutine`, `_p42getGradeSystem`, `_p42formatGrade`, `_p43_*`, `_p49_*` | `#modal-settings`, `#view-grades`, `#p42-picker-sec`, `#p42-profile-sections`, `#p16-re-colors` | Uses `window.DB` keys including `os_routine`, `os_grade_system`, `os_ws_list`, `os_ws_active`, `os_worksheet_*`, `os_profile`, `os_pomo_times`, and `os_task_*`; no direct collection calls. |
| `js/settings-flashcards.js` | Settings/profile preference refinements and flashcard-list star controls. | `_p50_dedupeChecklist`, `_p51_*`, `_p52_*`, `_p53_*`, `_p56toggleCardStar`, `renderCardList` | `#modal-settings`, `#p42-picker-sec`, `#p53-wb-appearance-section`, `.p56-star-btn` | Uses `window.DB` keys including `os_profile`, `os_lang`, `os_font_scale`, `os_theme`, `os_reduce_motion`, `os_compact_mode`, `os_startup_tab`, `os_task_*`, `os_cal_*`, `os_wb_*`; no direct collection calls. |
| `js/whiteboard-flashcards-settings.js` | Mind-map renderer, flashcard study/list stars, settings cleanup/sync, and focus mode. | `_p57_init`, `_p58toggleCardStar`, `_removeWbSettingsNodes`, `_p63_*`, `_p64_*`, `showStudyCard`, `renderCardList` | `#wb-mindmap-svg`, `#cards-study-view`, `#p58-study-star-btn`, `#p46-widgets-section`, `#widget-habits` | Uses `window.DB` keys including `os_decks`, `os_worksheet`, `os_timer_sound`, `os_pomo_times`, `os_wb_default_bg`, `os_wb_pen_color`, `p63_focus_mode`; no direct collection calls. |
| `js/ai-login-community.js` | AI sidebar, authentication/login, onboarding, Brain Dump, calculator, and community flashcards. | `_p65_init`, `_p66_comprehensive_init`, `_p67_*`, `_p68_*`, `_p69_*`, `_p70_*`, `_p70openCommunity` | `#login-overlay`, `#notes-list`, `#p68-bd-toggle`, `#p68-calc-inner`, `#p68-ggb-close`, `#cards-study-view` | Collection: `publicDecks`. Keys include `os_notes_groq_cfg`, `os_task_lists`, `os_active_task_list`, `os_onboarding_complete`, `p67_bd_draft`, `p67_pomo_stats`, `p68_bd_draft`, `sos_last_version`, `studentos_guest`. |

## Firestore data model

- `users/{uid}` — one document per account; stores the user's application state as fields (including `os_*` data and settings), synced by `script.js`. The app imports/migrates localStorage values into this document.
- `forum_posts/{postId}` — forum posts, votes, moderation/report fields, and reply counters.
- `forum_posts/{postId}/replies/{replyId}` — replies and nested-reply metadata for a post.
- `shared_notes/{shareId}` — note collaboration/share documents.
- `config/moderation` — moderation configuration document, including banned words.
- `feedback/{feedbackId}` — user feedback submissions.
- `publicDecks/{deckId}` — community-shared flashcard decks and voting data.

## Startup, splash and login (notes)

- `index.html` contains a static splash (`#sos-splash`) with inline critical CSS and a tiny inline controller that defines `window.sosHideSplash()`. `script.js` calls it from the single `onAuthStateChanged` handler: when auth resolves to "signed out" (login card ready) and after `initApp()` for signed-in users. Timers show a "taking longer" hint at 8s (with a Reload button) and force-hide at 25s. The older JS-created splash in `js/ai-login-community.js` (`#p69-splash`) skips itself when `#sos-splash` exists.
- The Tailwind CDN script is `defer`red so it no longer blocks first paint.
- There must be exactly one `onAuthStateChanged` handler in `script.js`. The handler must not overwrite `#login-overlay`'s innerHTML (it holds the login UI needed after sign-out).
- Login visibility: the original card is hidden via head styles and replaced by `.p67-login-wrap` / `.p69-login-wrap` from `js/ai-login-community.js`. Any rule that hides `#login-overlay > .relative.z-10` must exclude both wrap classes (the p70 override uses `html #login-overlay>.relative.z-10.p69-login-wrap` to out-rank them).
- Theme: `color-scheme` is declared at the end of `css/ai-login-community.css` (dark on `:root`, light on `[data-theme="light"]`) so native menus follow the theme. `--glass-border` is a full `1px solid ...` shorthand in dark but a bare colour in light (`css/ai-login-community.css` light block); use `--glass-border-color` when you need the colour alone.

## Onboarding, About and icons (notes)

- **Onboarding** lives in `js/ai-login-community.js` (`window.sosStartOnboarding`, markup/CSS prefix `sos-ob-*`, styles at the end of `css/ai-login-community.css`). The first-run gate lives in `script.js`: `_sosOnboardingNeeded()` / `_sosReveal()`. For signed-in users it runs before the splash is hidden, and for guests `p67_guestMode()` starts it before the login overlay is hidden, so the dashboard is never visible first. Its backdrop is opaque on purpose. The "done" flag is `localStorage.sos_onboarding_done` (guests) plus `os_onboarding_complete` in the user document (synced). Theme and accent go through `setThemeMode()` / `setAccent()` (shared `currentTheme` state), so the Settings toggles keep working. Settings > About has a "Replay onboarding" button.
- **Settings > About** is `#p10-page-about` in `js/settings-search-widgets.js` (project summary, links to the repo / Privacy Policy / Changelog / AGPL-3.0, APA and BibTeX citation with copy buttons via `sosCopyCitation`). Styles: `.sos-about-*` in `css/ai-login-community.css`. The older `#p9-page-about` is not shown.
- **GitHub sign-in** is `signInWithGitHub()` in `script.js` (same Firebase 10.12.0 module as Google). Do not dynamically import another firebase-auth version: it has its own empty app registry.
- **Icons instead of emoji**: no Unicode emoji in the UI. `script.js` provides `sosIconHtml()`, `sosIconName()`, `SOS_AVATAR_VALUES`, `SOS_DECK_ICONS` and `sosNormalizeProfile()`. Avatars are stored as `__fa:fa-solid fa-name`; deck icons as `fa-name`; notes stickers insert `<i class="fa-solid fa-name">`. Legacy saved emoji are mapped to icons at load/render time (the map uses `\u{...}` escapes so the source stays emoji-free). Some code (for example in `js/worksheet-performance.js`) intentionally contains emoji in regexes that strip them.



## Settings hub, themes, typography and the Feedback Board (notes)

- **Settings hub** (`js/settings-hub.js`): builds `#sh-sidebar` (search + grouped nav) and `#sh-content` (pages `#sh-page-<id>`) next to the original `#p10-stab-sidebar` / `#p10-stab-content`, which stay in the DOM but are hidden (`.sh-hide-orig`). Existing `.p10-section` blocks and `.p10-row` rows are **moved** (not copied), so ids, handlers and storage keep working. Placement is data-driven: `SECTION_DEST` (whole sections), `ROW_DEST` (individual rows by label) and `HIDE_SECTIONS` / `RELABEL` at the top of the file. Old scripts that re-create a section whose id is missing from their page get a hidden stub with the same id left behind. `window._p10switchSettingsPage()` is re-pointed at the hub, mapping old page ids to new ones. Search indexes pages, sections and rows (label, description and synonyms in `SYNONYMS`); press `/` in Settings to focus it.
- **Typography / accessibility** (`js/typography-themes.js`, `window.SOS.prefs` / `SOS.fonts`): one `os_ui_prefs` object (font key, Google font name, line/letter/word spacing, dyslexia mode, high contrast, reduce transparency, underline links, larger targets, focus outlines) applied through `<style id="sos-prefs-css">` plus classes on `<html>` (`sos-hc`, `sos-rt`, `sos-ul`, `sos-lt`, `sos-fr`). OpenDyslexic is self-hosted in `fonts/` (SIL OFL 1.1, licence in `fonts/OpenDyslexic-LICENSE.txt`). Google Fonts load from `fonts.googleapis.com` after the name is validated and verified with `document.fonts.load`. Uploaded `.ttf` / `.woff2` bytes live only in this device's IndexedDB (`sos-fonts`); only metadata (`os_custom_font`) syncs.
- **Theme Profiles** (`SOS.themes`): tokens `base, accent, bg, surface, surfaceOpacity, text, border, borderOpacity, clock, ambient, radius, blur, shadow, font`. Presets are built in; user profiles are in `os_theme_profiles`, the active one in `os_theme_active`. Applied as inline `!important` custom properties on `<html>` (they must out-rank the legacy `!important` light-theme variables). Imported JSON is validated strictly (`format: "studentos-theme"`, hex colours only, clamped numbers, whitelisted fonts, 20 KB limit) because it can come from the forum. `localStorage` mirrors (`sos_ui_prefs_cache`, `sos_theme_cache`) avoid a flash before the cloud document loads.
- **Feedback Board** (`js/feedback-board.js`): posts are documents in `forum_posts` with `board: 'feedback'`, `kind` (bug | idea | praise), `status` (open | planned | progress | done | declined), `pinned`; `subject` is `'other'` so the forum list never receives an unknown subject. Replies use `forum_posts/{id}/replies`, votes use `upvotes[]` / `upvoteCount`, banned words and moderators come from `config/moderation` (`bannedWords`, `moderators`). Feedback posts are hidden from the community forum list by id. The view is `#view-feedback`, registered in the `tabs` array in `script.js`.
- **Forum theme posts**: documents with `kind: 'theme'` whose body ends with `[[sos-theme:<base64 JSON>]]`; the marker is rendered as a theme card with import buttons in the thread view and stripped from list excerpts.
- **Firestore rules needed**: anyone may read feedback posts; signed-in users may create posts with `board == 'feedback'` / `kind == 'theme'` and update only `upvotes`, `upvoteCount`, `replyCount`; users may delete their own; moderators (uid in `config/moderation.moderators`) may update `status` / `pinned` and delete. If a rule is missing the UI shows a "Not allowed" message instead of failing silently.


## Workspace tools, Theme Board and Firebase (notes)

- `js/workspace-tools.js` (+ `css/workspace-tools.css`): Brain Dump widget logic and inbox (`os_inbox`, `os_bd_draft`), task-list controls, task reminders (`remindAt` / `reminded` on each task; checked every 15 s and on tab focus; in-app card with Snooze/Done plus a system notification when permitted), Archive (`os_archive` = `{notes, tasks, lists}`), Blur Mode (`os_blur_cfg`; per-note `sensitive` flag; Alt+B), the offline / guest status badge (`#sos-net-badge`), startup-tab application, and calculator mode tagging (`data-calc-mode` on `#view-calc`).
- `script.js` owns the task lists (`os_task_lists`, `os_active_task_list`, `listId` on each task) and exposes `window.sosData`, a small bridge that changes the module-scoped task/note arrays in place. Inline `onclick`/`onchange` handlers can only call `window` functions, so anything they call must be exported (`setGeminiNotesApiKey`, `setNoteSketchLayer`, `_p10lsSet` were not).
- `js/theme-board.js`: community Theme Board (`#view-themes`), posts are `forum_posts` documents with `board: 'themes'` and a validated `theme` JSON string. `js/feedback-board.js` hides feedback and theme posts from the general forum list.
- Theme tokens now include `muted, hover, icon, nav, modal, input` besides the earlier ones; all are optional and applied only when set.
- `firestore.rules`, `firestore.indexes.json` and `FIREBASE_SETUP.md` document every Firebase change needed. Rules are not tested against the emulator.
- Known pre-existing trap: `css/ai-login-community.css` forces `.nav-btn { display:flex !important }` and `.bare-input { width:100% !important }`; `css/workspace-tools.css` contains the overrides that make sidebar hiding and width classes work.
