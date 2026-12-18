import baseUrl from "../../Components/services/baseUrl";

export const money = (n) => `${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} ৳`;
export const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const monthLabel = (m) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

export async function getJson(path) {
  const res = await fetch(`${baseUrl}${path}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || json.message || `Request failed (${res.status})`);
  return json;
}

/** Fill bar: green once the target is reached, amber when behind, slate when there is no target. */
export function FillBar({ pct, className = "" }) {
  if (pct == null) return <span className="text-xs text-slate-400">no target</span>;
  const tone = pct >= 100 ? "bg-green-600" : pct >= 50 ? "bg-slate-800" : "bg-amber-500";
  return (
    <div className={`flex items-center gap-2 ${className}`} role="img" aria-label={`${pct}% of target`}>
      <div className="h-2 flex-1 rounded bg-slate-200 overflow-hidden"><div className={`h-2 rounded ${tone}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
      <span className="text-xs tabular-nums w-14 text-end">{pct}%</span>
    </div>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="card bg-base-100 border border-base-300 p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 m-0">{label}</h2>
      <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">{value}</p>
      {hint && <p className="text-xs text-slate-500 mt-1 mb-0">{hint}</p>}
    </div>
  );
}

/** Bars of `sales` per label with an optional dashed target line. */
export function BarChart({ data, labelKey, valueKey = "sales", target, height = 180, empty = "No sales in this period" }) {
  if (!data.length) return <p className="text-sm text-slate-400 py-10 text-center m-0">{empty}</p>;
  const W = 640, H = height, P = 28;
  const max = Math.max(1, target || 0, ...data.map((d) => d[valueKey]));
  const step = (W - P * 2) / data.length;
  const bw = Math.min(48, step - 8);
  const y = (v) => H - (v / max) * (H - P);
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full max-h-64" role="img" aria-label="Sales chart">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={P} x2={W - P} y1={y(max * t)} y2={y(max * t)} stroke="#e2e8f0" />
          <text x={P} y={y(max * t) - 4} fontSize="10" fill="#64748b">{Math.round(max * t).toLocaleString()}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = P + i * step + (step - bw) / 2;
        const h = (d[valueKey] / max) * (H - P);
        return (
          <g key={d[labelKey]}>
            <title>{`${d[labelKey]}: ${money(d[valueKey])}`}</title>
            <rect x={x} y={H - h} width={bw} height={h} rx="3" fill="#1e293b" />
            {(data.length <= 10 || i % Math.ceil(data.length / 8) === 0) && (
              <text x={x + bw / 2} y={H + 14} fontSize="10" textAnchor="middle" fill="#64748b">{String(d[labelKey]).slice(-5)}</text>
            )}
          </g>
        );
      })}
      {target > 0 && (
        <g>
          <line x1={P} x2={W - P} y1={y(target)} y2={y(target)} stroke="#15803d" strokeDasharray="5 4" />
          <text x={W - P} y={y(target) - 4} fontSize="10" textAnchor="end" fill="#15803d">target {Math.round(target).toLocaleString()}</text>
        </g>
      )}
    </svg>
  );
}
