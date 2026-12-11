# Student OS v2.0 — Product Roadmap & Feature Checklist

This document tracks all planned bug fixes, UI/UX enhancements, and new features for Student OS v2.0.

---

## Core Design & Platform Requirements
- [ ] Preserve 100% of existing features and keep existing user data compatible.
- [ ] Maintain the existing glassmorphism design language across all new and updated views.
- [ ] Use FontAwesome (`fa-*`, `fab`) icons exclusively throughout the entire UI (no Unicode emojis).
- [ ] Replace all native browser alerts, confirms, and prompts (e.g., `ld-beepbeep.github.io says...`) with custom in-app modals across the entire site.
- [ ] Create a dedicated `mobile.css` stylesheet so the app works smoothly as a mobile web app.
- [ ] Implement lazy loading and performance optimizations to eliminate slow load times when opening tools.
- [ ] Include an interactive loading screen/page experience.

---

## Bug Fixes & UI Polish
- [ ] **Theme & Dropdown Fixes:**
  - [ ] Fix dark theme toggle popovers/menus that currently show a bright white background.
  - [ ] Soften the Light Theme so it is easier on the eyes and feels cohesive with the dark theme.
  - [ ] Fix the Task List Style dropdown in Tasks, which currently appears as a blank box with an arrow in both themes.
- [ ] **Flashcard Counter Fix:**
  - [ ] Fix the home screen flashcard counter discrepancy where the displayed card count fluctuates and does not match the actual number of cards across decks.
- [ ] **Pomodoro Settings Fix:**
  - [ ] Fix the Pomodoro timer settings button so the settings panel opens and functions properly.
- [ ] **Whiteboard Auto-Contrast Brush:**
  - [ ] Automatically switch the brush color to black when the whiteboard background is set to white, and switch the brush color to white when the background is set to black.
- [ ] **Long loading:**
  - [ ] Loading takes very long now, I'd like you to optimize loading so it doesn't take this long. Or implement a splash screen so loading is less terrible.
- [ ] **Login screen**
  - [ ] When I try to login into the site, I do not see the login modal. Only devices where I'm already logged into work.

---

## Authentication, Onboarding, Legal & Community Growth
- [ ] **Redesigned Login Screen & Guest Mode:**
  - [ ] Show the login screen only to non-logged-in users.
  - [ ] Replace the current "Offline" option with a two-box layout: **Login** (preferred for full cloud sync) and **Guest Mode** (saves lightweight, non-storage-heavy data to `localStorage`).
- [ ] **GitHub Login:**
  - [ ] Add GitHub OAuth sign-in (`Client ID: Ov23li3S0zd33vSu2SGa`; keep the Client Secret stored securely in Firebase Authentication settings rather than in public code).
- [ ] **Interactive Onboarding:**
  - [ ] Add an onboarding walkthrough for new users, with an option in Settings to replay it anytime.
- [ ] **Referral / Invite System:**
  - [ ] Allow users to invite classmates via a referral link and display an "Invited by" badge on their profile.
- [ ] **About, Legal & Changelog:**
  - [ ] Expand the **About** section with links to the main GitHub repo, key README details, citation info, and the AGPL-3.0 license.
  - [ ] Add a dedicated **Privacy Policy** button in the about page in settings that links to https://ld-beepbeep.github.io/SCHOOL/changelog.
  - [ ] Add a dedicated **Changelog** button in the about page in settings that links to https://ld-beepbeep.github.io/SCHOOL/changelog
- [ ] **Curated Feedback Board:**
  - [ ] Reuse the existing forum UI and logic to create a dedicated Feedback section curated for submitting and viewing user feedback.

---

## Settings, Personalization & Accessibility
- [ ] **Reorganized Settings + Search Bar:**
  - [ ] Reorganize Settings into clear, logical sections with many more working personalization options, plus a live search bar so users can find any setting quickly.
- [ ] **Custom Theme Profiles:**
  - [ ] Upgrade the basic color picker into full **Theme Profiles** with deep customization options, saved presets, and JSON export/import for community sharing. Maybe even add a new post option in the forum for themes.
