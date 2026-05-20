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
}

/* =====================
   Helpers
===================== */

/**
 * Parse a "HH:MM" time string into { hours, minutes }.
 * Falls back to 12:00 when the value is empty or invalid.
 */
function parseTime(time: string | null | undefined): { hours: number; minutes: number } {
  if (time && /^\d{1,2}:\d{2}$/.test(time.trim())) {
    const [h, m] = time.trim().split(":").map(Number);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return { hours: h, minutes: m };
  }
  return { hours: 12, minutes: 0 };
}

/**
 * Convert a date-only string "YYYY-MM-DD" or a Date / ISO string into a
 * Date object set to the given time (defaults to 12:00 local time).
 * Returns null when the input is empty / invalid.
 */
function toDateWithTime(
  value: string | Date | null | undefined,
  time?: string | null
): Date | null {
  if (!value) return null;
  let dateStr: string;
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    dateStr = `${y}-${m}-${d}`;
  } else {
    dateStr = (value as string).slice(0, 10);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, mo, d] = dateStr.split("-").map(Number);
  const { hours, minutes } = parseTime(time);
  const result = new Date(y, mo - 1, d, hours, minutes, 0, 0);
  return isNaN(result.getTime()) ? null : result;
}

/** Format a Date to "YYYY-MM-DD" for the <input type="date"> value. */
function toInputValue(date: Date | null): string {
  if (!date) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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
      listeners.forEach(l => l(state));
    },
    subscribe(fn: (s: any) => void) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
}

/* =====================
   Inline styles
   Typography is intentionally set to "inherit" so Bubble wrapper styles
   cascade into the component automatically.
===================== */
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

