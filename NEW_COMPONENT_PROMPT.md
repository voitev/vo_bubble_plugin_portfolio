# Prompt Template: Creating a New Bubble Plugin Component

Use this prompt when starting a new v0 chat to create a new component while preserving the project architecture.

---

## Prompt to Paste Into New Chat

```
I'm creating a new Bubble plugin component and want to use the same architecture 
and project structure as my existing date picker plugin. Here's what I need:

**Project Setup:**
- Repository: voitev/bubble-react-plugin_v2
- Base branch: main (or create new branch: feature/[component-name])
- Reference component: src/date-picker.tsx (the Bubble plugin)
- Preview file: src/main.tsx (dev harness)
- Build config: vite.config.ts (DO NOT MODIFY)
- Package manager: [npm/pnpm/yarn/bun] (preserve lockfile)

**Component Details:**
- Component name: [YOUR_COMPONENT_NAME]
- Purpose: [BRIEF DESCRIPTION]
- Key properties/features: [LIST]
- Published states: [LIST]
- Events to trigger: [LIST]

**Requirements:**
1. Use the exact same project structure, dependencies, and build setup as date-picker
2. Create [COMPONENT_NAME].tsx following the same pattern as src/date-picker.tsx:
   - Generic store pattern for state management
   - Bubble bridge with render() and destroy() methods
   - Inline styles only (no CSS files)
   - All properties passed through state, not hardcoded
   - Support for Bubble property inheritance (color, font-size, etc.)
3. **React via CDN** — React and ReactDOM are NOT bundled. They are loaded once from CDN in the Bubble page header (shared resources). The import in every component file MUST be:
   ```ts
   import React, { useEffect, useRef, useState } from "react";
   import ReactDOM from "react-dom/client";
   ```
   Rollup will treat these as externals (mapped to `window.React` / `window.ReactDOM`), so the bundle stays small and React is never loaded twice when multiple plugins share a page.
   The required CDN tags to add in Bubble's shared header once:
   ```html
   <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
   <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
   ```
4. **Namespaced global registration** — the Bubble bridge MUST use the registry pattern:
   ```ts
   window.BubbleReactPlugin = window.BubbleReactPlugin || {};
   window.BubbleReactPlugin.[PluginName] = { render, destroy, ... };
   ```
   The plugin name (sub-key) is derived from the component filename:
   - Convert the filename (without extension) to PascalCase
   - Examples: `date-picker.tsx` → `DatePicker`, `dropdown_search.tsx` → `DropdownSearch`, `time-picker.tsx` → `TimePicker`
   - This allows multiple plugins to coexist on the same Bubble page without overwriting each other
   - All `console.warn` messages inside the bridge should use `[BubbleReactPlugin.[PluginName]]` as the prefix
4. Update src/main.tsx to be a dev preview harness for the new component
5. DO NOT modify vite.config.ts, package.json, or any build configuration
6. Preserve all project structure (scripts/, documentation files, etc.)
7. Keep the same TypeScript/React patterns and code organization

**Reference Documentation:**
- DEVELOPMENT.md: Development workflow and setup
- PROMPT_REFINEMENTS.md: Exact architectural patterns to follow
- src/date-picker.tsx: Use this as the template—replicate its structure exactly

**What Stays the Same:**
- vite.config.ts (entry point will auto-update to new component)
- Dependencies and package.json
- tsconfig.json and ESLint setup
- Build output (single IIFE bundle to dist/)
- Project structure (src/, scripts/, etc.)

**What Changes:**
- src/[new-component].tsx (replace date-picker.tsx content)
  - Bridge registers under `window.BubbleReactPlugin.[PluginName]` (PascalCase of filename)
- src/main.tsx (replace preview harness with new component preview)
- vite.config.ts entry: only if building a different filename

**Implementation Checklist:**
- [ ] Create new component file with Bubble bridge pattern
- [ ] Define properties, published states, and events
- [ ] Add parameter parsing/validation helpers as needed
- [ ] Implement inline styles object
- [ ] Create React component following date picker pattern
- [ ] Update preview harness in src/main.tsx
- [ ] Add JSDoc comment documenting all properties
- [ ] Test in dev preview before building

Start by examining the existing date-picker component and use it as your exact template.
```

---

## Why Start a New Chat?

Starting a new chat is actually **recommended** because:

1. **Clean context** – The new chat won't have the entire history of creating the date picker
2. **Fresh model state** – v0 gets a cleaner slate for the new component
3. **Focused scope** – Your prompt is explicit about preserving the existing setup
4. **Reusable template** – You can use this prompt for every new component
5. **Easier branching** – You can checkout a new Git branch first, then paste this prompt

---

## Git Workflow (Recommended)

```bash
# Option A: New feature branch for the component
git checkout -b feature/time-picker
# Then start new v0 chat and paste prompt above, replacing [YOUR_COMPONENT_NAME] with "time-picker"

# Option B: Clone the repo locally, create branch, upload to v0
git clone <repo>
git checkout -b feature/time-picker
# Start new v0 chat, connect to the branch, paste prompt
```

---

## What to Customize in the Prompt

Before pasting into a new chat, replace these placeholders:

- `[YOUR_COMPONENT_NAME]` → e.g., `time-picker`, `color-picker`, `date-range`
- `[BRIEF DESCRIPTION]` → e.g., "Select a time with hours and minutes"
- `[LIST]` (properties) → e.g., "initial_time, time_format (12/24), disabled"
- `[LIST]` (states) → e.g., "time_value (ISO string), formatted_time"
- `[LIST]` (events) → e.g., "time_changed, format_changed"

---

## Files This References

Make sure these exist in your project before using the prompt:

- ✅ DEVELOPMENT.md – Workflow documentation
- ✅ PROMPT_REFINEMENTS.md – Architectural patterns
- ✅ src/date-picker.tsx – Template component
- ✅ vite.config.ts – Build configuration
- ✅ package.json – Dependencies

All of these should be committed and available when you start the new chat.

---

## Example: Creating a Time Picker

```
I'm creating a new Bubble plugin component and want to use the same architecture 
and project structure as my existing date picker plugin. Here's what I need:

**Project Setup:**
- Repository: voitev/bubble-react-plugin_v2
- Base branch: feature/time-picker
- Reference component: src/date-picker.tsx
- Preview file: src/main.tsx
- Build config: vite.config.ts (DO NOT MODIFY)
- Package manager: pnpm

**Component Details:**
- Component name: time-picker
- Purpose: Select a time with hours and minutes (HH:MM format)
- Key properties/features:
  - initial_time (HH:MM string, e.g. "14:30")
  - min_time, max_time (optional bounds)
  - time_format (12 or 24 hour)
  - disabled state
  - Input border and icon styling (like date picker)
- Published states: time_value (ISO datetime at midnight + selected time)
- Events to trigger: time_changed

**Requirements:**
[... rest of template as above ...]
```

This becomes your standalone prompt for a new chat.
