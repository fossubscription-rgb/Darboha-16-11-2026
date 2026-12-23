"use client";

import { useEffect, useMemo, useState } from "react";

const NAMES = [
  "Dashboard",
  "Student Database",
  "Daily Attendance",
  "Message Designer",
  "Send Messages",
  "Message History",
  "WhatsApp Setup",
  "Settings",
] as const;

const FIELDS = ["Student ID", "Student Name", "Grade", "Section", "Parent Name", "Phone 1", "Phone 2"] as const;
const VARS = [...FIELDS, "Date", "Status"];

type Student = Record<(typeof FIELDS)[number], string>;
type Template = { name: string; body: string; meta: string; language: string; approvedBody: string };
type Job = { id: string; data: string; state: string; due: string; detail: string };
type State = {
  students: Student[];
  templates: Template[];
  attendance: { day: string; id: string; status: string }[];
  jobs: Job[];
  settings: Record<string, unknown>;
  viewer?: { name: string; simulated: boolean };
};
type PreviewStudent = {
  row: number;
  studentId: string;
  studentName: string;
  grade: string;
  section: string;
  parentName: string;
  phone1: string;
  phone2: string;
  errors: string[];
};

function today() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

async function api<T>(path: string, data?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, data === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed");
  return body as T;
}