- [ ] **Typography & Accessibility:**
  - [ ] Add a field in Typography settings to enter any Google Font name or upload a custom `.ttf` / `.woff2` font file.
  - [ ] Add a **Dyslexia-Friendly Font** option (`OpenDyslexic`) in Typography settings.
- [ ] **Auto-Backup Interval:**
  - [ ] Add a dropdown in Settings allowing users to choose how often the app automatically backs up their data (e.g., Every hour, Daily, Weekly).

---

## Dashboard, Tasks & Navigation Utilities
- [ ] **"Brain Dump" Inbox:**
  - [ ] Add a raw, unstructured text area at the top of the dashboard with a single **"Sort Later"** button for quick thought capture. 
- [ ] **Multiple Task Lists:**
  - [ ] Support multiple separate task lists inside Tasks (e.g., Schoolwork, Hobbies, Personal).
- [ ] **Task Notification Scheduling:**
  - [ ] Allow users to schedule reminders on tasks (e.g., "Remind me about task X at 8:00 PM").
- [ ] **Archive System:**
  - [ ] Add an archive system for old notes and completed task lists instead of only offering permanent deletion.
- [ ] **Focused Redaction Overlay ("Blur Mode"):**
  - [ ] Add a navbar toggle button that blurs sensitive areas (such as grades or a specific note) when studying around others.
- [ ] **Offline Indicator Badge:**
  - [ ] Display a clear status badge in the UI so users know when they are offline and not syncing to the cloud.

---

## Physics-Grade Worksheet & Multi-Mode Calculator
- [ ] **Worksheet Overhaul:**
  - [ ] Give the "Formulas" block a clean, neutral color.
  - [ ] Eliminate all editing/rendering glitches and upgrade the worksheet so it handles complex university-level physics and math smoothly.
- [ ] **Multi-Mode Calculator (GeoGebra-Style):**
  - [ ] The Geogebra implementation is vertical, it should nicely display. Make sure the other calculator elements also dislay perfectly on all standard screens.
- [ ] **Unit-Aware Calculator:**
  - [ ] Support unit-aware expressions inside the worksheet (e.g., typing `9.8 m/s² * 5 kg` resolves accurately with units).
- [ ] **Built-In Unit Converter:**
  - [ ] Add an SI, Imperial, and scientific unit converter directly inside the worksheet.
- [ ] **Interactive Periodic Table Overlay:**
  - [ ] Add a toggleable Periodic Table panel in the worksheet displaying key element data.
- [ ] **Smart Citation & Bibliography Formatter (Worksheet & Notes):**
  - [ ] Add a compact overlay card in both the Worksheet utility area and Notes where students can paste a research URL or enter paper details (Author, Title, Year), toggle between **APA**, **MLA**, or **Harvard**, and copy a formatted citation block.

---

## Notes 2.0 & AI Study Assistant
- [ ] **Handwriting Marker Layer Fix:**
  - [ ] Ensure the handwriting highlighter/marker renders *underneath* the text rather than covering it.
- [ ] **Active-Recall "Washi Tape" Cover Strips (Notes & Whiteboard):**
  - [ ] Add removable/toggleable masking strips ("washi tape") that users can place over parts of their notes or whiteboard to hide answers and test themselves.
- [ ] **Cornell Note-Taking Template & Print Button:**
  - [ ] Add a built-in Cornell note-taking template in Notes.
  - [ ] Add a **Print** button in Notes with clean print formatting.
- [ ] **Split-View Mode:**
  - [ ] Allow viewing and editing two notes side by side to compare sources while writing.
- [ ] **Note Version History (30-Day Retention):**
  - [ ] Track text-only version history for notes in Firestore so users can roll back to earlier drafts, automatically deleting snapshots older than 30 days.
- [ ] **Reading Time & Markdown Quick-Exporter:**
  - [ ] Display an estimated reading time on long notes.
  - [ ] Add a one-click **Copy as Markdown** button in Notes.
- [ ] **Upgraded AI Study Sidebar (Groq + Gemini):**
  - [ ] Redesign the Notes AI assistant into a clean right-hand sidebar with an improved chat icon and built-in quick-question prompts.
  - [ ] Sync the user's API key(s) to Firestore, add setup instructions in Settings, remove discontinued `mistral` and `gemma` models, and add support for Google **Gemini** API keys alongside Groq.
