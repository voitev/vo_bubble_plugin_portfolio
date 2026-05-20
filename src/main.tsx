/**
 * DEV PREVIEW ONLY — src/main.tsx
 *
 * Simulates the Bubble.io runtime for the dropdown_search plugin.
 * The actual bundle entry is src/dropdown_search.tsx (see vite.config.ts).
 */

import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
// Side-effect imports: run the files so the bridge registers itself on
// window.BubbleReactPlugin. No named exports are used from these files —
// the preview wrappers call the same window.BubbleReactPlugin API that Bubble uses.
import "./date-picker";
import "./dropdown_search";

/* ------------------------------------------------------------------
   Helpers
------------------------------------------------------------------ */
function parseOptions(raw: any): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch { /* fall through */ }
    }
    const sep = trimmed.includes("\n") ? "\n" : ",";
    return trimmed.split(sep).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

/* ------------------------------------------------------------------
   makeBubble — creates the same bubble shim passed by Bubble's runtime,
   routing publishState / triggerEvent to the preview log.
------------------------------------------------------------------ */
function makeBubble(onLog: (key: string, value: any) => void) {
  return {
    publishState: (key: string, value: any) => onLog(key, value),
    triggerEvent: (name: string) => onLog("event", name),
  };
}

/* ------------------------------------------------------------------
   BridgePreview — generic wrapper that mounts a plugin component via
   the real window.BubbleReactPlugin bridge, exactly as Bubble does.
   This guarantees the preview always reflects the built component code.
------------------------------------------------------------------ */
function BridgePreview({ pluginKey, properties, onLog }: {
  pluginKey: string;
  properties: any;
  onLog: (key: string, value: any) => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef(makeBubble(onLog));

  // Re-create the bubble shim when onLog changes (tab switch clears log)
  useEffect(() => {
    bubbleRef.current = makeBubble(onLog);
  }, [onLog]);

  // Initial mount
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const bridge = (window as any).BubbleReactPlugin?.[pluginKey];
    if (!bridge) { console.warn(`[v0] BridgePreview: window.BubbleReactPlugin.${pluginKey} not found`); return; }
    bridge.render(el, properties, bubbleRef.current);
    return () => bridge.destroy?.(el);
  }, []);

  // Re-render when properties change (Apply button)
  useEffect(() => {
    const el = elRef.current;
    if (!el || !el._store) return;
    const bridge = (window as any).BubbleReactPlugin?.[pluginKey];
    bridge?.render(el, properties, bubbleRef.current);
  }, [properties]);

  return <div ref={elRef} style={{ width: "100%" }} />;
}

/* ------------------------------------------------------------------
   Log entry type
------------------------------------------------------------------ */
interface LogEntry {
  time: string;
  key: string;
  value: string;
}

