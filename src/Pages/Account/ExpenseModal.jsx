import { useEffect, useState } from "react";
import baseUrl from "../../Components/services/baseUrl";

const BTN = "inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ";
const INPUT = "h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15";
const OTHER = "__other";

/** Showroom expense (rent, tea, repair…). It is charged to the manager's cash once the accountant approves it. */
export default function ExpenseModal({ show, handleClose, onCreated }) {
  const [heads, setHeads] = useState([]);
  const [form, setForm] = useState({ amount: "", head: "", custom: "", details: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!show) return;
    setForm({ amount: "", head: "", custom: "", details: "" });
    setError("");
    fetch(`${baseUrl}/api/expense-heads/expense-heads`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setHeads(Array.isArray(d) ? d : []))
      .catch(() => setHeads([]));
  }, [show]);

  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => { if (e.key === "Escape") handleClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, handleClose]);

  if (!show) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const amount = Number(form.amount);
    const expenseType = form.head === OTHER ? form.custom.trim() : form.head;
    if (!Number.isFinite(amount) || amount <= 0) return setError("Enter an amount greater than 0");
    if (!expenseType) return setError("Choose or type what the expense is for");
    let senderId = null;
    try { senderId = JSON.parse(localStorage.getItem("userId")); } catch { /* ignore */ }
    setSaving(true);
    try {
      const res = await fetch(`${baseUrl}/api/expenses/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, expenseType, details: form.details.trim() || expenseType, senderId, isAsset: false, isApprove: false }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.message || `Could not save (${res.status})`);
      onCreated?.();
      handleClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Add expense" className="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-20" onMouseDown={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <form onSubmit={submit} className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base font-semibold text-slate-900 m-0">Add expense</h2>
          <button type="button" aria-label="Close" onClick={handleClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-2 cursor-pointer">&times;</button>
        </div>
        <label className="block text-sm font-medium text-slate-700">Amount (৳)
          <input type="number" min="0" step="0.01" autoFocus className={`${INPUT} mt-1`} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </label>
        <label className="block text-sm font-medium text-slate-700">Expense for
          <select className={`${INPUT} mt-1`} value={form.head} onChange={(e) => setForm({ ...form, head: e.target.value })} required>
            <option value="">Select…</option>
            {heads.map((h) => <option key={h._id || h.id || h.name} value={h.name || h.expenseHead || h}>{h.name || h.expenseHead || String(h)}</option>)}
            <option value={OTHER}>Other…</option>
          </select>
        </label>
        {form.head === OTHER && (
          <input className={INPUT} placeholder="What is it for?" value={form.custom} onChange={(e) => setForm({ ...form, custom: e.target.value })} aria-label="Custom expense type" />
        )}
        <label className="block text-sm font-medium text-slate-700">Details
          <textarea rows={3} className="mt-1 w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Optional note for the accountant" />
        </label>
        <p className="text-xs text-slate-500 m-0">The amount leaves your cash only after the accountant approves it.</p>
        {error && <div role="alert" className="alert alert-error text-sm py-2">{error}</div>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleClose} className={`${BTN}border border-slate-300 text-slate-700 hover:bg-slate-100`}>Cancel</button>
          <button type="submit" disabled={saving} className={`${BTN}bg-slate-900 text-white hover:bg-slate-700`}>{saving ? "Saving…" : "Submit expense"}</button>
        </div>
      </form>
    </div>
  );
}
