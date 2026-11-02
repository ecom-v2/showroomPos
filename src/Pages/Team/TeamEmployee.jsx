import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BarChart, FillBar, Stat, currentMonth, getJson, money, monthLabel } from "./shared";

export default function TeamEmployee() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const month = params.get("month") || currentMonth();
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getJson(`/api/showrooms/mine/employees/${id}?month=${month}`);
      setD(res);
      document.title = `Estarch | ${res.employee.name}`;
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [id, month]);
  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <div className="space-y-3">
        <Link to="/team" className="btn btn-sm btn-ghost">← My team</Link>
        <div role="alert" className="alert alert-error text-sm py-2">{error}</div>
      </div>
    );
  }
  if (!d) return <p className="text-slate-500">Loading…</p>;

  const e = d.employee;
  const onTrack = d.target > 0 && d.projectedSales >= d.target;

  return (
    <div className={`space-y-5 ${loading ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to={`/team?month=${month}`} className="text-sm text-slate-500 hover:text-slate-900">← My team</Link>
          <h1 className="text-xl font-semibold m-0 mt-1">{e.name}{!e.isActive && <span className="ml-2 text-sm text-slate-500">(inactive)</span>}</h1>
          <p className="text-sm text-slate-500 m-0">{e.designation || "Employee"} · {e.phone}{e.email ? ` · ${e.email}` : ""} · {monthLabel(month)}</p>
        </div>
        <input type="month" aria-label="Month" value={month} onChange={(ev) => ev.target.value && setParams({ month: ev.target.value })} className="input input-bordered input-sm" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <Stat label="Target" value={d.target > 0 ? money(d.target) : "—"} />
        <Stat label="Sales" value={money(d.sales)} hint={`${d.bills} bills · ${d.items} items`} />
        <Stat label="Avg bill" value={d.bills ? money(d.avgBill) : "—"} />
        <div className="card bg-base-100 border border-base-300 p-4 col-span-2 xl:col-span-3">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 m-0">Target filled</h2>
          <p className="text-2xl font-semibold tabular-nums mt-1 mb-2">{d.achievementPct == null ? "—" : `${d.achievementPct}%`}</p>
          <FillBar pct={d.achievementPct} />
          <p className="text-xs text-slate-500 mt-2 mb-0">
            {d.remaining == null ? "No target set for this month" : d.remaining === 0 ? "Target reached 🎯" : `${money(d.remaining)} to go`}
            {d.dailyNeeded != null && ` · needs ${money(d.dailyNeeded)}/day for the next ${d.daysLeft} days`}
          </p>
          {d.daysLeft > 0 && d.target > 0 && (
            <p className={`text-xs mt-1 mb-0 ${onTrack ? "text-green-700" : "text-amber-700"}`}>
              At the current pace: {money(d.projectedSales)} by month end ({onTrack ? "on track" : "behind target"})
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card bg-base-100 border border-base-300 p-5">
          <h3 className="text-base font-semibold m-0">Daily sales</h3>
          <p className="text-xs text-slate-500 mb-3">{monthLabel(month)}</p>
          <BarChart data={d.daily} labelKey="date" />
        </section>
        <section className="card bg-base-100 border border-base-300 p-5">
          <h3 className="text-base font-semibold m-0">Last 6 months</h3>
          <p className="text-xs text-slate-500 mb-3">Sales vs target</p>
          <table className="table table-sm w-full">
            <thead><tr className="text-xs uppercase text-slate-500"><th>Month</th><th className="text-end">Sales</th><th className="text-end">Target</th><th className="w-40">Filled</th></tr></thead>
            <tbody>
              {d.history.map((h) => (
                <tr key={h.month} className={h.month === month ? "bg-slate-50 font-medium" : ""}>
                  <td>{monthLabel(h.month)}</td>
                  <td className="text-end tabular-nums">{money(h.sales)}</td>
                  <td className="text-end tabular-nums">{h.target > 0 ? money(h.target) : "—"}</td>
                  <td><FillBar pct={h.target > 0 ? Math.round((h.sales / h.target) * 10000) / 100 : null} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="px-5 py-4 border-b border-base-300"><h3 className="text-base font-semibold m-0">Bills · {monthLabel(month)}</h3></div>
        <div className="overflow-auto max-h-[420px]">
          <table className="table table-sm w-full">
            <thead className="sticky top-0 bg-slate-50 z-10"><tr className="text-xs uppercase text-slate-500"><th>Date</th><th>Invoice</th><th>Customer</th><th className="text-end">Items</th><th className="text-end">Amount</th><th /></tr></thead>
            <tbody>
              {d.orders.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 py-10">No bills this month</td></tr>}
              {d.orders.map((o) => (
                <tr key={o.id} className="hover">
                  <td className="whitespace-nowrap text-xs">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="text-xs whitespace-nowrap">{o.invoice}</td>
                  <td><div className="font-medium text-slate-900">{o.name}</div><div className="text-xs text-slate-500">{o.phone}</div></td>
                  <td className="text-end tabular-nums">{o.items}</td>
                  <td className="text-end tabular-nums font-semibold">{money(o.grandTotal)}</td>
                  <td className="text-end"><Link to={`/invoice/${o.id}`} className="btn btn-xs btn-primary">Invoice</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
