import { useEffect, useMemo, useState, useCallback } from "react";
import baseUrl from "../../Components/services/baseUrl";

const DENOMINATIONS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ৳`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const BTN = "inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ";

const currentUserId = () => {
  try { return JSON.parse(localStorage.getItem("userId")); } catch { return null; }
};

const ClosingCash = () => {
  useEffect(() => { document.title = "Estarch | Closing Cash"; }, []);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [specificDate, setSpecificDate] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const itemsPerPage = 10;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${baseUrl}/api/cash?page=${currentPage}&limit=${itemsPerPage}&date=${specificDate}`);
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const result = await res.json();
      setData(result.cashEntries || []);
      setTotalPages(result.totalPages || 1);
    } catch (e) {
      setError(e.message || "Failed to fetch cash entries");
    } finally {
      setLoading(false);
    }
  }, [currentPage, specificDate]);

  useEffect(() => { load(); }, [load, refresh]);

  const pageTotal = useMemo(() => data.reduce((n, e) => n + Number(e.total || 0), 0), [data]);
  const latest = data[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold m-0">Closing cash</h1>
          <p className="text-sm text-slate-500 m-0">End-of-day cash counts recorded by managers</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Date
            <input
              type="date"
              value={specificDate}
              onChange={(e) => { setSpecificDate(e.target.value); setCurrentPage(1); }}
              className="input input-bordered input-sm"
            />
          </label>
          {specificDate && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setSpecificDate(""); setCurrentPage(1); }}>Clear</button>
          )}
          <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-sm btn-primary">New closing count</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card bg-base-100 border border-base-300 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Latest count</h2>
          <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">{latest ? money(latest.total) : "—"}</p>
          <p className="text-xs text-slate-500 mt-1 mb-0">{latest ? fmtDate(latest.createdAt) : "No entries"}</p>
        </div>
        <div className="card bg-base-100 border border-base-300 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entries on this page</h2>
          <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">{data.length}</p>
        </div>
        <div className="card bg-base-100 border border-base-300 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sum on this page</h2>
          <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">{money(pageTotal)}</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert alert-error text-sm py-2">
          {error}
          <button type="button" onClick={load} className="btn btn-xs">Retry</button>
        </div>
      )}

      <section className="card bg-base-100 border border-base-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`table w-full ${loading ? "opacity-60" : ""}`}>
            <thead>
              <tr className="text-xs uppercase text-slate-500 bg-slate-50">
                <th className="w-12">#</th><th>Manager</th><th>Date</th><th className="text-end">Total cash</th><th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {!loading && data.length === 0 && (
                <tr><td colSpan={5} className="text-center text-slate-400 py-12">No closing counts{specificDate ? " for this date" : " yet"}</td></tr>
              )}
              {data.map((item, i) => (
                <tr key={item._id} className="hover">
                  <td className="text-slate-400">{(currentPage - 1) * itemsPerPage + i + 1}</td>
                  <td className="font-medium text-slate-900">{item.manager?.fullName || "Not assigned"}</td>
                  <td>{fmtDate(item.createdAt)}</td>
                  <td className="text-end font-semibold tabular-nums">{money(item.total)}</td>
                  <td className="text-end"><button type="button" onClick={() => setSelectedEntry(item)} className="btn btn-xs btn-primary">View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-base-300 px-4 py-3 text-sm">
          <span className="text-slate-500">Page {currentPage} of {totalPages}</span>
          <div className="join">
            <button type="button" className="join-item btn btn-sm" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>Previous</button>
            <button type="button" className="join-item btn btn-sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </section>

      {createOpen && <CreateModal onClose={() => setCreateOpen(false)} onCreated={() => { setCreateOpen(false); setCurrentPage(1); setRefresh((n) => n + 1); }} />}
      {selectedEntry && <DetailsModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} />}
    </div>
  );
};

export default ClosingCash;