- [ ] **"Quiz Me" AI Generator:**
  - [ ] Add a **"Quiz Me"** button in Notes that turns the current note into a quick interactive quiz using the integrated AI.

---

## Flashcards 2.0
- [ ] **Public/Private Decks, Community Browsing & Social Actions:**
  - [ ] Allow users to set flashcard decks to **Public** or **Private**.
  - [ ] Let users browse public community decks, **Upvote** or **Bookmark** decks, and share direct links so friends can open a deck and add it to their own library.
- [ ] **QR Code Deck Sharing:**
  - [ ] Add a QR code generator for flashcard deck share links.
- [ ] **Image Support on Cards:**
  - [ ] Allow pasting image URLs (such as Imgur or Google Drive share links) onto flashcards for diagrams, anatomy, and maps.
- [ ] **Additional Study Modes & Print-to-PDF Cards:**
  - [ ] Add more study modes beyond basic card flipping.
  - [ ] Add a **Print-to-PDF** layout formatted for physical cut-out revision cards.

---

## Pomodoro, Study Music & Grade Tracker
- [ ] **Pomodoro Ambient Soundscapes & Statistics:**
  - [ ] Add background ambient soundscapes to the Pomodoro timer (Lo-fi beats, rain, white noise, cafe ambiance).
  - [ ] Track and display Pomodoro session statistics (completed sessions and focus streaks).
- [ ] **Spotify Integration in Study Music:**
  - [ ] Allow embedding Spotify playlists/tracks inside the Study Music player.
- [ ] **Grade Tracker Target Calculator & Trend Chart:**
  - [ ] Add a **Target Grade** field that dynamically calculates what scores are needed on remaining assignments based on the grading system selected in Settings.
  - [ ] Add a **Grade Trend Chart** showing score improvement or decline over time.

---
     
## Additional Requested Features (Batch 2)
- [ ] **Flashcard Drawing Input:**
  - [ ] Allow freehand drawing directly on flashcards (e.g., for writing Greek characters, symbols, or quick sketches) + other symbols input catalog (like Greek letters,...).
- [ ] **Rename Flashcard Decks:**
  - [ ] Allow users to edit and rename existing flashcard decks.
- [ ] **Move & Duplicate Selected Flashcards:**
  - [ ] Allow selecting one or multiple flashcards and either moving or duplicating them into another deck.
- [ ] **Flashcard Game Lives & Hints:**
  - [ ] Add an optional **Lives** mode in flashcards where players can request a hint in exchange for losing a half-life. When something is wrong they lose a whole life.
- [ ] **Notes Checkbox Continuation & Deletion:**
  - [ ] Pressing `Enter` on a checkbox line in Notes automatically creates a new checkbox on the next line (instead of requiring manual formatting every time).
  - [ ] Allow deleting/removing checkboxes and formatting blocks cleanly in Notes without having to start a brand-new note.
- [ ] **Percentage Grading Option (`.../100`):**
  - [ ] Add a setting to display and calculate grades as percentages (`.../100`) instead of out of `20`.
- [ ] **Dictation Audio Recorder Tab ("Dictees"):**
  - [ ] Add a dedicated tab/tool to record and play back voice dictations, synced via Firebase Storage: please convert to .webm or .ogg.
- [ ] **Rain Sounds:**
  - [ ] Add standalone rain sound audio playback for studying.
- [ ] **Manual City Search in Weather:**
  - [ ] Allow entering a city name manually in the Weather widget so it works without requiring browser location permissions.

---

## Codebase Architecture & AI Workflow Rules
- [ ] **Modular File Structure:** Keep features separated into clean, descriptive files instead of generic numbered patch files.
- [ ] **Targeted Edits Only:** When implementing a feature from this roadmap, only modify or create the specific files needed for that feature—do not rewrite unrelated modules.
- [ ] **Safe Script & Style Loading:** Maintain proper script load order in `index.html` (Firebase & core state first, feature modules second) and avoid global variable collisions.