/** Returns an array of Date objects for the grid cells (including leading/trailing padding). */
function buildCalendarDays(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const cells: (Date | null)[] = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Format a Date for display in the trigger. */
function formatDisplay(date: Date | null): string {
  if (!date) return "";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/* =====================
   React Component
===================== */
function DatePickerComponent({ store, bubble }: any) {
  const [state, setState] = useState(() => {
    const s = store.getState();
    if (s.initial_value && !s.date_value) {
      const seeded = toDateWithTime(s.initial_value, s.time);
      if (seeded) {
        const next = { ...s, date_value: seeded.toISOString() };
        store.setState({ date_value: next.date_value });
        return next;
      }
    }
    return s;
  });

  const selectedDate = toDateWithTime(state.date_value, state.time);
  const today = new Date();

  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [viewYear, setViewYear] = useState((selectedDate ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState((selectedDate ?? today).getMonth());
  const [triggerRect, setTriggerRect] = useState<DOMRect | null>(null);
  const [inheritedStyles, setInheritedStyles] = useState<{ color: string; fontFamily: string; fontSize: string; fontWeight: string }>({
    color: "inherit", fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit",
  });

  const triggerRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const textInputUid = useRef(`dp-edit-${Math.random().toString(36).slice(2, 8)}`).current;
  const appliedInitialRef = useRef<string | null | undefined>(state.initial_value ?? null);

  useEffect(() => {
    const unsub = store.subscribe((s: any) => setState(s));
    return unsub;
  }, []);

  useEffect(() => {
    if (state.initial_value !== appliedInitialRef.current) {
      appliedInitialRef.current = state.initial_value ?? null;
      const date = toDateWithTime(state.initial_value, state.time);
      store.setState({ date_value: date ? date.toISOString() : null });
      bubble.publishState?.("date_value", date ?? null);
    }
  }, [state.initial_value]);

  useEffect(() => {
    if (!state.date_value) return;
    const date = toDateWithTime(state.date_value, state.time);
    if (date) bubble.publishState?.("date_value", date);
  }, [state.time]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !calendarRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Update trigger rect and capture inherited styles on open / scroll / resize
  useEffect(() => {
    if (!isOpen) return;
    const update = () => {
      if (triggerRef.current) {
        setTriggerRect(triggerRef.current.getBoundingClientRect());
        // Capture computed styles from the trigger's parent so the portal can
        // replicate font/color inheritance that doesn't cross the portal boundary.
        const computed = getComputedStyle(triggerRef.current);
        setInheritedStyles({
          color: computed.color,
          fontFamily: computed.fontFamily,
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
        });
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

  // Auto-focus the text input when editing mode activates
  useEffect(() => {
    if (isEditing) setTimeout(() => textInputRef.current?.focus(), 0);
  }, [isEditing]);

  const handleIconClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state.disabled) return;
    setIsEditing(false);
    const d = selectedDate ?? today;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setIsOpen((prev) => !prev);
  };

  const handleTextClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state.disabled) return;
    if (!selectedDate) {
      // Empty picker — open the calendar
      const d = today;
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
      setIsOpen((prev) => !prev);
    } else {
      // Date already selected — switch to inline keyboard editing
      setIsOpen(false);
      setIsEditing(true);
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = toDateWithTime(e.target.value, state.time);
    store.setState({ date_value: date ? date.toISOString() : null });
    bubble.publishState?.("date_value", date ?? null);
    if (date) bubble.triggerEvent?.("date_changed");
  };

  const handleTextBlur = () => setIsEditing(false);

  const handleSelectDay = (day: Date) => {
    const minDate = toDateWithTime(state.min_date);
    const maxDate = toDateWithTime(state.max_date);
    if (minDate && day < minDate) return;
    if (maxDate && day > maxDate) return;
    const date = toDateWithTime(toInputValue(day), state.time);
    store.setState({ date_value: date ? date.toISOString() : null });
    bubble.publishState?.("date_value", date ?? null);
    bubble.triggerEvent?.("date_changed");
    setIsOpen(false);
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  const cells = buildCalendarDays(viewYear, viewMonth);
  const isDisabled = !!state.disabled;
  const radius = state.border_radius ?? 6;
  const border = `${state.border_thickness ?? 1}px solid ${state.border_color ?? "currentColor"}`;

  const btnBase: React.CSSProperties = {
    background: "none", border: "none", cursor: "pointer",
    padding: "2px 6px", borderRadius: 4, fontSize: "inherit", fontFamily: "inherit",
    color: "inherit",
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", boxSizing: "border-box", fontFamily: "inherit", fontSize: "inherit", color: "inherit" }}>
      {/* Trigger */}
      <div
        ref={triggerRef}
        style={{
          display: "flex", alignItems: "center",
          border, borderRadius: radius,
          background: "#fff",
          boxSizing: "border-box", width: "100%", height: "100%",
          opacity: isDisabled ? 0.4 : 1,
          overflow: "hidden",
        }}
      >
        {/* Icon — opens/closes the calendar */}
        <span
          role="button"
          tabIndex={isDisabled ? -1 : 0}
          aria-label="Open calendar"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={handleIconClick}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleIconClick(e as any); } }}
          style={{
            padding: "7px 8px 7px 10px",
            opacity: 0.5, display: "flex", alignItems: "center", flexShrink: 0,
            cursor: isDisabled ? "not-allowed" : "pointer",
            userSelect: "none",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </span>

        {/* Date text / inline editor */}
        {isEditing ? (
          <>
          <style>{`#${textInputUid}::-webkit-calendar-picker-indicator { display: none; }`}</style>
          <input
            id={textInputUid}
            ref={textInputRef}
            type="date"
            value={toInputValue(selectedDate)}
            min={state.min_date ? toInputValue(toDateWithTime(state.min_date)) : undefined}
            max={state.max_date ? toInputValue(toDateWithTime(state.max_date)) : undefined}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            style={{
              flex: 1, border: "none", outline: "none", padding: "7px 10px 7px 2px",
              fontSize: "inherit", fontFamily: "inherit", fontWeight: "inherit",
              color: "inherit", background: "transparent", cursor: "text",
              minWidth: 0,
            }}
          />
          </>
        ) : (
          <span
            role="button"
            tabIndex={isDisabled ? -1 : 0}
            onClick={handleTextClick}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleTextClick(e as any); } }}
            title={selectedDate ? "Click to edit" : undefined}
            style={{
              flex: 1, padding: "7px 10px 7px 2px",
              opacity: selectedDate ? 1 : 0.4,
              cursor: isDisabled ? "not-allowed" : selectedDate ? "text" : "pointer",
              userSelect: "none",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}
          >
            {selectedDate ? formatDisplay(selectedDate) : (state.placeholder ?? "Select date")}
          </span>
        )}
      </div>

      {/* Calendar portal */}
      {isOpen && triggerRect && createPortal(
        <div
          ref={calendarRef}
          style={{
            position: "fixed",
            top: triggerRect.bottom + 4,
            left: triggerRect.left,
            width: Math.max(triggerRect.width, 260),
            background: "#fff",
            border: "1px solid #dde1e7",
            borderRadius: radius,
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
            zIndex: 9999,
            padding: "10px 12px 12px",
            boxSizing: "border-box",
            // Explicitly set inherited values captured from the trigger —
            // the portal renders outside the component tree so CSS inheritance breaks.
            fontFamily: inheritedStyles.fontFamily,
            fontSize: inheritedStyles.fontSize,
            fontWeight: inheritedStyles.fontWeight,
            color: inheritedStyles.color,
          }}
        >
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <button type="button" style={btnBase} onClick={prevMonth} aria-label="Previous month">&#8249;</button>
            <span style={{ fontWeight: 600, fontSize: "0.9em" }}>{MONTHS[viewMonth]} {viewYear}</span>
            <button type="button" style={btnBase} onClick={nextMonth} aria-label="Next month">&#8250;</button>
          </div>

          {/* Day-of-week headers */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", textAlign: "center", marginBottom: 4 }}>
            {DAYS.map((d) => (
              <span key={d} style={{ fontSize: "0.75em", opacity: 0.45, padding: "2px 0", fontWeight: 600 }}>{d}</span>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
            {cells.map((day, i) => {
              if (!day) return <span key={i} />;
              const iso = toInputValue(day);
              const isSelected = toInputValue(selectedDate) === iso;
              const isToday = toInputValue(today) === iso;
              const minDate = toDateWithTime(state.min_date);
              const maxDate = toDateWithTime(state.max_date);
              const outOfRange = (minDate && day < minDate) || (maxDate && day > maxDate);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!!outOfRange}
                  onClick={() => handleSelectDay(day)}
                  style={{
                    ...btnBase,
                    padding: "5px 2px",
                    textAlign: "center",
                    borderRadius: 4,
                    fontWeight: isSelected ? 700 : 400,
                    // Use the captured accent color for the selected day background,
                    // and white text on top so it is always legible.
                    background: isSelected ? inheritedStyles.color : "transparent",
                    color: isSelected ? "#fff" : inheritedStyles.color,
                    outline: isToday && !isSelected ? `1px solid ${inheritedStyles.color}` : "none",
                    opacity: outOfRange ? 0.25 : 1,
                    cursor: outOfRange ? "not-allowed" : "pointer",
                  }}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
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
window.BubbleReactPlugin.DatePicker = {

  /**
   * Called by Bubble whenever the element is rendered or its properties change.
   *
   * Supported properties:
   *   initial_value    – string "YYYY-MM-DD" | ISO string | Date | null
   *   time             – string "HH:MM" applied when building the Date (default "12:00")
   *   placeholder      – string (optional, default "Select date")
   *   min_date         – string "YYYY-MM-DD" | null  (optional)
   *   max_date         – string "YYYY-MM-DD" | null  (optional)
   *   disabled         – boolean (optional)
   *   border_thickness – number (px, default 1)
   *   border_color     – string (color, default "currentColor")
   *   border_radius    – number (px, default 6)
   *
   * Published states:
   *   date_value     – Date object at the selected date + time property, or null
   *
   * Triggered events:
   *   date_changed   – fired whenever the user picks a new date
   */
  render(element: HTMLElement, properties: any, bubble: any) {
    if (!element._store) {
      element._store = createStore(properties);
    } else {
      // On subsequent renders, update all properties EXCEPT initial_value.
      // initial_value is only used to seed the date on first mount; pushing it
      // again would trigger the useEffect and overwrite the user's selection.
      const { initial_value: _omit, ...rest } = properties;
      element._store.setState(rest);
    }

    if (!element._root) element._root = ReactDOM.createRoot(element);

    element._bubble = bubble;

    element._root.render(
      <DatePickerComponent store={element._store} bubble={bubble} />
    );

  },

  /**
   * Action: programmatically set the selected date.
   * @param value  "YYYY-MM-DD" string, ISO string, or Date object.
   */
  setValue(element: HTMLElement, value: string | Date | null) {
    if (!element._store) {
      console.warn("[BubbleReactPlugin.DatePicker] setValue called before render");
      return;
    }
    const date = toDateWithTime(value, element._store.getState().time);
    element._store.setState({ initial_value: value, date_value: date ? date.toISOString() : null });
    element._bubble?.publishState?.("date_value", date ?? null);
    element._bubble?.triggerEvent?.("date_changed");
  },

  destroy(element: HTMLElement) {
    if (element._root) {
      element._root.unmount();
      delete element._root;
      delete element._store;
      delete element._bubble;
    }
  }
};