/* ------------------------------------------------------------------
   Preview shell
------------------------------------------------------------------ */
function Preview() {
  const [activeTab, setActiveTab] = useState<"dropdown" | "datepicker">("dropdown");
  const [log, setLog] = useState<LogEntry[]>([]);

  // Property panel state (draft — committed on Apply)
  const [optionsText, setOptionsText] = useState(
    "Apple\nBanana\nCherry\nDate\nElderberry\nFig\nGrape\nHoneydew\nKiwi\nLemon"
  );
  const [placeholder, setPlaceholder] = useState("Select options...");
  const [disabled, setDisabled] = useState(false);
  const [borderThickness, setBorderThickness] = useState(1);
  const [borderColor, setBorderColor] = useState("#1a1a2e");
  const [borderRadius, setBorderRadius] = useState(6);
  const [checkboxColor, setCheckboxColor] = useState("#1a1a2e");

  // Wrapper simulation
  const [wrapperColor, setWrapperColor] = useState("#1a1a2e");
  const [wrapperFontSize, setWrapperFontSize] = useState("14");
  const [wrapperFontFamily, setWrapperFontFamily] = useState("system-ui, sans-serif");
  const [wrapperFontWeight, setWrapperFontWeight] = useState("400");

  // Committed (applied) values
  const [applied, setApplied] = useState({
    options: parseOptions("Apple\nBanana\nCherry\nDate\nElderberry\nFig\nGrape\nHoneydew\nKiwi\nLemon"),
    placeholder: "Select options...",
    disabled: false,
    border_thickness: 1,
    border_color: "#1a1a2e",
    border_radius: 6,
    checkbox_color: "#1a1a2e",
  });

  const handleApply = () => {
    setApplied({
      options: parseOptions(optionsText),
      placeholder,
      disabled,
      border_thickness: borderThickness,
      border_color: borderColor,
      border_radius: borderRadius,
      checkbox_color: checkboxColor,
    });
  };

  // Date picker properties
  const [dpInitialValue, setDpInitialValue] = useState("");
  const [dpTime, setDpTime] = useState("12:00");
  const [dpPlaceholder, setDpPlaceholder] = useState("Select date");
  const [dpMinDate, setDpMinDate] = useState("");
  const [dpMaxDate, setDpMaxDate] = useState("");
  const [dpDisabled, setDpDisabled] = useState(false);
  const [dpBorderThickness, setDpBorderThickness] = useState(1);
  const [dpBorderColor, setDpBorderColor] = useState("#1a1a2e");
  const [dpBorderRadius, setDpBorderRadius] = useState(6);
  const [dpApplied, setDpApplied] = useState({
    initial_value: "", time: "12:00", placeholder: "Select date",
    min_date: "", max_date: "", disabled: false,
    border_thickness: 1, border_color: "#1a1a2e", border_radius: 6,
  });
  const handleDpApply = () => setDpApplied({
    initial_value: dpInitialValue, time: dpTime, placeholder: dpPlaceholder,
    min_date: dpMinDate, max_date: dpMaxDate, disabled: dpDisabled,
    border_thickness: dpBorderThickness, border_color: dpBorderColor, border_radius: dpBorderRadius,
  });

  const addLog = (key: string, value: any) => {
    const formatted = Array.isArray(value)
      ? `[${value.map((v) => `"${v}"`).join(", ")}]`
      : String(value);
    setLog((prev) => [
      { time: new Date().toLocaleTimeString(), key, value: formatted },
      ...prev.slice(0, 19),
    ]);
  };

  return (
    <div style={shell.page}>
      <header style={shell.header}>
        <span style={shell.badge}>Bubble Plugin</span>
        <h1 style={shell.title}>Plugin Preview</h1>
        <p style={shell.subtitle}>
          Simulates the Bubble.io runtime. Edit properties on the left and press "Apply" to
          re-render. Interact with the component to see published state and triggered events.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          {(["dropdown", "datepicker"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => { setActiveTab(tab); setLog([]); }}
              style={{
                padding: "7px 18px",
                borderRadius: 7,
                border: "1px solid #dde1e7",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
                background: activeTab === tab ? "#3b5bdb" : "#fff",
                color: activeTab === tab ? "#fff" : "#555",
              }}
            >
              {tab === "dropdown" ? "Dropdown Search" : "Date Picker"}
            </button>
          ))}
        </div>
      </header>

      <main style={shell.main}>
        {activeTab === "dropdown" && (
        <>{/* Left: property controls */}
        <section style={shell.card}>
          <h2 style={shell.sectionTitle}>Properties</h2>

          <Field label="options (one per line or comma-separated)">
            <textarea
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              rows={8}
              style={{ ...shell.input, resize: "vertical", fontFamily: "monospace" }}
            />
          </Field>

          <Field label="placeholder">
            <input
              type="text"
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              style={shell.input}
            />
          </Field>

          <Field label="disabled">
            <label style={shell.checkRow}>
              <input
                type="checkbox"
                checked={disabled}
                onChange={(e) => setDisabled(e.target.checked)}
              />
              <span style={{ fontSize: 13, color: "#555" }}>disabled</span>
            </label>
          </Field>

          <Field label="border_thickness (px)">
            <input
              type="number"
              value={borderThickness}
              min={0}
              max={10}
              onChange={(e) => setBorderThickness(Number(e.target.value))}
              style={shell.input}
            />
          </Field>

          <Field label="border_color">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={borderColor}
                onChange={(e) => setBorderColor(e.target.value)}
                style={{ width: 36, height: 32, padding: 2, border: "1px solid #dde1e7", borderRadius: 4, cursor: "pointer" }}
              />
              <input
                type="text"
                value={borderColor}
                onChange={(e) => setBorderColor(e.target.value)}
                style={{ ...shell.input, flex: 1 }}
              />
            </div>
          </Field>

          <Field label="border_radius (px)">
            <input
              type="number"
              value={borderRadius}
              min={0}
              max={30}
              onChange={(e) => setBorderRadius(Number(e.target.value))}
              style={shell.input}
            />
          </Field>

          <Field label="checkbox_color">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={checkboxColor}
                onChange={(e) => setCheckboxColor(e.target.value)}
                style={{ width: 36, height: 32, padding: 2, border: "1px solid #dde1e7", borderRadius: 4, cursor: "pointer" }}
              />
              <input
                type="text"
                value={checkboxColor}
                onChange={(e) => setCheckboxColor(e.target.value)}
                style={{ ...shell.input, flex: 1 }}
              />
            </div>
          </Field>

          <button style={shell.button} onClick={handleApply}>
            Apply / Re-render
          </button>

          <h2 style={{ ...shell.sectionTitle, marginTop: 24 }}>Bubble wrapper styles</h2>
          <p style={{ fontSize: 11, color: "#aaa", marginTop: -10, marginBottom: 14 }}>
            Simulates CSS Bubble applies to its outer div. The component inherits these.
          </p>

          <Field label="color">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                value={wrapperColor}
                onChange={(e) => setWrapperColor(e.target.value)}
                style={{ width: 36, height: 32, padding: 2, border: "1px solid #dde1e7", borderRadius: 4, cursor: "pointer" }}
              />
              <input
                type="text"
                value={wrapperColor}
                onChange={(e) => setWrapperColor(e.target.value)}
                style={{ ...shell.input, flex: 1 }}
              />
            </div>
          </Field>

          <Field label="font-size (px)">
            <input
              type="number"
              value={wrapperFontSize}
              min={8}
              max={72}
              onChange={(e) => setWrapperFontSize(e.target.value)}
              style={shell.input}
            />
          </Field>

          <Field label="font-family">
            <select
              value={wrapperFontFamily}
              onChange={(e) => setWrapperFontFamily(e.target.value)}
              style={shell.input}
            >
              <option value="system-ui, sans-serif">system-ui</option>
              <option value="Georgia, serif">Georgia (serif)</option>
              <option value="'Courier New', monospace">Courier New (mono)</option>
              <option value="Arial, sans-serif">Arial</option>
              <option value="'Times New Roman', serif">Times New Roman</option>
            </select>
          </Field>

          <Field label="font-weight">
            <select
              value={wrapperFontWeight}
              onChange={(e) => setWrapperFontWeight(e.target.value)}
              style={shell.input}
            >
              <option value="300">300 — Light</option>
              <option value="400">400 — Regular</option>
              <option value="600">600 — Semi-bold</option>
              <option value="700">700 — Bold</option>
            </select>
          </Field>
        </section>

        {/* Centre: live component */}
        <section style={{ ...shell.card, flex: "1 1 260px" }}>
          <h2 style={shell.sectionTitle}>Component</h2>
          <p style={{ fontSize: 11, color: "#aaa", marginTop: -10, marginBottom: 14 }}>
            Wrapped in a simulated Bubble div. Typography inherits automatically.
          </p>
          <div
            style={{
              color: wrapperColor,
              fontSize: `${wrapperFontSize}px`,
              fontFamily: wrapperFontFamily,
              fontWeight: wrapperFontWeight,
              border: "1px dashed #dde1e7",
              borderRadius: 6,
              padding: 12,
            }}
          >
            <BridgePreview
              key={JSON.stringify(applied)}
              pluginKey="DropdownSearch"
              properties={applied}
              onLog={addLog}
            />
          </div>

          {/* Test setSelected with BubbleStringArray format */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #e2e8f0" }}>
            <p style={{ fontSize: 11, color: "#aaa", margin: "0 0 8px" }}>
              Test setSelected action:
            </p>
            <button
              type="button"
              style={{ ...shell.button, marginTop: 0, background: "#f0f0f0", color: "#666", fontSize: 12 }}
              onClick={() => {
                // Simulate Bubble's BubbleStringArray object
                const bubbleArray = {
                  0: "Apple",
                  1: "Banana",
                  length: () => 2,
                  get: (from: number, len: number) => ["Apple", "Banana"].slice(from, from + len),
                };
                addLog("setSelected", bubbleArray);
              }}
            >
              Simulate setSelected
            </button>
          </div>
        </section>

        {/* Right: Bubble state / event log */}
        <section style={{ ...shell.card, flex: "1 1 280px" }}>
          <h2 style={shell.sectionTitle}>Bubble state / events</h2>
          {log.length === 0 ? (
            <p style={{ fontSize: 12, color: "#aaa", margin: 0 }}>
              Select an option to see output here.
            </p>
          ) : (
            <ul style={shell.logList}>
              {log.map((entry, i) => (
                <li key={i} style={shell.logItem}>
                  <span style={shell.logTime}>{entry.time}</span>
                  <span style={entry.key === "event" ? shell.logEvent : shell.logKey}>
                    {entry.key}
                  </span>
                  <span style={shell.logValue}>{entry.value}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        </>)}

        {activeTab === "datepicker" && (
        <>
        {/* Left: Date Picker properties */}
        <section style={shell.card}>
          <h2 style={shell.sectionTitle}>Properties</h2>

          <Field label="initial_value (YYYY-MM-DD)">
            <input type="date" value={dpInitialValue} onChange={(e) => setDpInitialValue(e.target.value)} style={shell.input} />
          </Field>
          <Field label="time (HH:MM)">
            <input type="time" value={dpTime} onChange={(e) => setDpTime(e.target.value)} style={shell.input} />
          </Field>
          <Field label="placeholder">
            <input type="text" value={dpPlaceholder} onChange={(e) => setDpPlaceholder(e.target.value)} style={shell.input} />
          </Field>
          <Field label="min_date (YYYY-MM-DD)">
            <input type="date" value={dpMinDate} onChange={(e) => setDpMinDate(e.target.value)} style={shell.input} />
          </Field>
          <Field label="max_date (YYYY-MM-DD)">
            <input type="date" value={dpMaxDate} onChange={(e) => setDpMaxDate(e.target.value)} style={shell.input} />
          </Field>
          <Field label="disabled">
            <label style={shell.checkRow}>
              <input type="checkbox" checked={dpDisabled} onChange={(e) => setDpDisabled(e.target.checked)} />
              <span style={{ fontSize: 13, color: "#555" }}>disabled</span>
            </label>
          </Field>
          <Field label="border_thickness (px)">
            <input type="number" value={dpBorderThickness} min={0} max={10} onChange={(e) => setDpBorderThickness(Number(e.target.value))} style={shell.input} />
          </Field>
          <Field label="border_color">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="color" value={dpBorderColor} onChange={(e) => setDpBorderColor(e.target.value)} style={{ width: 36, height: 32, padding: 2, border: "1px solid #dde1e7", borderRadius: 4, cursor: "pointer" }} />
              <input type="text" value={dpBorderColor} onChange={(e) => setDpBorderColor(e.target.value)} style={{ ...shell.input, flex: 1 }} />
            </div>
          </Field>
          <Field label="border_radius (px)">
            <input type="number" value={dpBorderRadius} min={0} max={30} onChange={(e) => setDpBorderRadius(Number(e.target.value))} style={shell.input} />
          </Field>
          <button style={shell.button} onClick={handleDpApply}>Apply / Re-render</button>
        </section>

        {/* Centre: live date picker */}
        <section style={{ ...shell.card, flex: "1 1 260px" }}>
          <h2 style={shell.sectionTitle}>Component</h2>
          <p style={{ fontSize: 11, color: "#aaa", marginTop: -10, marginBottom: 14 }}>
            Wrapped in a simulated Bubble div. Typography inherits automatically.
          </p>
          <div style={{ color: wrapperColor, fontSize: `${wrapperFontSize}px`, fontFamily: wrapperFontFamily, fontWeight: wrapperFontWeight, border: "1px dashed #dde1e7", borderRadius: 6, padding: 12 }}>
            <BridgePreview
              key={JSON.stringify(dpApplied)}
              pluginKey="DatePicker"
              properties={dpApplied}
              onLog={addLog}
            />
          </div>
        </section>

        {/* Right: log */}
        <section style={{ ...shell.card, flex: "1 1 280px" }}>
          <h2 style={shell.sectionTitle}>Bubble state / events</h2>
          {log.length === 0 ? (
            <p style={{ fontSize: 12, color: "#aaa", margin: 0 }}>Pick a date to see output here.</p>
          ) : (
            <ul style={shell.logList}>
              {log.map((entry, i) => (
                <li key={i} style={shell.logItem}>
                  <span style={shell.logTime}>{entry.time}</span>
                  <span style={entry.key === "event" ? shell.logEvent : shell.logKey}>{entry.key}</span>
                  <span style={shell.logValue}>{entry.value}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        </>)}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------
   Helper: labeled field
------------------------------------------------------------------ */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#555", marginBottom: 5 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------
   Shell styles
------------------------------------------------------------------ */
const shell: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f4f6f9",
    fontFamily: "system-ui, -apple-system, sans-serif",
    color: "#1a1a2e",
    padding: "24px 20px",
    boxSizing: "border-box",
  },
  header: { maxWidth: 1040, margin: "0 auto 24px" },
  badge: {
    display: "inline-block",
    background: "#e8f0fe",
    color: "#3b5bdb",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: "uppercase",
    padding: "3px 10px",
    borderRadius: 20,
    marginBottom: 10,
  },
  title: { margin: "0 0 6px", fontSize: 24, fontWeight: 700, color: "#1a1a2e" },
  subtitle: { margin: 0, fontSize: 13, color: "#666", lineHeight: 1.5 },
  main: {
    maxWidth: 1040,
    margin: "0 auto",
    display: "flex",
    flexWrap: "wrap",
    gap: 20,
    alignItems: "flex-start",
  },
  card: {
    background: "#fff",
    borderRadius: 10,
    border: "1px solid #e2e8f0",
    padding: "20px 22px",
    flex: "1 1 240px",
    boxSizing: "border-box",
  },
  sectionTitle: {
    margin: "0 0 16px",
    fontSize: 13,
    fontWeight: 600,
    color: "#888",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  input: {
    width: "100%",
    padding: "7px 10px",
    fontSize: 13,
    border: "1px solid #dde1e7",
    borderRadius: 6,
    outline: "none",
    boxSizing: "border-box",
    background: "#fafafa",
    color: "#222",
  },
  checkRow: { display: "flex", alignItems: "center", gap: 8, cursor: "pointer" },
  button: {
    marginTop: 18,
    width: "100%",
    padding: "9px 16px",
    background: "#3b5bdb",
    color: "#fff",
    border: "none",
    borderRadius: 7,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: 0.2,
  },
  logList: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 },
  logItem: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: 6,
    padding: "8px 10px",
  },
  logTime: { fontSize: 10, color: "#aaa" },
  logKey: { fontSize: 12, fontWeight: 700, color: "#3b5bdb" },
  logEvent: { fontSize: 12, fontWeight: 700, color: "#2a9d5c" },
  logValue: { fontSize: 11, color: "#444", wordBreak: "break-all" },
};

/* ------------------------------------------------------------------
   Mount
------------------------------------------------------------------ */
ReactDOM.createRoot(document.getElementById("root")!).render(<Preview />);