function ModalShell({ title, onClose, children, width = "max-w-2xl" }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-16" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`w-full ${width} rounded-xl bg-white shadow-xl border border-slate-200 p-5`}>
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
          <h2 className="text-base font-semibold text-slate-900 m-0">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-2 cursor-pointer">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function CreateModal({ onClose, onCreated }) {
  const [cashList, setCashList] = useState([{ denomination: 500, pieces: "" }]);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const rowTotal = (r) => r.denomination * (parseInt(r.pieces, 10) || 0);
  const total = cashList.reduce((n, r) => n + rowTotal(r), 0);

  const update = (index, field, value) =>
    setCashList((list) => list.map((r, i) => (i === index ? { ...r, [field]: field === "denomination" ? parseInt(value, 10) : value } : r)));
  const add = () => setCashList((l) => [...l, { denomination: 1, pieces: "" }]);
  const remove = (index) => setCashList((l) => (l.length > 1 ? l.filter((_, i) => i !== index) : l));

  const handleSubmit = async () => {
    if (total <= 0) { setError("Enter at least one denomination with pieces."); return; }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${baseUrl}/api/cash/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cashList: cashList.filter((r) => rowTotal(r) > 0).map((r) => ({ denomination: r.denomination, pieces: parseInt(r.pieces, 10) })),
          total,
          manager: currentUserId(),
        }),
      });
      if (!res.ok) throw new Error(`Could not save (${res.status})`);
      onCreated();
    } catch (e) {
      setError(e.message || "Could not save the count");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="New closing count" onClose={onClose}>
      <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
        <div className="grid grid-cols-12 gap-2 text-xs uppercase text-slate-500 px-1">
          <span className="col-span-4">Note</span><span className="col-span-3">Pieces</span><span className="col-span-4 text-end">Amount</span><span className="col-span-1" />
        </div>
        {cashList.map((item, index) => (
          <div key={index} className="grid grid-cols-12 gap-2 items-center">
            <select aria-label="Denomination" className="col-span-4 h-10 rounded-lg border border-slate-300 px-2 text-sm bg-white" value={item.denomination} onChange={(e) => update(index, "denomination", e.target.value)}>
              {DENOMINATIONS.map((d) => <option key={d} value={d}>{d} ৳</option>)}
            </select>
            <input type="number" min="0" aria-label="Pieces" placeholder="0" className="col-span-3 h-10 rounded-lg border border-slate-300 px-3 text-sm" value={item.pieces} onChange={(e) => update(index, "pieces", e.target.value)} />
            <p className="col-span-4 m-0 text-end font-medium tabular-nums">{money(rowTotal(item))}</p>
            <button type="button" aria-label="Remove row" disabled={cashList.length === 1} onClick={() => remove(index)} className="col-span-1 h-9 rounded-md text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer">&times;</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={add} className={`${BTN}mt-3 h-9 border border-slate-300 text-slate-700 hover:bg-slate-100`}>+ Add denomination</button>

      <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-900 text-white px-4 py-3">
        <span className="text-slate-300">Total cash</span>
        <span className="text-xl font-semibold tabular-nums">{money(total)}</span>
      </div>
      {error && <div role="alert" className="alert alert-error text-sm py-2 mt-3">{error}</div>}
      <div className="flex justify-end gap-2 mt-4">
        <button type="button" onClick={onClose} className={`${BTN}border border-slate-300 text-slate-700 hover:bg-slate-100`}>Cancel</button>
        <button type="button" onClick={handleSubmit} disabled={isSubmitting} className={`${BTN}bg-green-600 text-white hover:bg-green-700 px-6`}>{isSubmitting ? "Saving…" : "Save count"}</button>
      </div>
    </ModalShell>
  );
}

function DetailsModal({ entry, onClose }) {
  const rows = entry.cashList || [];
  return (
    <ModalShell title="Closing count details" onClose={onClose} width="max-w-lg">
      <dl className="grid grid-cols-3 gap-3 text-sm mb-4">
        <div><dt className="text-xs uppercase text-slate-500">Manager</dt><dd className="m-0 font-medium">{entry.manager?.fullName || "Not assigned"}</dd></div>
        <div><dt className="text-xs uppercase text-slate-500">Date</dt><dd className="m-0 font-medium">{fmtDate(entry.createdAt)}</dd></div>
        <div><dt className="text-xs uppercase text-slate-500">Total</dt><dd className="m-0 font-semibold tabular-nums">{money(entry.total)}</dd></div>
      </dl>
      <table className="table table-sm w-full">
        <thead><tr className="text-xs uppercase text-slate-500 bg-slate-50"><th>Note</th><th className="text-end">Pieces</th><th className="text-end">Amount</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}><td>{r.denomination} ৳</td><td className="text-end tabular-nums">{r.pieces}</td><td className="text-end tabular-nums">{money(r.denomination * r.pieces)}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="flex justify-end mt-4">
        <button type="button" onClick={onClose} className={`${BTN}border border-slate-300 text-slate-700 hover:bg-slate-100`}>Close</button>
      </div>
    </ModalShell>
  );
}
