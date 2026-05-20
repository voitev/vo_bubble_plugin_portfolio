# Prompt Refinements — Bubble.io React Plugin Components

Use the requirements below as a starting point when asking an AI assistant to
create or extend a Bubble.io React plugin component in this project. Copy the
relevant sections into your prompt and replace the bracketed placeholders.

---

## 1. Project & tooling constraints (always include)

```
This is a Vite + React + TypeScript project for a Bubble.io plugin.

Hard rules that must never be violated:
- Do NOT modify vite.config.ts except for the `entry` field, which must point
  at the plugin source file (e.g. "src/[component-name].tsx").
- The build output must be a single self-contained IIFE file (dist/bundle.js).
  React and ReactDOM must be bundled inline — no external CDN or import maps.
- Do NOT use any third-party component libraries (MUI, Ant Design, Chakra, etc.)
  or external CSS files. All styles must be inline React.CSSProperties objects
  so that nothing outside the IIFE is required at runtime.
- Do NOT use CSS modules, Tailwind, or any build-time CSS tooling.
```

---

## 2. Plugin source file structure (always include)

```
The plugin lives in src/[component-name].tsx. This file must follow this
exact structure, in order:

1. Imports (only "react", "react-dom/client", and built-in browser APIs)
2. Global type augmentations:
     declare global {
       interface HTMLElement { _root?: any; _store?: any; }
       interface Window { BubbleReactPlugin: any }
     }
3. Pure helper functions (no side effects)
4. createStore(initialProps) — a generic pub/sub store:
     function createStore(initialProps: any) {
       let state = { ...initialProps };
       const listeners = new Set<(s: any) => void>();
       return {
         getState() { return state; },
         setState(newState: any) {
           state = { ...state, ...newState };
           listeners.forEach(l => l(state));
         },
         subscribe(fn: (s: any) => void) {
           listeners.add(fn);
           return () => listeners.delete(fn);
         }
       };
     }
5. A const styles: Record<string, React.CSSProperties> = { ... } object
   containing ALL styles used by the component.
6. The React component function, which receives { store, bubble } as props:
   - Subscribes to store in a useEffect on mount.
   - Calls bubble.publishState?.("state_key", value) to push values to Bubble.
   - Calls bubble.triggerEvent?.("event_name") to fire Bubble events.
7. The window.BubbleReactPlugin bridge object with exactly these methods:
   - render(element, properties, bubble) — creates/updates the store and root.
   - [optional custom actions] — e.g. setValue(element, value).
   - destroy(element) — unmounts and cleans up _root and _store.
```

---

## 3. Bubble bridge pattern (always include)

```
The window.BubbleReactPlugin.render method must follow this exact pattern:

  render(element: HTMLElement, properties: any, bubble: any) {
    if (!element._store) element._store = createStore(properties);
    else element._store.setState(properties);

    if (!element._root) element._root = ReactDOM.createRoot(element);

    element._root.render(
      <MyComponent store={element._store} bubble={bubble} />
    );
  },

The destroy method must follow this pattern:

  destroy(element: HTMLElement) {
    if (element._root) {
      element._root.unmount();
      delete element._root;
      delete element._store;
    }
  }

Custom actions (called from Bubble workflow actions) must guard against
being called before render:

  myAction(element: HTMLElement, value: any) {
    if (!element._store) {
      console.warn("[BubbleReactPlugin] myAction called before render");
      return;
    }
    element._store.setState({ some_key: value });
  }
```

---

## 4. Dev preview file structure (always include)

```
src/main.tsx is the dev-only preview entry (loaded by index.html). It must:
- Never be referenced by vite.config.ts (the build entry is the plugin file).
- Contain a self-contained copy of the component with two extra callback props:
    onPublishState?: (key: string, value: any) => void
    onTriggerEvent?: (name: string) => void
  These replace bubble.publishState / bubble.triggerEvent so the preview works
  without the real Bubble runtime.
- Render a three-panel shell:
    Left panel  — property controls for every Bubble property, plus an
                  "Apply / Re-render" button that commits the values to the
                  live component (simulating Bubble calling render with new
                  properties).
    Centre panel — the live component instance.
    Right panel  — a scrollable log of every publishState and triggerEvent call.
- Mount with ReactDOM.createRoot(document.getElementById("root")!).render(...)
- Use only inline React.CSSProperties for its own styles (same rule as the
  plugin source).
```

---

## 5. Component-specific requirements template

Fill this section in for each new component you request:

```
Component name : [e.g. "Time Picker"]
Plugin file    : src/[file-name].tsx
Bundle entry   : change vite.config.ts `entry` to "src/[file-name].tsx"

--- Properties (passed by Bubble via render) ---
| Property name  | Type              | Required | Description                  |
| [prop_name]    | [TS type]         | Yes/No   | [what it controls]           |

--- Published states (pushed to Bubble via bubble.publishState) ---
| State key      | Type              | Description                              |
| [state_key]    | [TS type]         | [what the value represents]              |

--- Triggered events (fired via bubble.triggerEvent) ---
| Event name     | When it fires                                           |
| [event_name]   | [user action or condition that triggers it]             |

--- Custom actions (called from Bubble workflow actions) ---
| Method name    | Arguments         | Description                              |
| [method_name]  | (element, [args]) | [what it does to the component state]    |

--- Initial / default values ---
[Describe any initial value handling, e.g. "initial_value prop sets the
starting value on first render and whenever it changes externally."]

--- Data formatting rules ---
[Describe any value transformations, e.g. "All Date outputs must be fixed at
12:00:00 local time to prevent UTC-offset day shifts."]
```

---

## 6. Style rules (always include)

```
- All component styles must be in a single const styles: Record<string,
  React.CSSProperties> object defined before the component function.
- Use fontFamily: "inherit" so the component respects the Bubble page font.
- Use boxSizing: "border-box" on all block-level elements.
- Width: "100%" on the outermost wrapper so the component fills its Bubble
  element container.
- Do not hard-code pixel widths that would prevent responsive resizing.
- Icons must be inline SVG elements — no icon font libraries.
```

---

## 7. Full prompt template

Combine all sections above into a single prompt like this:

```
[Paste Section 1 — Project & tooling constraints]

[Paste Section 2 — Plugin source file structure]

[Paste Section 3 — Bubble bridge pattern]

[Paste Section 4 — Dev preview file structure]

[Fill in Section 5 — Component-specific requirements]

[Paste Section 6 — Style rules]

Create the following two files:
1. src/[component-name].tsx  — the production plugin source.
2. src/main.tsx              — the dev preview harness (overwrite the existing one).

Also update vite.config.ts: change the `entry` field to
"src/[component-name].tsx". Do not change anything else in vite.config.ts.
```