export function SchoolNotify() {
  const [page, setPage] = useState(0);
  const [state, setState] = useState<State | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const [day, setDay] = useState(today());
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Student | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewStudent[] | null>(null);
  const [attPreview, setAttPreview] = useState<{ studentId: string; status: string }[] | null>(null);
  const [importMode, setImportMode] = useState<"update" | "replace">("update");
  const [selectedTemplate, setSelectedTemplate] = useState("Absence");
  const [draft, setDraft] = useState<Template | null>(null);
  const [sendPreview, setSendPreview] = useState<{
    recipients: { phone: string; body: string; duplicate: boolean; dedupe: string }[];
    excluded: { id: string; reason: string }[];
  } | null>(null);
  const [audience, setAudience] = useState<Record<string, unknown> | null>(null);
  const [wa, setWa] = useState<{ status: string; detail?: string; qr?: string; code?: string; phone?: string; progress?: number; transport?: string; apiReady?: boolean }>({ status: "Checking connection…" });
  const [pairPhone, setPairPhone] = useState(false);
  const [pairNumber, setPairNumber] = useState("");
  const [diagnostics, setDiagnostics] = useState<{
    helperRunning?: boolean;
    savedSession?: boolean;
    helperStatus?: string;
    helperDetail?: string;
    dataDir?: string;
    apiReady?: boolean;
    log?: string[];
    nodeVersion?: string;
    browserDetected?: boolean;
    browserPath?: string;
    puppeteerVersion?: string;
    authenticationStatus?: string;
    sessionStatus?: string;
    lastError?: string;
    lastConnectedAt?: string;
    oneDriveRisk?: boolean;
  } | null>(null);

  async function load() {
    const next = await api<State>("state");
    setState(next);
    return next;
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    const tick = () => api<typeof wa>("wa-status").then(setWa).catch((err: Error) => setWa({ status: "Error", detail: err.message }));
    tick();
    const timer = setInterval(tick, 2500);
    return () => clearInterval(timer);
  }, []);

  const jobs = useMemo(() => (state?.jobs || []).map((job) => ({ ...job, x: JSON.parse(job.data) as { day: string; phone: string; body: string; ids: string[] } })), [state]);
  const template = draft || state?.templates.find((item) => item.name === selectedTemplate) || state?.templates[0];

  async function run(fn: () => Promise<void>) {
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  }

  async function previewFile(kind: "students" | "attendance", file?: File) {
    if (!file) throw new Error("Choose an Excel file first.");
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    const response = await fetch("/api/import/preview", { method: "POST", body: form });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Could not preview the file.");
    if (kind === "students") {
      setPreview(body.rows);
      setNotice(`Preview ready: ${body.valid} valid row(s), ${body.invalid} with errors. Nothing has been imported yet.`);
    } else {
      setAttPreview(body.rows);
      setNotice(`Attendance preview ready: ${body.rows.length} row(s). Confirm to save.`);
    }
  }

  if (error && !state) {
    return (
      <main style={{ maxWidth: 560, margin: "12vh auto" }} className="panel">
        <div className="logo-tile"><img src="/fos-logo.png" alt="Finland Oman School logo" /></div>
        <h1>Finland Oman School</h1>
        <p>This portal is available only to authorized signed-in staff.</p>
        <p className="error">{error}</p>
      </main>
    );
  }
  if (!state) return <main className="panel" style={{ margin: 24 }}>Loading SchoolNotify…</main>;

  const filtered = state.students.filter((student) => Object.values(student).join(" ").toLowerCase().includes(search.toLowerCase()));
  const todayRows = state.attendance.filter((item) => item.day === day);

  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <div className="logo-tile"><img src="/fos-logo.png" alt="Finland Oman School logo" /></div>
          <strong>Finland Oman School</strong>
          <span>SchoolNotify · attendance system</span>
        </div>
        <button className="menu secondary" type="button" onClick={() => setMenu((value) => !value)}>Menu</button>
        <nav className={menu ? "open" : ""}>
          {NAMES.map((name, index) => (
            <button key={name} className={page === index ? "active" : ""} type="button" onClick={() => { setPage(index); setMenu(false); setNotice(""); setError(""); }}>
              {name}
            </button>
          ))}
        </nav>
      </aside>
      <main>
        <header>
          <div className="header-brand">
            <div className="logo-tile"><img src="/fos-logo.png" alt="" /></div>
            <div>
              <h2>{NAMES[page]}</h2>
              <span className="muted">{String(state.settings.school || "Finland Oman School")}</span>
            </div>
          </div>
          <span className="status">{String(state.settings.transport || wa.transport || "linked") === "linked" ? `WhatsApp: ${wa.status}` : (state.settings.whatsappConfigured ? "● WhatsApp API configured" : "○ WhatsApp API not configured")}</span>
        </header>
        {notice ? <div className="notice">{notice}</div> : null}
        {error ? <div className="notice error">{error}</div> : null}

        {page === 0 ? (
          <>
            <div className="stats">
              {[
                ["Total students", state.students.length],
                ["Absent today", todayRows.filter((item) => item.status === "Absent").length],
                ["Sent today", jobs.filter((job) => job.x.day === day && ["Accepted by API", "Submitted via linked device"].includes(job.state)).length],
                ["Queued / pending / failed", jobs.filter((job) => ["Queued", "Pending", "Failed"].includes(job.state)).length],
              ].map(([label, value]) => (
                <div className="stat" key={String(label)}><span className="muted">{label}</span><strong>{value}</strong></div>
              ))}
            </div>
            <section className="panel">
              <h3>Quick actions</h3>
              <div className="row">
                <button type="button" onClick={() => setPage(2)}>Upload attendance</button>
                <button type="button" className="secondary" onClick={() => setPage(3)}>Design message</button>
                <button type="button" className="secondary" onClick={() => setPage(4)}>Review recipients</button>
              </div>
            </section>
            <section className="panel">
              <h3>Attendance summary</h3>
              <div className="scroll">
                <table>
                  <thead><tr><th>Grade</th><th>Registered</th><th>Absent today</th><th>Late today</th></tr></thead>
                  <tbody>
                    {[...new Set(state.students.map((student) => student.Grade))].map((grade) => {
                      const ids = state.students.filter((student) => student.Grade === grade).map((student) => student["Student ID"]);
                      return (
                        <tr key={grade || "none"}>
                          <td>{grade || "Unassigned"}</td>
                          <td>{ids.length}</td>
                          <td>{todayRows.filter((item) => ids.includes(item.id) && item.status === "Absent").length}</td>
                          <td>{todayRows.filter((item) => ids.includes(item.id) && item.status === "Late").length}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
            <History
              jobs={jobs.slice(0, 5)}
              onCancel={(id) => run(async () => { await api("cancel", { id }); await load(); setNotice("Queued message canceled."); })}
              onResend={(id) => run(async () => {
                await api("resend", { id });
                const next = await load();
                const job = next.jobs.find((item) => item.id === id);
                setNotice(job ? `Resend recorded as ${job.state}.` : "Resend finished.");
              })}
            />
          </>
        ) : null}

        {page === 1 ? (
          <section className="panel">
            <h3>Student records</h3>
            <div className="row">
              <a className="button secondary" href="/download/students-template">Download Excel template</a>
              <a className="button secondary" href="/download/students">Export students</a>
              <button type="button" onClick={() => { setEditId(null); setEditor({ "Student ID": "", "Student Name": "", Grade: "", Section: "", "Parent Name": "", "Phone 1": "", "Phone 2": "" }); }}>+ Add student</button>
              <button type="button" className="danger" onClick={() => run(async () => {
                if (!confirm("Clear all data? This deletes every student record at once.")) return;
                await api("students/clear", { confirm: true });
                setPreview(null);
                await load();
                setNotice("All student records were cleared.");
              })}>Clear All Data</button>
            </div>
            <div className="drop">
              <input type="file" accept=".xlsx,.csv" onChange={(event) => run(() => previewFile("students", event.target.files?.[0]))} />
              <p className="muted">Preview the Excel or CSV file before import or replace. Columns: Student ID, Student Name, Grade, Section, Parent Name, Phone 1, Phone 2.</p>
              <div className="row">
                <label>Import option
                  <select value={importMode} onChange={(event) => setImportMode(event.target.value as "update" | "replace")}>
                    <option value="update">Update existing records</option>
                    <option value="replace">Replace All Data</option>
                  </select>
                </label>
                <button type="button" disabled={!preview} onClick={() => run(async () => {
                  if (!preview) return;
                  if (preview.some((row) => row.errors.length)) throw new Error("Fix rows with errors before importing.");
                  if (importMode === "replace" && !confirm("Replace All Data? This deletes all previously imported student records, then imports the previewed file.")) return;
                  const result = await api<{ count: number }>("import/confirm", { kind: "students", mode: importMode, confirm: importMode === "replace", rows: preview });
                  setPreview(null);
                  await load();
                  setNotice(`${result.count} records imported successfully.`);
                })}>{importMode === "replace" ? "Confirm replace" : "Confirm import"}</button>
              </div>
            </div>
            {preview ? (
              <div className="scroll">
                <table>
                  <thead><tr><th>Row</th><th>ID</th><th>Name</th><th>Grade / section</th><th>Parent</th><th>Phone 1</th><th>Phone 2</th><th>Check</th></tr></thead>
                  <tbody>
                    {preview.map((row) => (
                      <tr key={`${row.row}-${row.studentId}`}>
                        <td>{row.row}</td><td>{row.studentId}</td><td>{row.studentName}</td><td>{row.grade} / {row.section}</td><td>{row.parentName}</td><td>{row.phone1}</td><td>{row.phone2}</td><td>{row.errors.join(" ") || "Ready"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, ID, grade or phone" />
            <div className="scroll">
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Grade / section</th><th>Parent</th><th>Phone 1</th><th>Phone 2</th><th>Action</th></tr></thead>
                <tbody>
                  {filtered.map((student) => (
                    <tr key={student["Student ID"]}>
                      <td>{student["Student ID"]}</td>
                      <td>{student["Student Name"]}</td>
                      <td>{student.Grade} / {student.Section}</td>
                      <td>{student["Parent Name"]}</td>
                      <td>{student["Phone 1"]}</td>
                      <td>{student["Phone 2"]}</td>
                      <td>
                        <button type="button" className="secondary" onClick={() => { setEditId(student["Student ID"]); setEditor({ ...student }); }}>Edit</button>{" "}
                        <button type="button" className="danger" onClick={() => run(async () => {
                          if (!confirm("Delete this student from the database?")) return;
                          await api("delete", { id: student["Student ID"], confirm: true });
                          await load();
                        })}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {editor ? (
              <section className="panel">
                <h3>{editId ? "Edit student" : "Add student"}</h3>
                <div className="grid">
                  {FIELDS.map((field) => (
                    <label key={field}>{field}
                      <input value={editor[field]} readOnly={field === "Student ID" && Boolean(editId)} onChange={(event) => setEditor({ ...editor, [field]: event.target.value })} />
                    </label>
                  ))}
                </div>
                <div className="row">
                  <button type="button" onClick={() => run(async () => { await api("student", editor); setEditor(null); await load(); setNotice("Student saved."); })}>Save student</button>
                  <button type="button" className="secondary" onClick={() => setEditor(null)}>Cancel</button>
                </div>
              </section>
            ) : null}
          </section>
        ) : null}

        {page === 2 ? (
          <>
            <section className="panel">
              <h3>Daily attendance</h3>
              <label>Attendance date<input type="date" value={day} onChange={(event) => setDay(event.target.value)} /></label>
              <div className="row"><a className="button secondary" href="/download/attendance-template">Download absence template</a></div>
              <div className="drop">
                <input type="file" accept=".xlsx" onChange={(event) => run(() => previewFile("attendance", event.target.files?.[0]))} />
                <button type="button" disabled={!attPreview} onClick={() => run(async () => {
                  const result = await api<{ count: number }>("import/confirm", { kind: "attendance", day, rows: attPreview });
                  setAttPreview(null);
                  await load();
                  setNotice(`${result.count} attendance records saved.`);
                })}>Confirm attendance import</button>
              </div>
              {attPreview ? <p className="muted">{attPreview.length} attendance row(s) previewed.</p> : null}
              <AttendanceForm students={state.students} day={day} onSaved={async () => { await load(); setNotice("Attendance saved."); }} />
              <p className="muted">Existing IDs are updated, not duplicated.</p>
            </section>
            <section className="panel">
              <h3>Attendance records</h3>
              <table>
                <thead><tr><th>ID</th><th>Student name</th><th>Grade</th><th>Status</th></tr></thead>
                <tbody>
                  {todayRows.map((item) => {
                    const student = state.students.find((row) => row["Student ID"] === item.id);
                    return <tr key={item.id}><td>{item.id}</td><td>{student?.["Student Name"]}</td><td>{student?.Grade}</td><td>{item.status}</td></tr>;
                  })}
                </tbody>
              </table>
            </section>
          </>
        ) : null}

        {page === 3 && template ? (
          <TemplateEditor
            templates={state.templates}
            template={template}
            students={state.students}
            school={String(state.settings.school || "Finland Oman School")}
            day={day}
            onChoose={(name) => { setSelectedTemplate(name); setDraft(null); }}
            onDraft={setDraft}
            onSaved={async (name) => { setSelectedTemplate(name); setDraft(null); await load(); setNotice("Template saved."); }}
          />
        ) : null}

        {page === 4 ? (
            <SendPanel
            state={state}
            day={day}
            waStatus={wa.status}
            selectedTemplate={selectedTemplate}
            preview={sendPreview}
            onPreview={async (nextAudience) => {
              setAudience(nextAudience);
              const result = await api<{ recipients: { phone: string; body: string; duplicate: boolean; dedupe: string }[]; excluded: { id: string; reason: string }[] }>("preview", nextAudience);
              setSendPreview(result);
              return result;
            }}
            onSend={async (selected, due) => {
              if (!audience) return;
              const result = await api<{ count: number }>("queue", { ...audience, selected, due });
              setSendPreview(null);
              await load();
              setPage(5);
              setNotice(`${result.count} messages queued.`);
            }}
          />
        ) : null}

        {page === 5 ? (
          <section className="panel">
            <h3>Message history</h3>
            <div className="row">
              <a className="button secondary" href="/download/history">Export Excel report</a>
              <button type="button" className="secondary" onClick={() => run(async () => { await load(); })}>Refresh</button>
            </div>
            <p className="muted">Submitted via linked device and Accepted by API mean WhatsApp returned a message ID. That is not delivery or read confirmation. Failed or Pending notices were not recorded as sent. Successful sends are never simulated.</p>
            <History
              jobs={jobs}
              onCancel={(id) => run(async () => { await api("cancel", { id }); await load(); setNotice("Queued message canceled."); })}
              onResend={(id) => run(async () => {
                await api("resend", { id });
                const next = await load();
                const job = next.jobs.find((item) => item.id === id);
                setNotice(job ? `Resend recorded as ${job.state}.` : "Resend finished.");
              })}
            />
          </section>
        ) : null}

        {page === 6 ? (
          <section className="panel wa-card">
            <h3>Connect WhatsApp</h3>
            <p className="muted">Choose how to link your phone.</p>
            <div className="grid wa-options">
              <button className="wa-option" type="button" onClick={() => run(async () => {
                setPairPhone(false);
                await api("settings", { transport: "linked", waRemember: true, waReconnect: true });
                await load();
                setWa({ status: "Starting WhatsApp" });
                try { await api("wa-connect", { method: "qr", remember: true, reconnect: true }); }
                finally { setWa(await api("wa-status")); }
              })}><span className="wa-icon">▦</span><strong>QR Code</strong><small>Scan with WhatsApp</small></button>
              <button className="wa-option" type="button" onClick={() => setPairPhone(true)}><span className="wa-icon">▯</span><strong>Mobile Number</strong><small>Use a pairing code</small></button>
            </div>
            {pairPhone ? (
              <form className="wa-phone" onSubmit={(event) => {
                event.preventDefault();
                const number = String(new FormData(event.currentTarget).get("pairPhone") || "");
                run(async () => {
                  if (!number.trim()) throw new Error("Enter your mobile number first.");
                  await api("settings", { transport: "linked", waRemember: true, waReconnect: true });
                  await load();
                  setWa({ status: "Starting WhatsApp" });
                  try {
                    const started = await api<{ number?: string }>("wa-connect", { method: "phone", number, remember: true, reconnect: true });
                    if (started.number) setPairNumber(started.number);
                  } finally { setWa(await api("wa-status")); }
                });
              }}>
                <label>Mobile number, with or without +968<input name="pairPhone" defaultValue={pairNumber} /></label>
                <button type="submit">Get pairing code</button>
              </form>
            ) : null}
            <div className="notice wa-status" aria-live="polite">
              <b>{wa.status}</b>{wa.phone ? ` · +${wa.phone}` : ""}
              {pairNumber && pairPhone ? <p>Pairing number: +{pairNumber}</p> : null}
              {wa.progress != null ? <p>Loading {wa.progress}%</p> : null}
              {wa.detail ? <p>{wa.detail}</p> : null}
              {wa.status === "Waiting for Pairing Code" ? <p>Enter the code on the phone. A pairing code alone does not mean WhatsApp is connected.</p> : null}
              {wa.status === "Waiting for QR Scan" ? <p>Keep this page open until the status changes to Connected.</p> : null}
              {wa.status === "Error" ? <p>Use Connection diagnostics below. The helper log has the technical details.</p> : null}
              {wa.qr && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(wa.qr) ? <p><img width={240} height={240} alt="WhatsApp linking QR code" src={wa.qr} /></p> : null}
              {wa.code ? <p className="wa-code">{wa.code}</p> : null}
            </div>
            <div className="row">
              {wa.status === "Waiting for QR Scan" ? (
                <button type="button" className="secondary" onClick={() => run(async () => {
                  setWa({ status: "Starting WhatsApp", detail: "Refreshing the QR code." });
                  await api("wa-refresh", { method: "qr" });
                  setWa(await api("wa-status"));
                })}>Refresh QR code</button>
              ) : null}
              {pairPhone ? (
                <button type="button" className="secondary" onClick={() => run(async () => {
                  if (!pairNumber) throw new Error("Enter the mobile number and get a pairing code first.");
                  setWa({ status: "Starting WhatsApp", detail: "Requesting a new pairing code." });
                  await api("wa-refresh", { method: "phone", number: pairNumber });
                  setWa(await api("wa-status"));
                })}>Request a new pairing code</button>
              ) : null}
              {["Connected", "Starting WhatsApp", "Initialising Browser", "Waiting for QR Scan", "Waiting for Pairing Code", "Authenticating", "Reconnecting", "Error"].includes(wa.status) ? (
                <button type="button" className="secondary" onClick={() => { if (confirm("Disconnect this linked WhatsApp account?")) run(async () => { await api("wa-disconnect", {}); setWa(await api("wa-status")); }); }}>Disconnect</button>
              ) : null}
              <button type="button" className="secondary" onClick={() => { if (confirm("Reset the WhatsApp connection? This removes only the saved WhatsApp login on this computer. Student records, attendance, message history, and settings stay in place.")) run(async () => { await api("wa-reset", { confirm: true }); setWa(await api("wa-status")); setNotice("WhatsApp connection reset. School records were kept."); }); }}>Reset WhatsApp Connection</button>
            </div>
            <p className="muted wa-note">On your phone: WhatsApp → Linked Devices → Link a Device. For a pairing code, choose Link with phone number instead.<br />Login is remembered automatically. Unofficial linked-device connection; account restrictions are possible. WhatsApp shows Connected only after the phone login finishes.</p>
            <div className="row">
              <button type="button" className="secondary" onClick={() => run(async () => {
                await api("wa-restart", {});
                setWa(await api("wa-status"));
                setDiagnostics(await api("wa-diagnostics"));
              })}>Restart WhatsApp Helper</button>
              <button type="button" className="secondary" onClick={() => run(async () => {
                setDiagnostics(await api("wa-diagnostics", {}));
              })}>Run Connection Diagnostics</button>
              <button type="button" className="secondary" onClick={() => run(async () => {
                const opened = await api<{ opened?: boolean; folder?: string }>("wa-open-logs", {});
                setNotice(opened.opened ? "Opened the log folder." : `Log folder: ${opened.folder || "unavailable"}`);
              })}>Open Log Folder</button>
              <a className="button secondary" href="/download/wa-diagnostics">Export Diagnostic Report</a>
            </div>
            {diagnostics ? (
              <section className="panel">
                <h3>Connection diagnostics</h3>
                <p>Helper process: {diagnostics.helperRunning ? "running" : "stopped"}</p>
                <p>Node.js version: {diagnostics.nodeVersion || "unknown"}</p>
                <p>Browser detection: {diagnostics.browserDetected ? "found" : "not found"}</p>
                <p>Browser executable: {diagnostics.browserPath || "not found"}</p>
                <p>Puppeteer version: {diagnostics.puppeteerVersion || "unknown"}</p>
                <p>WhatsApp authentication: {diagnostics.authenticationStatus || diagnostics.helperStatus}</p>
                <p>Session status: {diagnostics.sessionStatus || (diagnostics.savedSession ? "saved session present" : "not saved")}</p>
                <p>Last connection error: {diagnostics.lastError || "none recorded"}</p>
                <p>Last successful connection: {diagnostics.lastConnectedAt || "none recorded"}</p>
                <p>Cloud API credentials: {diagnostics.apiReady ? "present" : "not configured"}</p>
                {diagnostics.oneDriveRisk ? <p>This copy is running from a OneDrive folder. WhatsApp sessions are stored in the local application data folder instead.</p> : null}
                {diagnostics.helperDetail ? <p>{diagnostics.helperDetail}</p> : null}
                {diagnostics.dataDir ? <p className="muted">Local data folder: {diagnostics.dataDir}</p> : null}
                <pre className="muted" style={{ whiteSpace: "pre-wrap", maxHeight: 220, overflow: "auto" }}>{(diagnostics.log || []).join("\n") || "No helper log lines yet."}</pre>
              </section>
            ) : null}
            <details>
              <summary>Test message / advanced settings</summary>
              <WhatsAppForm settings={state.settings} templates={state.templates} waStatus={wa.status} onSaved={async () => { await load(); setNotice("WhatsApp settings saved."); }} />
            </details>
          </section>
        ) : null}

        {page === 7 ? (
          <>
            <section className="panel">
              <h3>School preferences</h3>
              <SettingsForm settings={state.settings} onSaved={async () => { await load(); setNotice("Settings saved."); }} />
            </section>
            <LanNetworkForm onSaved={(message) => setNotice(message)} />
            <RemoteAccessForm onSaved={(message) => setNotice(message)} />
            <section className="panel">
              <h3>Data protection</h3>
              <p>Student and parent records are stored in the app database and are available only to signed-in staff. Access uses Grok Build sign-in; this upgrade does not add a separate local password. API credentials are kept in App Secrets, not in the browser.</p>
              <div className="row">
                <a className="button" href="/download/backup">Create backup now</a>
                <a className="button secondary" href="/download/full-backup">Create full backup</a>
              </div>
              <form onSubmit={(event) => {
                event.preventDefault();
                const file = (event.currentTarget.elements.namedItem("backupFile") as HTMLInputElement | null)?.files?.[0];
                run(async () => {
                  if (!file) throw new Error("Choose a SchoolNotify backup file first.");
                  if (!confirm("Restore this backup? Current local students, attendance, settings, and message history will be replaced. No WhatsApp messages will be sent.")) return;
                  const backup = JSON.parse(await file.text());
                  const result = await api<{ students: number; attendance: number; jobs: number }>("restore", { confirm: true, backup });
                  await load();
                  setNotice(`Backup restored: ${result.students} students, ${result.attendance} attendance rows, ${result.jobs} history rows. No messages were sent.`);
                });
              }}>
                <label>Restore full backup<input name="backupFile" type="file" accept="application/json,.json" /></label>
                <button type="submit" className="secondary">Restore full backup</button>
              </form>
            </section>
          </>
        ) : null}

        <footer>SchoolNotify · Finland Oman School administration portal{state.viewer?.simulated ? " · local preview viewer" : ""}</footer>
      </main>
    </div>
  );
}

function History({ jobs, onCancel, onResend }: { jobs: (Job & { x: { phone: string; body: string } })[]; onCancel: (id: string) => void; onResend: (id: string) => void }) {
  return (
    <section className="panel">
      <h3>Recent messages</h3>
      <div className="scroll">
        <table>
          <thead><tr><th>Date / scheduled</th><th>Recipient</th><th>Message</th><th>State</th><th>Detail</th></tr></thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.due}</td>
                <td>{job.x.phone}</td>
                <td>{job.x.body}</td>
                <td>{job.state}</td>
                <td>
                  {job.detail}
                  {job.state === "Queued" ? <> <button type="button" className="secondary" onClick={() => onCancel(job.id)}>Cancel</button></> : null}
                  {job.state === "Failed" || job.state === "Pending" ? <> <button type="button" className="secondary" onClick={() => onResend(job.id)}>Resend</button></> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AttendanceForm({ students, day, onSaved }: { students: Student[]; day: string; onSaved: () => Promise<void> }) {
  const [id, setId] = useState(students[0]?.["Student ID"] || "");
  const [status, setStatus] = useState("Absent");
  return (
    <div className="grid">
      <label>Student
        <select value={id} onChange={(event) => setId(event.target.value)}>
          {students.map((student) => <option key={student["Student ID"]} value={student["Student ID"]}>{student["Student Name"]} ({student["Student ID"]})</option>)}
        </select>
      </label>
      <label>Status
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          {["Absent", "Late", "Early departure", "Present"].map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => api("attendance", { day, id, status }).then(onSaved)}>Save attendance</button>
    </div>
  );
}

function TemplateEditor({
  templates, template, students, school, day, onChoose, onDraft, onSaved,
}: {
  templates: Template[];
  template: Template;
  students: Student[];
  school: string;
  day: string;
  onChoose: (name: string) => void;
  onDraft: (template: Template) => void;
  onSaved: (name: string) => Promise<void>;
}) {
  const [sample, setSample] = useState(0);
  const student = students[sample] || { "Student Name": "Student A", "Parent Name": "Parent Example", Grade: "7", Section: "B", "Student ID": "ST001", "Phone 1": "", "Phone 2": "" };
  const values: Record<string, string> = { ...student, Date: day, Status: "Absent" };
  const bubble = template.body.replace(/\{([^}]+)\}/g, (match, key: string) => values[key] ?? match);
  return (
    <>
      <section className="panel">
        <h3>Message templates</h3>
        <div className="row">
          <select value={template.name} onChange={(event) => onChoose(event.target.value)}>
            {templates.map((item) => <option key={item.name}>{item.name}</option>)}
          </select>
          <button type="button" className="secondary" onClick={() => onDraft({ name: "New template", body: "", meta: "", language: "en", approvedBody: "" })}>+ New template</button>
        </div>
      </section>
      <div className="grid">
        <section className="panel">
          <h3>Compose your message</h3>
          <label>Template name<input value={template.name} onChange={(event) => onDraft({ ...template, name: event.target.value })} /></label>
          <div className="row">
            <button type="button" className="secondary" onClick={() => { if (!template.body || confirm("Replace current text with sample message?")) onDraft({ ...template, body: "Dear {Parent Name}, {Student Name} from Grade {Grade} is absent today ({Date})." }); }}>English</button>
            <button type="button" className="secondary" onClick={() => { if (!template.body || confirm("Replace current text with sample message?")) onDraft({ ...template, body: "ولي أمر الطالب {Student Name} المحترم، نود إبلاغكم بأن الطالب من الصف {Grade} غائب اليوم بتاريخ {Date}." }); }}>العربية</button>
          </div>
          <p className="muted">Click any field into the message.</p>
          <div>{VARS.map((item) => <button key={item} type="button" className="chip" onClick={() => onDraft({ ...template, body: `${template.body}{${item}}` })}>{item}</button>)}</div>
          <textarea dir="auto" value={template.body} onChange={(event) => onDraft({ ...template, body: event.target.value })} />
          <button type="button" onClick={() => api("template", template).then(() => onSaved(template.name))}>Save template</button>
        </section>
        <section className="panel">
          <h3>WhatsApp live preview</h3>
          <label>Preview student
            <select value={sample} onChange={(event) => setSample(Number(event.target.value))}>
              {students.map((item, index) => <option key={item["Student ID"]} value={index}>{item["Student Name"]}</option>)}
            </select>
          </label>
          <div className="phone"><b>{school}</b><p className="bubble" dir="auto">{bubble}</p></div>
          <p className="muted">Preview uses local data. No message is sent.</p>
        </section>
      </div>
      <section className="panel">
        <h3>Approved WhatsApp template mapping</h3>
        <p className="muted">Enter the Meta-approved template name and language. Copy the exact approved body here using the named fields in place of positional variables. Only body-only positional templates are supported.</p>
        <div className="grid">
          <label>Meta template name<input value={template.meta} onChange={(event) => onDraft({ ...template, meta: event.target.value })} /></label>
          <label>Meta language code<input value={template.language || "en"} onChange={(event) => onDraft({ ...template, language: event.target.value })} /></label>
        </div>
        <label>Approved body (local named-field equivalent)<textarea dir="auto" value={template.approvedBody || ""} onChange={(event) => onDraft({ ...template, approvedBody: event.target.value })} /></label>
      </section>
    </>
  );
}

function SendPanel({
  state, day, waStatus, selectedTemplate, preview, onPreview, onSend,
}: {
  state: State;
  day: string;
  waStatus: string;
  selectedTemplate: string;
  preview: { recipients: { phone: string; body: string; duplicate: boolean; dedupe: string }[]; excluded: { id: string; reason: string }[] } | null;
  onPreview: (audience: Record<string, unknown>) => Promise<{ recipients: { phone: string; body: string; duplicate: boolean; dedupe: string }[]; excluded: { id: string; reason: string }[] }>;
  onSend: (selected: string[], due: string) => Promise<void>;
}) {
  const [sendDay, setSendDay] = useState(day);
  const [template, setTemplate] = useState(selectedTemplate);
  const [mode, setMode] = useState("attendance");
  const [status, setStatus] = useState("Absent");
  const [grade, setGrade] = useState(state.students[0]?.Grade || "");
  const [both, setBoth] = useState(false);
  const [siblings, setSiblings] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [due, setDue] = useState("");
  const linked = String(state.settings.transport || "linked") === "linked";
  const ready = linked ? waStatus === "Connected" : Boolean(state.settings.whatsappConfigured);
  return (
    <>
      <section className="panel">
        <h3>Choose recipients</h3>
        <div className="grid">
          <label>Date<input type="date" value={sendDay} onChange={(event) => setSendDay(event.target.value)} /></label>
          <label>Template<select value={template} onChange={(event) => setTemplate(event.target.value)}>{state.templates.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
          <label>Audience<select value={mode} onChange={(event) => setMode(event.target.value)}>{["attendance", "individual", "grade", "all"].map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Attendance status<select value={status} disabled={mode !== "attendance"} onChange={(event) => setStatus(event.target.value)}>{["Absent", "Late", "Early departure", "Present"].map((item) => <option key={item}>{item}</option>)}</select></label>
          {mode === "grade" ? <label>Grade<select value={grade} onChange={(event) => setGrade(event.target.value)}>{[...new Set(state.students.map((student) => student.Grade))].map((item) => <option key={item}>{item}</option>)}</select></label> : null}
        </div>
        {mode === "individual" ? state.students.map((student) => (
          <label key={student["Student ID"]}><input type="checkbox" checked={picked.includes(student["Student ID"])} onChange={(event) => setPicked((current) => event.target.checked ? [...current, student["Student ID"]] : current.filter((id) => id !== student["Student ID"]))} /> {student["Student Name"]} ({student["Student ID"]})</label>
        )) : null}
        <label><input type="checkbox" checked={both} onChange={(event) => setBoth(event.target.checked)} /> Send to both parent numbers</label>
        <label><input type="checkbox" checked={siblings} onChange={(event) => setSiblings(event.target.checked)} /> Combine siblings sharing the same number</label>
        <button type="button" onClick={() => onPreview({ day: sendDay, template, mode, grade, status: mode === "attendance" ? status : "", ids: picked, both, siblings }).then((result) => {
          const ready = (result as { recipients?: { duplicate: boolean; dedupe: string }[] } | undefined)?.recipients || preview?.recipients || [];
          setSelected(ready.filter((item) => !item.duplicate).map((item) => item.dedupe));
        })}>Preview recipients</button>
      </section>
      {preview ? (
        <section className="panel">
          <h3>Review {preview.recipients.length} recipient(s)</h3>
          <p>WhatsApp connection: {linked ? waStatus : (state.settings.whatsappConfigured ? "Cloud API configured" : "Cloud API not configured")}</p>
          <p className="muted">Recipient readiness is separate from the WhatsApp connection. A recipient marked Recipient ready can be selected, and Send stays off until WhatsApp is Connected.</p>
          <p className="muted">Excluded: {preview.excluded.length} · Duplicates are disabled.</p>
          {preview.excluded.map((item) => <div className="error" key={item.id}>{item.id}: {item.reason}</div>)}
          <table>
            <thead><tr><th>Select</th><th>Phone</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>
              {preview.recipients.map((item) => (
                <tr key={item.dedupe}>
                  <td><input type="checkbox" disabled={item.duplicate} checked={selected.includes(item.dedupe)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.dedupe] : current.filter((id) => id !== item.dedupe))} /></td>
                  <td>{item.phone}</td>
                  <td>{item.body}</td>
                  <td>{item.duplicate ? "Duplicate" : "Recipient ready"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <label>Schedule (optional)<input type="datetime-local" value={due} onChange={(event) => setDue(event.target.value)} /></label>
          <p className="muted">Send only to parents authorized to receive school notifications.</p>
          <button type="button" disabled={!selected.length || !ready} onClick={() => { if (confirm(`Queue ${selected.length} live WhatsApp messages?`)) onSend(selected, due ? due.replace("T", " ") : ""); }}>
            {due ? "Schedule messages" : "Send Now"}
          </button>
          {!ready ? <p className="muted">{linked ? "Send stays unavailable until the linked WhatsApp account is Connected. The portal will not report a fake success." : "Send stays unavailable until WhatsApp Cloud API credentials are configured. The portal will not report a fake success."}</p> : null}
        </section>
      ) : null}
    </>
  );
}

function WhatsAppForm({ settings, templates, waStatus, onSaved }: { settings: Record<string, unknown>; templates: Template[]; waStatus: string; onSaved: () => Promise<void> }) {
  const [apiVersion, setApiVersion] = useState(String(settings.apiVersion || "v23.0"));
  const [testPhone, setTestPhone] = useState(String(settings.testPhone || ""));
  const [template, setTemplate] = useState(templates[0]?.name || "Absence");
  const linked = String(settings.transport || "linked") === "linked";
  return (
    <div className="wa-advanced">
      <label>Authorized test phone<input value={testPhone} onChange={(event) => setTestPhone(event.target.value)} /></label>
      <label>Message template<select value={template} onChange={(event) => setTemplate(event.target.value)}>{templates.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
      <button type="button" disabled={linked ? waStatus !== "Connected" : !settings.whatsappConfigured} onClick={() => { if (confirm("Send a live test to your configured test number?")) api("settings", { testPhone }).then(() => api("test", { template })).then(onSaved); }}>Send test message</button>
      <details>
        <summary>Official Business API (optional)</summary>
        <p className="muted">Phone number ID and access token are read from App Secrets: WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN. On a local Windows install they can also be placed in local-secrets.env. Saving this option uses the official API for sending. Linked-device pairing stays available above.</p>
        <label>Graph API version<input value={apiVersion} onChange={(event) => setApiVersion(event.target.value)} /></label>
        <p className="muted">{settings.whatsappConfigured ? "Cloud API credentials are present." : "Cloud API credentials are not configured."}</p>
        <button type="button" className="secondary" onClick={() => api("settings", { apiVersion, testPhone, transport: "api" }).then(onSaved)}>Save and use official API</button>
      </details>
    </div>
  );
}

function LanNetworkForm({ onSaved }: { onSaved: (message: string) => void }) {
  const [policy, setPolicy] = useState<{ requireAccessCode: boolean; allowedIps: string[]; https: boolean; certificatePath: string; canEdit: boolean } | null>(null);
  const [requireAccessCode, setRequireAccessCode] = useState(false);
  const [https, setHttps] = useState(true);
  const [allowedIps, setAllowedIps] = useState("");
  useEffect(() => {
    fetch("/api/lan-settings").then(async (response) => {
      if (!response.ok) return;
      const body = await response.json();
      setPolicy(body);
      setRequireAccessCode(body.requireAccessCode === true);
      setHttps(body.https !== false);
      setAllowedIps((body.allowedIps || []).join("\n"));
    }).catch(() => undefined);
  }, []);
  if (!policy) return null;
  return (
    <section className="panel">
      <h3>School network access</h3>
      <p className="muted">Authorized school computers open the school network address directly. Access stays limited to the school network. School IT manages the firewall and which computers are approved.</p>
      <label><input type="checkbox" checked={requireAccessCode} disabled={!policy.canEdit} onChange={(event) => setRequireAccessCode(event.target.checked)} /> Require the LAN access code</label>
      <label><input type="checkbox" checked={https} disabled={!policy.canEdit} onChange={(event) => setHttps(event.target.checked)} /> Use HTTPS on the school network</label>
      <label>Approved computers or IP addresses<textarea value={allowedIps} disabled={!policy.canEdit} onChange={(event) => setAllowedIps(event.target.value)} placeholder="One address per line. Leave empty to allow the private school network." /></label>
      <p className="muted">Certificate for school IT: {policy.certificatePath}</p>
      {policy.canEdit ? <button type="button" onClick={() => api("lan-settings", { requireAccessCode, https, allowedIps }).then(() => onSaved("School network settings saved. Restart school network access if you changed HTTPS."))}>Save school network settings</button> : <p className="muted">Change these settings on the SchoolNotify computer.</p>}
    </section>
  );
}

function RemoteAccessForm({ onSaved }: { onSaved: (message: string) => void }) {
  const [remote, setRemote] = useState<{ enabled: boolean; url: string; autoStart: boolean; autoReconnect: boolean; allowedIps: string[]; warningAccepted: boolean; tokenConfigured: boolean; connectionStatus: string; connectionDetail: string; canEdit: boolean } | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [autoStart, setAutoStart] = useState(true);
  const [autoReconnect, setAutoReconnect] = useState(true);
  const [allowedIps, setAllowedIps] = useState("");
  const [wizard, setWizard] = useState(false);
  useEffect(() => {
    let active = true;
    const loadRemote = () => fetch("/api/remote-access").then(async (response) => {
      if (!response.ok || !active) return;
      const body = await response.json();
      setRemote(body);
      setEnabled(body.enabled === true);
      setUrl(body.url || "");
      setAutoStart(body.autoStart !== false);
      setAutoReconnect(body.autoReconnect !== false);
      setAllowedIps((body.allowedIps || []).join("\n"));
    }).catch(() => undefined);
    loadRemote();
    const timer = setInterval(loadRemote, 4000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  if (!remote) return null;
  const save = (nextEnabled: boolean, accepted: boolean) => api("remote-access", {
    enabled: nextEnabled,
    url,
    token,
    autoStart,
    autoReconnect,
    allowedIps,
    warningAccepted: accepted,
  }).then(() => {
    setToken("");
    onSaved(nextEnabled ? "Remote access saved. Employees can open the HTTPS link directly." : "Remote access is off.");
  });
  return (
    <section className="panel">
      <h3>Remote Access</h3>
      <p className="muted">Employees open the permanent HTTPS link in a browser. They do not install software, a VPN, or enter a username, password, email code, or access code.</p>
      <p>Connection Status: {remote.connectionStatus}{remote.connectionDetail ? ` · ${remote.connectionDetail}` : ""}</p>
      <label>Remote Access URL<input value={url} disabled={!remote.canEdit} onChange={(event) => setUrl(event.target.value)} placeholder="https://schoolnotify.example.com" /></label>
      <div className="row">
        <button type="button" className="secondary" disabled={!url} onClick={() => navigator.clipboard.writeText(url).then(() => onSaved("Remote access link copied."))}>Copy Link</button>
      </div>
      <label><input type="checkbox" checked={enabled} disabled={!remote.canEdit} onChange={(event) => setEnabled(event.target.checked)} /> Enable Remote Access</label>
      <label><input type="checkbox" checked={autoStart} disabled={!remote.canEdit} onChange={(event) => setAutoStart(event.target.checked)} /> Automatic Startup</label>
      <label><input type="checkbox" checked={autoReconnect} disabled={!remote.canEdit} onChange={(event) => setAutoReconnect(event.target.checked)} /> Automatic Reconnection</label>
      <label>Optional IP restriction<textarea value={allowedIps} disabled={!remote.canEdit} onChange={(event) => setAllowedIps(event.target.value)} placeholder="Leave empty to allow any employee who has the link. One address per line to restrict access." /></label>
      {remote.canEdit ? (
        <>
          <button type="button" className="secondary" onClick={() => setWizard(true)}>Cloudflare setup wizard</button>
          <button type="button" onClick={() => {
            if (enabled && !remote.warningAccepted) {
              const accepted = confirm("Warning: unrestricted public access means anyone who has the Remote Access URL can open student and parent records, attendance, and WhatsApp sending. There is no login page, password, or access code. Continue only if the school accepts this risk.");
              if (!accepted) return;
              save(true, true);
              return;
            }
            if (enabled && allowedIps.trim() === "") {
              const accepted = confirm("Warning: no IP restriction is set. Anyone who has the Remote Access URL can open SchoolNotify from anywhere. Continue?");
              if (!accepted) return;
            }
            save(enabled, true);
          }}>Save remote access settings</button>
        </>
      ) : <p className="muted">Change remote access on the SchoolNotify computer.</p>}
      {wizard && remote.canEdit ? (
        <div>
          <p><strong>Warning:</strong> After this setup, the dashboard opens from the HTTPS link with no login. Anyone who has the link can see student and parent information unless you add an IP restriction.</p>
          <p>1. Create a free Cloudflare account and add the school domain, or another domain the school controls.</p>
          <p>2. In Cloudflare Zero Trust, create a tunnel. Set the public hostname service to http://127.0.0.1:43125.</p>
          <p>3. Copy the tunnel token and the permanent HTTPS hostname. Do not type commands.</p>
          <label>Cloudflare tunnel token<input value={token} onChange={(event) => setToken(event.target.value)} placeholder={remote.tokenConfigured ? "Token saved. Paste a new token only to replace it." : "Paste the tunnel token"} /></label>
          <label>Permanent HTTPS URL<input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://schoolnotify.example.com" /></label>
          <button type="button" onClick={() => {
            const accepted = confirm("Warning: enabling remote access publishes SchoolNotify on the internet with no username, password, email verification, or access code. Student and parent records will be visible to anyone who has the link. Enable remote access?");
            if (!accepted) return;
            setEnabled(true);
            api("remote-access", { enabled: true, url, token, autoStart, autoReconnect, allowedIps, warningAccepted: true }).then(() => {
              setToken("");
              setWizard(false);
              onSaved("Remote access enabled. Share the HTTPS link only with authorized school employees.");
            });
          }}>Finish setup and enable remote access</button>
          <button type="button" className="secondary" onClick={() => setWizard(false)}>Close wizard</button>
        </div>
      ) : null}
    </section>
  );
}

function SettingsForm({ settings, onSaved }: { settings: Record<string, unknown>; onSaved: () => Promise<void> }) {
  const [school, setSchool] = useState(String(settings.school || "Finland Oman School"));
  const [autoBackup, setAutoBackup] = useState(settings.autoBackup !== false);
  return (
    <div>
      <label>School name<input value={school} onChange={(event) => setSchool(event.target.value)} /></label>
      <label><input type="checkbox" checked={autoBackup} onChange={(event) => setAutoBackup(event.target.checked)} /> Keep student records in the persistent app database</label>
      <button type="button" onClick={() => api("settings", { school, autoBackup }).then(onSaved)}>Save settings</button>
    </div>
  );
}
