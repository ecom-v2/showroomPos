import { useCallback, useEffect, useState } from "react";
import { Stat, currentMonth, getJson, monthLabel } from "../Team/shared";

const todayIso = () => {
  const d = new Date();
  return `${currentMonth()}-${String(d.getDate()).padStart(2, "0")}`;
};
const hm = (m) => (m ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : "—");

const CELL = {
  P: "bg-green-100 text-green-800", L: "bg-amber-100 text-amber-800", A: "bg-red-100 text-red-800", V: "bg-blue-100 text-blue-800",
  W: "bg-slate-100 text-slate-500", H: "bg-purple-100 text-purple-800", "?": "bg-yellow-50 text-yellow-700", "-": "text-slate-300", "": "",
};
const LEGEND = [["P", "Present"], ["L", "Late"], ["A", "Absent"], ["V", "Leave"], ["W", "Weekly off"], ["H", "Holiday"], ["?", "Not marked"]];
const LEAVE_BADGE = { pending: "bg-amber-100 text-amber-800", approved: "bg-green-100 text-green-800", rejected: "bg-red-100 text-red-800" };

function Chip({ tone, children }) {
  const tones = { green: "bg-green-100 text-green-800", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-800", blue: "bg-blue-100 text-blue-800", slate: "bg-slate-100 text-slate-600" };
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function Today() {
  const [date, setDate] = useState(todayIso());
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try { setD(await getJson(`/api/showrooms/mine/attendance/daily?date=${date}`)); } catch (e) { setError(e.message); }
  }, [date]);
  useEffect(() => { load(); }, [load]);

  const s = d?.summary;
  const statusOf = (e) => {
    const r = e.record;
    if (r?.status === "present") return r.lateMinutes > 0 ? <Chip tone="amber">Late {r.lateMinutes} min</Chip> : <Chip tone="green">On time</Chip>;
    if (r?.status === "absent") return <Chip tone="red">Absent</Chip>;
    if (r?.status === "leave" || e.approvedLeave) return <Chip tone="blue">On leave{e.approvedLeave ? ` (${e.approvedLeave.type})` : ""}</Chip>;
    if (r?.status === "holiday" || d.holiday) return <Chip tone="slate">Holiday</Chip>;
    if (r?.status === "weekly_off" || e.isWeeklyOff) return <Chip tone="slate">Weekly off</Chip>;
    return <Chip tone="slate">Not marked</Chip>;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="date" aria-label="Date" value={date} max={todayIso()} onChange={(e) => e.target.value && setDate(e.target.value)} className="input input-bordered input-sm" />
        {d && <span className="text-sm text-slate-500">{d.weekday}{d.holiday ? ` · Holiday: ${d.holiday.name}` : ""}</span>}
      </div>
      {error && <div role="alert" className="alert alert-error text-sm py-2">{error}<button type="button" className="btn btn-xs" onClick={load}>Retry</button></div>}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat label="Employees" value={s?.total ?? "—"} />
        <Stat label="Present" value={s?.present ?? "—"} />
        <Stat label="Late" value={s?.late ?? "—"} />
        <Stat label="On leave" value={s?.onLeave ?? "—"} />
        <Stat label="Absent / not marked" value={s ? `${s.absent} / ${s.notMarked}` : "—"} />
      </div>
      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead><tr className="text-xs uppercase text-slate-500 bg-slate-50"><th>Employee</th><th>Shift</th><th>Status</th><th>Check in</th><th>Check out</th><th>Worked</th></tr></thead>
            <tbody>
              {d && d.employees.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 py-10">No employees in this showroom</td></tr>}
              {d?.employees.map((e) => (
                <tr key={e.id} className="hover">
                  <td><div className="font-medium text-slate-900">{e.name}</div><div className="text-xs text-slate-500">{e.designation || "—"}</div></td>
                  <td className="tabular-nums text-sm">{e.shiftStart}–{e.shiftEnd}</td>
                  <td>{statusOf(e)}</td>
                  <td className="tabular-nums">{e.record?.checkIn || "—"}</td>
                  <td className="tabular-nums">{e.record?.checkOut || "—"}{e.record?.earlyLeaveMinutes > 0 && <span className="ml-1 text-xs text-amber-700">(−{e.record.earlyLeaveMinutes}m)</span>}</td>
                  <td className="tabular-nums">{hm(e.record?.workedMinutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Monthly() {
  const [month, setMonth] = useState(currentMonth());
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    getJson(`/api/showrooms/mine/attendance?month=${month}`).then(setD).catch((e) => setError(e.message));
  }, [month]);
  const dates = d?.dates || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="input input-bordered input-sm" />
        <div className="flex flex-wrap gap-1.5 text-xs ms-auto">{LEGEND.map(([k, l]) => <span key={k} className={`px-2 py-1 rounded ${CELL[k]}`}>{k} {l}</span>)}</div>
      </div>
      {error && <div role="alert" className="alert alert-error text-sm py-2">{error}</div>}
      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table table-sm w-full text-center">
            <thead>
              <tr className="text-xs uppercase text-slate-500 bg-slate-50">
                <th className="text-start min-w-40">{monthLabel(month)}</th><th>Present</th><th>Late days</th><th>Late time</th><th>Absent</th><th>Leave</th><th>Not marked</th>
                {dates.map((x) => <th key={x} className="px-0 min-w-6" title={x}>{Number(x.slice(8))}</th>)}
              </tr>
            </thead>
            <tbody>
              {d && d.employees.length === 0 && <tr><td colSpan={7 + dates.length} className="text-slate-400 py-8">No employees in this showroom</td></tr>}
              {d?.employees.map((e) => (
                <tr key={e.id}>
                  <td className="text-start"><div className="font-medium text-slate-900">{e.name}</div><div className="text-xs text-slate-500">{e.shiftStart}–{e.shiftEnd} · off {e.weeklyOff}</div></td>
                  <td className="font-semibold">{e.present}</td>
                  <td className={e.late ? "text-amber-700 font-semibold" : ""}>{e.late}</td>
                  <td className={e.lateMinutes ? "text-amber-700" : ""}>{hm(e.lateMinutes)}</td>
                  <td className={e.absent ? "text-red-700 font-semibold" : ""}>{e.absent}</td>
                  <td className={e.leave ? "text-blue-700 font-semibold" : ""}>{e.leave}</td>
                  <td className={e.unmarked ? "text-yellow-700 font-semibold" : ""}>{e.unmarked}</td>
                  {dates.map((x) => <td key={x} className={`px-0 text-xs ${CELL[e.days[x]] || ""}`}>{e.days[x]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Leaves() {
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    getJson(`/api/showrooms/mine/leaves${status ? `?status=${status}` : ""}`).then(setRows).catch((e) => setError(e.message));
  }, [status]);
  const away = (rows || []).filter((l) => l.onLeaveToday);
  const upcoming = (rows || []).filter((l) => l.upcoming && l.status === "approved");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="select select-bordered select-sm">
          <option value="">All requests</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </select>
        <span className="text-xs text-slate-500">Leave is approved by the admin — you can see it here.</span>
      </div>
      {error && <div role="alert" className="alert alert-error text-sm py-2">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="On leave today" value={away.length} hint={away.map((l) => l.employeeName).join(", ") || "Nobody"} />
        <Stat label="Upcoming approved leave" value={upcoming.length} hint={upcoming.map((l) => `${l.employeeName} (${l.fromDate})`).join(", ") || "None"} />
      </div>
      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead><tr className="text-xs uppercase text-slate-500 bg-slate-50"><th>Employee</th><th>Type</th><th>Dates</th><th className="text-center">Days</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>
              {rows && rows.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 py-10">No leave records</td></tr>}
              {rows?.map((l) => (
                <tr key={l.id} className="hover">
                  <td><div className="font-medium text-slate-900">{l.employeeName}</div><div className="text-xs text-slate-500">{l.designation || "—"}</div></td>
                  <td className="capitalize">{l.type}</td>
                  <td className="tabular-nums whitespace-nowrap">{l.fromDate}{l.toDate !== l.fromDate ? ` → ${l.toDate}` : ""}{l.onLeaveToday && <span className="ml-2"><Chip tone="blue">today</Chip></span>}</td>
                  <td className="text-center tabular-nums">{l.days}</td>
                  <td className="text-sm">{l.reason || "—"}{l.decisionNote && <div className="text-xs text-slate-500">Note: {l.decisionNote}</div>}</td>
                  <td><span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium capitalize ${LEAVE_BADGE[l.status]}`}>{l.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function Attendance() {
  useEffect(() => { document.title = "Estarch | Attendance"; }, []);
  const [tab, setTab] = useState("today");
  const tabs = [["today", "Daily"], ["monthly", "Monthly"], ["leaves", "Leave"]];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold m-0">Attendance</h1>
          <p className="text-sm text-slate-500 m-0">Everyone in your showroom — who came, who was late, who is on leave</p>
        </div>
        <div className="join" role="tablist" aria-label="Attendance views">
          {tabs.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`join-item btn btn-sm ${tab === k ? "btn-primary" : "bg-base-100 border-base-300"}`}>{l}</button>
          ))}
        </div>
      </div>
      {tab === "today" && <Today />}
      {tab === "monthly" && <Monthly />}
      {tab === "leaves" && <Leaves />}
    </div>
  );
}
