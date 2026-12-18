import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, FillBar, Stat, currentMonth, getJson, money, monthLabel } from "./shared";

export default function Team() {
  useEffect(() => { document.title = "Estarch | My team"; }, []);
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setData(await getJson(`/api/showrooms/mine/team?month=${month}`)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [month]);
  useEffect(() => { load(); }, [load]);

  const s = data?.summary;
  const rows = data?.employees || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold m-0">My team</h1>
          <p className="text-sm text-slate-500 m-0">
            {data?.showroom ? `${data.showroom.name} · ` : ""}Employees working under you · {monthLabel(month)}
          </p>
        </div>
        <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="input input-bordered input-sm" />
      </div>

      {error && (
        <div role="alert" className="alert alert-error text-sm py-2">{error}<button type="button" className="btn btn-xs" onClick={load}>Retry</button></div>
      )}

      <div className={`grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3 ${loading ? "opacity-60" : ""}`}>
        <Stat label="Employees" value={s ? `${s.activeEmployees}` : "—"} hint={s && s.employees !== s.activeEmployees ? `${s.employees} total` : undefined} />
        <Stat label="Team target" value={s ? money(s.target) : "—"} />
        <Stat label="Team sales" value={s ? money(s.sales) : "—"} hint={s ? `${s.bills} bills` : undefined} />
        <div className="card bg-base-100 border border-base-300 p-4 col-span-2 lg:col-span-1 xl:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 m-0">Team target filled</h2>
          <p className="text-2xl font-semibold tabular-nums mt-1 mb-2">{s?.achievementPct == null ? "—" : `${s.achievementPct}%`}</p>
          <FillBar pct={s?.achievementPct ?? null} />
          {s?.remaining != null && <p className="text-xs text-slate-500 mt-2 mb-0">{money(s.remaining)} still to go</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="card bg-base-100 border border-base-300 p-5 lg:col-span-2">
          <h3 className="text-base font-semibold m-0">Team daily sales</h3>
          <p className="text-xs text-slate-500 mb-3">Bills credited to your employees</p>
          <BarChart data={data?.daily || []} labelKey="date" />
        </section>
        <section className="card bg-base-100 border border-base-300 p-5">
          <h3 className="text-base font-semibold m-0 mb-3">Highlights</h3>
          <dl className="space-y-3 text-sm m-0">
            <div><dt className="text-xs uppercase text-slate-500">Top performer</dt><dd className="m-0 font-medium">{s?.top ? `${s.top.name} · ${money(s.top.sales)}` : "—"}</dd></div>
            <div><dt className="text-xs uppercase text-slate-500">Reached target</dt><dd className="m-0 font-medium">{s ? `${s.reachedTarget} of ${s.employees}` : "—"}</dd></div>
            <div><dt className="text-xs uppercase text-slate-500">Average bill</dt><dd className="m-0 font-medium">{s && s.bills ? money(s.sales / s.bills) : "—"}</dd></div>
          </dl>
        </section>
      </div>

      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="px-5 py-4 border-b border-base-300"><h3 className="text-base font-semibold m-0">Employees</h3></div>
        <div className="overflow-x-auto">
          <table className={`table w-full ${loading ? "opacity-60" : ""}`}>
            <thead>
              <tr className="text-xs uppercase text-slate-500 bg-slate-50">
                <th className="w-10">#</th><th>Employee</th><th className="text-end">Target</th><th className="text-end">Sales</th>
                <th className="text-end">Bills</th><th className="text-end">Avg bill</th><th className="w-52">Target filled</th><th className="text-end">Remaining</th><th><span className="sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {!loading && rows.length === 0 && (
                <tr><td colSpan={9} className="text-center text-slate-400 py-12">No employees are assigned to you yet. Ask an admin to assign employees to you.</td></tr>
              )}
              {rows.map((e) => (
                <tr key={e.id} className={`hover ${e.isActive ? "" : "opacity-50"}`}>
                  <td className="text-slate-400">{e.rank}</td>
                  <td>
                    <div className="font-medium text-slate-900">{e.name}{!e.isActive && <span className="ml-2 text-xs text-slate-500">(inactive)</span>}</div>
                    <div className="text-xs text-slate-500">{e.designation || "—"} · {e.phone}</div>
                  </td>
                  <td className="text-end tabular-nums">{e.target > 0 ? money(e.target) : "—"}</td>
                  <td className="text-end tabular-nums font-semibold">{money(e.sales)}</td>
                  <td className="text-end tabular-nums">{e.bills}</td>
                  <td className="text-end tabular-nums">{e.bills ? money(e.avgBill) : "—"}</td>
                  <td><FillBar pct={e.achievementPct} /></td>
                  <td className="text-end tabular-nums">{e.remaining == null ? "—" : money(e.remaining)}</td>
                  <td className="text-end"><Link to={`/team/${e.id}?month=${month}`} className="btn btn-xs btn-primary">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
