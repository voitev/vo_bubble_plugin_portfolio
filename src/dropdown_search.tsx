import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import { createPortal } from "react-dom";

declare global {
  interface HTMLElement {
    _root?: any;
    _store?: any;
    _bubble?: any;
  }
  interface Window { BubbleReactPlugin: any }
  interface BubbleStringArray {
    get: (from: number, length: number) => string[]; // или замените any на тип элемента массива
    length: () => number;
  }
}

/* =====================
   Helpers
===================== */

/**
 * Parse any value Bubble may send as a list of strings into a plain string[].
 * Handles:
 *   - BubbleStringArray  – object with .length() and .get() methods
 *   - string[]           – already an array
 *   - JSON string        – e.g. '["a","b","c"]'
 *   - newline/comma str  – e.g. "a\nb\nc" or "a,b,c"
 *   - null / undefined   – []
 */
function parseBubbleStringArray(raw: any): string[] {
  if (!raw) return [];
  // BubbleStringArray object
  if (typeof raw === "object" && typeof raw.length === "function" && typeof raw.get === "function") {
    const len = raw.length();
    const list = raw.get(0, len);
    return Array.isArray(list) ? list.map(String).filter(Boolean) : [];
  }
  if (Array.isArray(raw)) {
    return raw.map(String).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch {
        // fall through
      }
    }
    const sep = trimmed.includes("\n") ? "\n" : ",";
    return trimmed.split(sep).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

/* =====================
   Generic Store
===================== */
function createStore(initialProps: any) {
  let state = { ...initialProps };
  const listeners = new Set<(s: any) => void>();

  return {
    getState() { return state; },
    setState(newState: any) {
      state = { ...state, ...newState };
      listeners.forEach((l) => l(state));
    },
    subscribe(fn: (s: any) => void) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/* =====================
   Inline styles
   Typography is intentionally set to "inherit" so Bubble wrapper styles
   cascade into the component automatically.
===================== */
const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    position: "relative",
    width: "100%",
    boxSizing: "border-box",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    color: "inherit",
  },
  trigger: {
    width: "100%",
    minHeight: 36,
    padding: "6px 32px 6px 10px",
    border: "1px solid currentColor",
    borderRadius: 6,
    background: "#fff",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
    boxSizing: "border-box",
    textAlign: "left",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    color: "inherit",
    position: "relative",
    outline: "none",
  },
  placeholder: {
    opacity: 0.45,
    userSelect: "none",
    pointerEvents: "none",
  },
  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    background: "currentColor",
    borderRadius: 4,
    padding: "2px 6px",
    lineHeight: 1.4,
    fontSize: "0.85em",
    whiteSpace: "nowrap" as const,
  },
  tagLabel: {
    color: "#fff",
    userSelect: "none",
  },
  tagRemove: {
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    lineHeight: 1,
    padding: "0 1px",
    opacity: 0.75,
    background: "none",
    border: "none",
    fontFamily: "inherit",
    fontSize: "1em",
  },
  chevron: {
    position: "absolute",
    right: 10,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
    opacity: 0.5,
    display: "flex",
    alignItems: "center",
  },
  dropdown: {
    position: "fixed",
    background: "#fff",
    border: "1px solid currentColor",
    borderRadius: 6,
    boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
    zIndex: 9999,
    overflow: "hidden",
    boxSizing: "border-box",
    color: "inherit",
  },
  searchRow: {
    padding: "8px 8px 6px",
    borderBottom: "1px solid rgba(0,0,0,0.08)",
  },
  searchInput: {
    width: "100%",
    padding: "6px 10px",
    border: "1px solid rgba(0,0,0,0.15)",
    borderRadius: 5,
    fontSize: "0.9em",
    fontFamily: "inherit",
    outline: "none",
    boxSizing: "border-box",
    color: "inherit",
    background: "#fafafa",
  },
  listBox: {
    maxHeight: 240,
    overflowY: "auto",
    padding: "4px 0",
  },
  option: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 12px",
    cursor: "pointer",
    fontSize: "inherit",
    fontFamily: "inherit",
    color: "inherit",
  },
  checkboxHidden: {
    position: "absolute",
    opacity: 0,
    width: 0,
    height: 0,
    margin: 0,
    pointerEvents: "none",
  },
  checkboxCustom: {
    width: 15,
    height: 15,
    flexShrink: 0,
    border: "1.5px solid currentColor",
    borderRadius: 3,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    color: "inherit",
    transition: "background 0.1s",
  },
  optionLabel: {
    flex: 1,
    userSelect: "none",
    lineHeight: 1.4,
  },
  emptyState: {
    padding: "14px 12px",
    textAlign: "center",
    opacity: 0.45,
    fontSize: "0.9em",
  },
  footer: {
    borderTop: "1px solid rgba(0,0,0,0.08)",
    padding: "6px 8px",
    display: "flex",
    justifyContent: "flex-end",
  },
  clearBtn: {
    padding: "4px 10px",
    background: "transparent",
    border: "1px solid rgba(0,0,0,0.2)",
    borderRadius: 4,
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "0.82em",
    color: "inherit",
    opacity: 0.7,
  },
};

