import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import baseUrl from "../../Components/services/baseUrl";
import useMyShowroom from "../../Hook/useMyShowroom";

const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ৳`;
const ymd = (d) => {
    const z = (v) => String(v).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return ymd(d);
};

const PRESETS = [
    { id: "today", label: "Today", range: () => [ymd(new Date()), ymd(new Date())] },
    { id: "7d", label: "7 days", range: () => [daysAgo(6), ymd(new Date())] },
    { id: "30d", label: "30 days", range: () => [daysAgo(29), ymd(new Date())] },
    { id: "custom", label: "Custom", range: null },
];

function StatCard({ label, value, hint }) {
    return (
        <div className="card bg-base-100 border border-base-300 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</h2>
            <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">{value}</p>
            {hint && <p className="text-xs text-slate-500 mt-1 mb-0">{hint}</p>}
        </div>
    );
}

function Leaderboard({ title, subtitle, rows, empty }) {
    const max = Math.max(1, ...rows.map((r) => r.totalValue));
    return (
        <section className="card bg-base-100 border border-base-300 p-5">
            <div className="mb-3">
                <h3 className="text-base font-semibold m-0">{title}</h3>
                <p className="text-xs text-slate-500 m-0">{subtitle}</p>
            </div>
            {rows.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center m-0">{empty}</p>
            ) : (
                <table className="table table-sm w-full">
                    <thead>
                        <tr className="text-xs uppercase text-slate-500">
                            <th className="w-8">#</th>
                            <th>Name</th>
                            <th className="text-end">Total value</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, i) => (
                            <tr key={`${r.name}-${i}`}>
                                <td className="text-slate-400">{i + 1}</td>
                                <td>
                                    <div className="font-medium text-slate-900">{r.name}</div>
                                    <div className="text-xs text-slate-500">{r.meta}</div>
                                    <div className="h-1 mt-1 rounded bg-slate-100">
                                        <div className="h-1 rounded bg-slate-800" style={{ width: `${(r.totalValue / max) * 100}%` }} />
                                    </div>
                                </td>
                                <td className="text-end font-semibold tabular-nums whitespace-nowrap">{money(r.totalValue)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    );
}

function TrendChart({ data }) {
    if (!data.length) {
        return <p className="text-sm text-slate-400 py-10 text-center m-0">No sales in this period</p>;
    }
    const W = 640, H = 180, P = 24;
    const max = Math.max(1, ...data.map((d) => d.sales));
    const bw = Math.min(48, (W - P * 2) / data.length - 8);
    const step = (W - P * 2) / data.length;
    return (
        <svg viewBox={`0 0 ${W} ${H + 24}`} preserveAspectRatio="xMidYMid meet" className="w-full max-h-60" role="img" aria-label="Daily sales chart">
            {[0, 0.5, 1].map((t) => (
                <g key={t}>
                    <line x1={P} x2={W - P} y1={H - t * (H - P)} y2={H - t * (H - P)} stroke="#e2e8f0" />
                    <text x={P} y={H - t * (H - P) - 4} fontSize="10" fill="#64748b">{Math.round(max * t).toLocaleString()}</text>
                </g>
            ))}
            {data.map((d, i) => {
                const h = (d.sales / max) * (H - P);
                const x = P + i * step + (step - bw) / 2;
                return (
                    <g key={d.date}>
                        <title>{`${d.date}: ${money(d.sales)} (${d.orders} orders)`}</title>
                        <rect x={x} y={H - h} width={bw} height={h} rx="3" fill="#1e293b" />
                        {(data.length <= 10 || i % Math.ceil(data.length / 8) === 0) && (
                            <text x={x + bw / 2} y={H + 14} fontSize="10" textAnchor="middle" fill="#64748b">{d.date.slice(5)}</text>
                        )}
                    </g>
                );
            })}
        </svg>
    );
}

function TeamPerformance({ mine }) {
    if (!mine) return null;
    if (!mine.showroom) {
        return (
            <section className="card bg-base-100 border border-base-300 p-5">
                <h3 className="text-base font-semibold m-0">Team performance</h3>
                <p className="text-sm text-slate-500 mt-2 mb-0">This manager is not assigned to a showroom yet. Ask an admin to assign you in Admin → Showrooms.</p>
            </section>
        );
    }
    const perf = mine.performance;
    const employees = [...(perf?.employees || [])].filter((e) => e.isActive).sort((a, b) => b.sales - a.sales);
    return (
        <section className="card bg-base-100 border border-base-300 p-5">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
                <div>
                    <h3 className="text-base font-semibold m-0">Team performance · {mine.showroom.name}</h3>
                    <p className="text-xs text-slate-500 m-0">Month {perf?.month} · bills are credited to the employee who referred them</p>
                </div>
                <div className="text-sm text-right">
                    <span className="text-slate-500">Showroom: </span>
                    <span className="font-semibold tabular-nums">{money(perf?.totals.sales)}</span>
                    {perf?.totals.target > 0 && <span className="text-slate-500"> of {money(perf.totals.target)} ({perf.totals.achievementPct}%)</span>}
                </div>
            </div>
            {employees.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center m-0">No employees in this showroom yet</p>
            ) : (
                <table className="table table-sm w-full">
                    <thead>
                        <tr className="text-xs uppercase text-slate-500">
                            <th className="w-8">#</th><th>Employee</th><th className="text-end">Bills</th><th className="text-end">Sales</th><th className="text-end">Target</th><th className="w-48">Achievement</th>
                        </tr>
                    </thead>
                    <tbody>
                        {employees.map((e, i) => (
                            <tr key={e.id}>
                                <td className="text-slate-400">{i + 1}</td>
                                <td><div className="font-medium text-slate-900">{e.name}</div><div className="text-xs text-slate-500">{e.designation}</div></td>
                                <td className="text-end tabular-nums">{e.bills}</td>
                                <td className="text-end tabular-nums font-semibold">{money(e.sales)}</td>
                                <td className="text-end tabular-nums">{e.target > 0 ? money(e.target) : "—"}</td>
                                <td>
                                    {e.achievementPct == null ? <span className="text-xs text-slate-400">no target</span> : (
                                        <div className="flex items-center gap-2">
                                            <div className="h-2 flex-1 rounded bg-slate-200"><div className="h-2 rounded bg-green-700" style={{ width: `${Math.min(e.achievementPct, 100)}%` }} /></div>
                                            <span className="text-xs tabular-nums w-12 text-end">{e.achievementPct}%</span>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    );
}

function Dashboard() {
    const mine = useMyShowroom();
    const [preset, setPreset] = useState("30d");
    const [[startDate, endDate], setRange] = useState(PRESETS[2].range());
    const [stats, setStats] = useState(null);
    const [statsError, setStatsError] = useState("");
    const [loading, setLoading] = useState(true);

    const [orders, setOrders] = useState([]);
    const [mobileNumber, setMobileNumber] = useState("");
    const [invoiceNo, setInvoiceNo] = useState("");
    const [date, setDate] = useState("");

    const userId = useMemo(() => {
        try { return JSON.parse(localStorage.getItem("userId")); } catch { return null; }
    }, []);

    const loadStats = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        setStatsError("");
        try {
            const res = await fetch(`${baseUrl}/api/orders/manager/${userId}/stats?startDate=${startDate}&endDate=${endDate}`);
            if (!res.ok) throw new Error(`Request failed (${res.status})`);
            setStats(await res.json());
        } catch (e) {
            setStatsError(e.message || "Could not load stats");
        } finally {
            setLoading(false);
        }
    }, [userId, startDate, endDate]);

    useEffect(() => { loadStats(); }, [loadStats]);

    useEffect(() => {
        const t = setTimeout(async () => {
            try {
                const res = await fetch(`${baseUrl}/api/orders/oders/showrooms?phone=${mobileNumber}&invoice=${invoiceNo}&date=${date}`);
                const result = await res.json();
                setOrders(Array.isArray(result) ? [...result].reverse() : []);
            } catch (e) {
                console.error("Error fetching orders:", e);
            }
        }, 250);
        return () => clearTimeout(t);
    }, [mobileNumber, invoiceNo, date]);

    const choosePreset = (p) => {
        setPreset(p.id);
        if (p.range) setRange(p.range());
    };
    const onCustom = (which, v) => {
        setPreset("custom");
        setRange(([s, e]) => (which === "s" ? [v, e] : [s, v]));
    };
    const invalidRange = startDate && endDate && startDate > endDate;

    const s = stats || {};
    const net = Number(s.totalSellAmount || 0) - Number(s.totalExpense || 0);
    const topCustomers = (s.topCustomers || []).map((c) => ({
        name: c.name,
        meta: `${c.phone || "No phone"} · ${c.orders} order${c.orders === 1 ? "" : "s"}`,
        totalValue: c.totalValue,
    }));
    const topProducts = (s.topProducts || []).map((p) => ({
        name: p.name,
        meta: `${p.quantity} sold`,
        totalValue: p.totalValue,
    }));

    return (
        <div className="space-y-5">
            {/* Header + range */}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold m-0">Sales overview</h1>
                    <p className="text-sm text-slate-500 m-0">{startDate} → {endDate}</p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 flex-1">
                    <div className="join" role="group" aria-label="Date range">
                        {PRESETS.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => choosePreset(p)}
                                aria-pressed={preset === p.id}
                                className={`join-item btn btn-sm ${preset === p.id ? "btn-primary" : "bg-base-100 border-base-300"}`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    {preset === "custom" && (
                        <>
                            <input type="date" aria-label="Start date" value={startDate} max={endDate} onChange={(e) => onCustom("s", e.target.value)} className="input input-bordered input-sm" />
                            <input type="date" aria-label="End date" value={endDate} min={startDate} onChange={(e) => onCustom("e", e.target.value)} className="input input-bordered input-sm" />
                        </>
                    )}
                    <Link to="/pos" className="btn btn-sm btn-primary">New sale</Link>
                </div>
            </div>
            {invalidRange && <div role="alert" className="alert alert-warning text-sm py-2">Start date must be before the end date.</div>}
            {statsError && (
                <div role="alert" className="alert alert-error text-sm py-2">
                    {statsError}
                    <button type="button" onClick={loadStats} className="btn btn-xs">Retry</button>
                </div>
            )}

            {/* KPIs */}
            <div className={`grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 ${loading ? "opacity-60" : ""}`}>
                <StatCard label="Orders" value={Number(s.totalSellCount || 0).toLocaleString()} />
                <StatCard label="Total sales" value={money(s.totalSellAmount)} />
                <StatCard label="Avg. order" value={money(s.averageOrderValue)} />
                <StatCard label="Expenses" value={money(s.totalExpense)} />
                <StatCard label="Net profit" value={money(net)} hint="Sales − expenses" />
                <StatCard label="Exchange" value={money(s.totalExchangeAmount)} />
            </div>

            {/* Trend */}
            <section className="card bg-base-100 border border-base-300 p-5">
                <h3 className="text-base font-semibold m-0">Daily sales</h3>
                <p className="text-xs text-slate-500 mb-3">Grand total per day</p>
                <TrendChart data={s.salesTrend || []} />
            </section>

            <TeamPerformance mine={mine} />

            {/* Leaderboards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Leaderboard title="Top customers" subtitle="By total purchase value" rows={topCustomers} empty="No customers in this period" />
                <Leaderboard title="Top products" subtitle="By sales value" rows={topProducts} empty="No products sold in this period" />
            </div>

            {/* Orders */}
            <section className="card bg-base-100 border border-base-300 p-5">
                <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                    <div>
                        <h3 className="text-base font-semibold m-0">Sale manage</h3>
                        <p className="text-xs text-slate-500 m-0">{date ? date : "Today's"} showroom sales{mobileNumber || invoiceNo ? " (filtered)" : ""}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto lg:min-w-[600px]">
                        <input type="text" aria-label="Mobile number" placeholder="Mobile number" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} className="input input-bordered input-sm w-full" />
                        <input type="text" aria-label="Invoice number" placeholder="Invoice no." value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="input input-bordered input-sm w-full" />
                        <input type="date" aria-label="Sale date" value={date} onChange={(e) => setDate(e.target.value)} className="input input-bordered input-sm w-full" />
                        {(mobileNumber || invoiceNo || date) && (
                            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setMobileNumber(""); setInvoiceNo(""); setDate(""); }}>Reset</button>
                        )}
                    </div>
                </div>
                <div className="overflow-auto max-h-[480px] rounded-lg border border-base-300">
                    <table className="table table-sm w-full">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                            <tr className="text-xs uppercase text-slate-500">
                                <th>#</th><th>Date</th><th>Customer</th><th>Invoice</th>
                                <th className="text-center">Items / Qty</th><th className="text-end">Discount</th>
                                <th className="text-end">Total</th><th className="text-end">Paid</th><th><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.length === 0 && (
                                <tr><td colSpan={9} className="text-center text-slate-400 py-10">No sales found</td></tr>
                            )}
                            {orders.map((o, i) => {
                                const items = o.cartItems || o.orderItems || [];
                                return (
                                    <tr key={o._id || o.id} className="hover">
                                        <td className="text-slate-400">{i + 1}</td>
                                        <td className="whitespace-nowrap text-xs">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                                        <td>
                                            <div className="font-medium text-slate-900">{o.name || "Guest"}</div>
                                            <div className="text-xs text-slate-500">{o.phone}</div>
                                        </td>
                                        <td className="text-xs whitespace-nowrap">{o.invoice}</td>
                                        <td className="text-center tabular-nums">{items.length} / {items.reduce((t, it) => t + it.quantity, 0)}</td>
                                        <td className="text-end tabular-nums">{money(o.discount)}</td>
                                        <td className="text-end font-semibold tabular-nums">{money(o.grandTotal ?? o.totalAmount)}</td>
                                        <td className="text-end tabular-nums">{money(o.advanced ?? o.totalAmount)}</td>
                                        <td className="text-end"><Link to={`/invoice/${o._id || o.id}`} className="btn btn-xs btn-primary">View</Link></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default Dashboard;
