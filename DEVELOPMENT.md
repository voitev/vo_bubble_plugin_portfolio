# Development Guide — Bubble React Plugin

## Project structure

```
bubble-react-plugin/
├── index.html              # Dev-server entry page (mounts #root)
├── vite.config.ts          # Vite config — bundle entry is src/date-picker.tsx
├── src/
│   ├── date-picker.tsx     # THE PLUGIN — compiled into dist/bundle.js
│   └── main.tsx            # DEV PREVIEW ONLY — never compiled into the bundle
└── dist/
    └── bundle.js           # Output — single IIFE file uploaded to Bubble
```

---

## Running the preview

The preview simulates the Bubble.io runtime locally. It renders the Date Picker
component and lets you interact with all properties and observe the published
states and events that Bubble would receive.

```bash
npm install      # first time only
npm run dev      # starts Vite dev server at http://localhost:5173
```

Open `http://localhost:5173` in a browser. You will see three panels:

| Panel | Description |
|---|---|
| **Properties** | Edit `initial_value`, `label`, `min_date`, `max_date`, `disabled`. Press **Apply / Re-render** to push the new properties to the component, just as Bubble does when a property changes. |
| **Component** | The live Date Picker. Pick a date to interact with it. |
| **Bubble state / events** | A log of every `publishState` and `triggerEvent` call the component would make to Bubble. |

### How the preview works

`src/main.tsx` is the dev-only entry (`index.html` loads it via
`<script type="module" src="/src/main.tsx">`). It contains a self-contained
copy of the `DatePickerComponent` with two extra callback props
(`onPublishState`, `onTriggerEvent`) that replace the real Bubble bridge
calls. This avoids any timing issues caused by going through
`window.BubbleReactPlugin`.

`src/main.tsx` is **never** included in the production build.

---

## Building the bundle for Bubble

```bash
npm run build
```

This runs `tsc -b && vite build` and produces a single minified IIFE file:

```
dist/bundle.js
```

### Why a single IIFE file?

`vite.config.ts` is configured with:

```ts
build: {
  lib: {
    entry: "src/date-picker.tsx",   // plugin source
    name: "BubbleReactPlugin",
    fileName: () => "bundle.js",
    formats: ["iife"]               // self-executing, no module loader required
  }
}
```

React and ReactDOM are bundled **inside** `bundle.js` — there are no external
dependencies. Bubble loads the file as a plain `<script>` tag, and the IIFE
immediately assigns `window.BubbleReactPlugin`.

---

## Uploading to Bubble

1. Run `npm run build`.
2. Open your Bubble plugin editor.
3. In the **Shared CSS/JS** section, upload or paste the contents of
   `dist/bundle.js` as the plugin's **client-side JavaScript**.
4. The global `window.BubbleReactPlugin` object is now available to call from
   your plugin element's **Initialize**, **Update**, and **Reset** functions.

---

## Plugin API (`window.BubbleReactPlugin`)

### `render(element, properties, bubble)`

Called by Bubble on **Initialize** and every time a property changes.

```js
// Bubble element — Initialize / Update
window.BubbleReactPlugin.render(instance.canvas[0], {
  initial_value: properties.initial_value,  // "YYYY-MM-DD" string or null
  label:         properties.label,          // string, optional
  placeholder:   properties.placeholder,   // string, optional
  min_date:      properties.min_date,       // "YYYY-MM-DD" string or null
  max_date:      properties.max_date,       // "YYYY-MM-DD" string or null
  disabled:      properties.disabled,      // boolean, optional
}, context);
```

### `setValue(element, value)`

Optional action to programmatically set the selected date without a full
re-render.

```js
// Bubble element — Action
window.BubbleReactPlugin.setValue(instance.canvas[0], "2025-12-31");
```

### `destroy(element)`

Called by Bubble on **Reset** to unmount the component and free memory.

```js
// Bubble element — Reset
window.BubbleReactPlugin.destroy(instance.canvas[0]);
```

---

## Properties

| Property | Type | Required | Description |
|---|---|---|---|
| `initial_value` | `string` \| `null` | No | Pre-selected date as `"YYYY-MM-DD"`, ISO string, or `null`. |
| `label` | `string` | No | Text label displayed above the input. |
| `placeholder` | `string` | No | Placeholder text. Defaults to `"Select date"`. |
| `min_date` | `string` \| `null` | No | Earliest selectable date as `"YYYY-MM-DD"`. |
| `max_date` | `string` \| `null` | No | Latest selectable date as `"YYYY-MM-DD"`. |
| `disabled` | `boolean` | No | When `true`, the input is read-only. |

---

## Published states

| State | Type | Description |
|---|---|---|
| `date_value` | `Date` \| `null` | The selected date as a JavaScript `Date` object fixed at **12:00:00 local time**. `null` when nothing is selected. |

The 12:00:00 noon time ensures the date is never shifted to the previous or
next calendar day due to UTC offset conversions, regardless of the user's
timezone.

---

## Events

| Event | Triggered when |
|---|---|
| `date_changed` | The user picks a new date in the input. |

---

## Adding a new component

To create a new Bubble plugin component based on this template:

1. Duplicate `src/date-picker.tsx` and rename it (e.g. `src/time-picker.tsx`).
2. Implement the new component inside the duplicated file, keeping the same
   `createStore` / `window.BubbleReactPlugin` pattern.
3. Update `vite.config.ts` — change the `entry` field to the new file:
   ```ts
   entry: "src/time-picker.tsx",
   ```
4. Update `src/main.tsx` to preview the new component (copy the
   `DatePickerComponent` section and adapt it).
5. Run `npm run dev` to preview, then `npm run build` to produce the bundle.
