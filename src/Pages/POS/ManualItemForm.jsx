import { useRef, useState } from 'react';
import baseUrl from '../../Components/services/baseUrl';

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const EMPTY = { sku: '', name: '', price: '', qty: '1', disc: '0' };
const input = 'h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15';

// A typed SKU that does exist in the system should be sold as the real product, so its stock goes down.
const findInSystem = async (sku) => {
  const code = encodeURIComponent(sku);
  try {
    const scan = await fetch(`${baseUrl}/api/products/product/pos/${code}`);
    if (scan.ok) return (await scan.json()).productName || sku;
    const res = await fetch(`${baseUrl}/api/products?page=1&size=20&search=${code}`);
    if (!res.ok) return null;
    const found = ((await res.json()).products || []).find((p) => String(p.SKU ?? p.sku).toLowerCase() === sku.toLowerCase());
    return found ? found.productName : null;
  } catch {
    return null; // the check is only a help; never block a sale because of it
  }
};

/** "Add old SKU item": sell old stock that was never entered in the system. Adds a cart line with no product behind it. */
const ManualItemForm = ({ onAdd }) => {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const skuRef = useRef(null);

  const set = (e) => {
    setError('');
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const sku = form.sku.trim();
    const price = r2(form.price);
    const qty = Number(form.qty);
    const disc = Number(form.disc || 0);
    if (!sku) return setError('Type the old SKU.');
    if (!(price > 0)) return setError('Type a price above 0.');
    if (!Number.isInteger(qty) || qty < 1) return setError('Qty must be a whole number, 1 or more.');
    if (!(disc >= 0 && disc <= 100)) return setError('Disc % must be between 0 and 100.');

    setBusy(true);
    const existing = await findInSystem(sku);
    setBusy(false);
    if (existing && !window.confirm(
      `${sku} is already in the system (${existing}).\n\nPress Cancel and pick it from the product list, so its stock goes down.\nPress OK only if this is a different, old item.`
    )) return;

    const discountAmount = r2((price * disc) / 100);
    onAdd({
      isManual: true,
      manualSku: sku,
      productId: null,
      productName: form.name.trim() || 'Old stock item',
      SKU: sku,
      size: '',
      regularPrice: price,
      discountPercent: r2(disc),
      discountAmount,
      salePrice: r2(price - discountAmount),
      quantity: qty,
    });
    setForm(EMPTY);
    skuRef.current?.focus();
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Add old SKU item" className="rounded-lg border border-dashed border-amber-400 bg-amber-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1.5">
        <span className="rounded bg-amber-700 px-2 py-0.5 text-[11px] font-bold text-white">MANUAL</span>
        <span className="text-sm font-semibold text-slate-900">Add old SKU item</span>
        <span className="text-xs text-amber-800">For old products not in the system. Type the SKU and price, then add it to the bill.</span>
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-[1.2fr_2fr_1fr_4.5rem_4.5rem_auto] gap-2 items-end">
        <label className="col-span-3 sm:col-span-1 text-xs text-slate-600">
          Old SKU *
          <input ref={skuRef} name="sku" maxLength={60} autoComplete="off" value={form.sku} onChange={set} placeholder="e.g. OLD-1024" className={input} />
        </label>
        <label className="col-span-3 sm:col-span-1 text-xs text-slate-600">
          Item name (optional)
          <input name="name" maxLength={120} autoComplete="off" value={form.name} onChange={set} placeholder="e.g. Brown suede loafer" className={input} />
        </label>
        <label className="col-span-2 sm:col-span-1 text-xs text-slate-600">
          Price (TK) *
          <input name="price" type="number" min="0" step="any" value={form.price} onChange={set} placeholder="0.00" className={input} />
        </label>
        <label className="col-span-2 sm:col-span-1 text-xs text-slate-600">
          Qty
          <input name="qty" type="number" min="1" step="1" value={form.qty} onChange={set} className={input} />
        </label>
        <label className="col-span-2 sm:col-span-1 text-xs text-slate-600">
          Disc %
          <input name="disc" type="number" min="0" max="100" step="any" value={form.disc} onChange={set} className={input} />
        </label>
        <button type="submit" disabled={busy} className="col-span-6 sm:col-span-1 h-10 rounded-lg bg-green-700 px-4 text-sm font-semibold text-white whitespace-nowrap hover:bg-green-800 cursor-pointer disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500">
          {busy ? 'Checking…' : '+ Add to bill'}
        </button>
      </div>
      {error && <p role="alert" className="m-0 mt-1.5 text-xs font-medium text-red-700">{error}</p>}
    </form>
  );
};

export default ManualItemForm;