/* =====================
   React Component
===================== */
function DropdownSearchComponent({ store, bubble }: any) {
  const [state, setState] = useState(store.getState());
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [hoveredOption, setHoveredOption] = useState<string | null>(null);
  const [dropdownRect, setDropdownRect] = useState<DOMRect | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = store.subscribe((s: any) => setState(s));
    return unsub;
  }, []);

  // Close on outside click — must cover both trigger and portalled dropdown
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTrigger = wrapperRef.current?.contains(target);
      const inDropdown = dropdownRef.current?.contains(target);
      if (!inTrigger && !inDropdown) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Recalculate position when opening, and on scroll/resize while open
  useEffect(() => {
    if (!isOpen) return;

    const update = () => {
      if (triggerRef.current) {
        setDropdownRect(triggerRef.current.getBoundingClientRect());
      }
    };

    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [isOpen]);

  // Auto-focus search when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [isOpen]);

  const options = parseBubbleStringArray(state.options);
  const selected: string[] = Array.isArray(state.selected) ? state.selected : [];

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  const publish = (newSelected: string[]) => {
    store.setState({ selected: newSelected });
    bubble.publishState?.("selected", newSelected);
    bubble.triggerEvent?.("set_selected");
  };

  const toggleOption = (opt: string) => {
    const next = selected.includes(opt)
      ? selected.filter((s) => s !== opt)
      : [...selected, opt];
    publish(next);
  };

  const removeTag = (opt: string, e: React.MouseEvent) => {
    e.stopPropagation();
    publish(selected.filter((s) => s !== opt));
  };

  const clearAll = () => {
    publish([]);
    setSearch("");
  };

  const borderStyle = `${state.border_thickness ?? 1}px solid ${state.border_color ?? "currentColor"}`;
  const radius = state.border_radius ?? 6;
  const placeholder = state.placeholder ?? "Select options...";
  const isDisabled = !!state.disabled;
  const checkboxColor: string = state.checkbox_color || "currentColor";

  return (
    <div
      ref={wrapperRef}
      style={{
        ...styles.wrapper,
        opacity: isDisabled ? 0.4 : 1,
        pointerEvents: isDisabled ? "none" : undefined,
      }}
    >
      {/* Trigger */}
      <div
        ref={triggerRef}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        style={{
          ...styles.trigger,
          border: borderStyle,
          borderRadius: radius,
        }}
        onClick={() => {
          if (!isDisabled) {
            setIsOpen((prev) => !prev);
            if (isOpen) setSearch("");
          }
        }}
        onKeyDown={(e) => {
          if (!isDisabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setIsOpen((prev) => !prev);
            if (isOpen) setSearch("");
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {selected.length === 0 ? (
          <span style={styles.placeholder}>{placeholder}</span>
        ) : (
          selected.map((opt) => (
            <span key={opt} style={styles.tag}>
              <span style={styles.tagLabel}>{opt}</span>
              <button
                type="button"
                style={styles.tagRemove}
                onClick={(e) => removeTag(opt, e)}
                aria-label={`Remove ${opt}`}
              >
                ×
              </button>
            </span>
          ))
        )}
        {/* Chevron icon */}
        <span style={{ ...styles.chevron, transform: `translateY(-50%) rotate(${isOpen ? 180 : 0}deg)`, transition: "transform 0.15s" }}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2 4 6 8 10 4" />
          </svg>
        </span>
      </div>

      {/* Dropdown — portalled to document.body to escape Bubble's overflow:hidden */}
      {isOpen && dropdownRect && createPortal(
        <div
          ref={dropdownRef}
          style={{
            ...styles.dropdown,
            borderRadius: radius,
            top: dropdownRect.bottom + 4,
            left: dropdownRect.left,
            width: dropdownRect.width,
            color: triggerRef.current
              ? getComputedStyle(triggerRef.current).color
              : "inherit",
          }}
        >
          {/* Search */}
          <div style={styles.searchRow}>
            <input
              ref={searchRef}
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
              aria-label="Search options"
            />
          </div>

          {/* Options list */}
          <div style={styles.listBox} role="listbox" aria-multiselectable="true">
            {filtered.length === 0 ? (
              <div style={styles.emptyState}>No options found</div>
            ) : (
              filtered.map((opt) => {
                const isChecked = selected.includes(opt);
                return (
                  <label
                    key={opt}
                    role="option"
                    aria-selected={isChecked}
                    style={{
                      ...styles.option,
                      background: hoveredOption === opt ? "rgba(0,0,0,0.05)" : "transparent",
                    }}
                    onMouseEnter={() => setHoveredOption(opt)}
                    onMouseLeave={() => setHoveredOption(null)}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleOption(opt)}
                      style={styles.checkboxHidden}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        ...styles.checkboxCustom,
                        color: checkboxColor,
                        background: isChecked ? checkboxColor : "transparent",
                      }}
                    >
                      {isChecked && (
                        <svg
                          width="9"
                          height="9"
                          viewBox="0 0 9 9"
                          fill="none"
                          stroke="#fff"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="1.5 4.5 3.5 6.5 7.5 2.5" />
                        </svg>
                      )}
                    </span>
                    <span style={styles.optionLabel}>{opt}</span>
                  </label>
                );
              })
            )}
          </div>

          {/* Footer */}
          {selected.length > 0 && (
            <div style={styles.footer}>
              <button type="button" style={styles.clearBtn} onClick={clearAll}>
                Clear all
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

/* =====================
   Bubble bridge
===================== */
window.BubbleReactPlugin = window.BubbleReactPlugin || {};
window.BubbleReactPlugin.DropdownSearch = {

  /**
   * Called by Bubble whenever the element is rendered or its properties change.
   *
   * Supported properties:
   *   options          – list of text (string[] | newline/comma string | JSON array string)
   *   placeholder      – string shown when nothing is selected (default "Select options...")
   *   disabled         – boolean (optional, default false)
   *   border_thickness – number in px (default 1)
   *   border_color     – CSS color string (default "currentColor")
   *   border_radius    – number in px (default 6)
   *   checkbox_color   – CSS color for the checkbox border/fill (default "currentColor")
   *
   * Published states:
   *   selected         – string[] of the currently selected option labels
   *
   * Triggered events:
   *   set_selected      – fired whenever the selection changes (add, remove, or clear)
   */
  render(element: HTMLElement, properties: any, bubble: any) {
    if (!element._store) element._store = createStore(properties);
    else element._store.setState(properties);

    if (!element._root) element._root = ReactDOM.createRoot(element);

    element._bubble = bubble;

    element._root.render(
      <DropdownSearchComponent store={element._store} bubble={bubble} />
    );
  },

  /**
   * Action: programmatically set the selected items from a Bubble workflow.
   * @param value  string[] of option labels to mark as selected.
   */
  setSelected(element: HTMLElement, value: BubbleStringArray) {
    if (!element._store) {
      console.warn("[BubbleReactPlugin.DropdownSearch] setSelected called before render");
      return;
    }
    const next = parseBubbleStringArray(value);
    element._store.setState({ selected: next });
    element._bubble?.publishState?.("selected", next);
    element._bubble?.triggerEvent?.("set_selected");
  },

  /**
   * Action: clear the selection.
   */
  clearSelection(element: HTMLElement) {
    if (!element._store) {
      console.warn("[BubbleReactPlugin.DropdownSearch] clearSelection called before render");
      return;
    }
    element._store.setState({ selected: [] });
    element._bubble?.publishState?.("selected", []);
    element._bubble?.triggerEvent?.("set_selected");
  },

  destroy(element: HTMLElement) {
    if (element._root) {
      element._root.unmount();
      delete element._root;
      delete element._store;
    }
  },
};
