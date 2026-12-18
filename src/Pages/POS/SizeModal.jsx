import{ useState } from "react";

const SizeModal = ({ product, onSizeSelect, onClose }) => {
  const [selectedSize, setSelectedSize] = useState(null);
  const handleSizeChange = (e) => {
    setSelectedSize(e.target.value);
  };

  const handleConfirm = () => {
    if (selectedSize) {
      onSizeSelect(selectedSize);
    } else {
      alert("Please select a size.");
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full rounded-xl bg-white shadow-xl border border-slate-200 max-w-sm p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-3">{product.productName}</h2>
        <select aria-label="Size" className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100" onChange={handleSizeChange}>
          <option value="">Select Size</option>
          {product?.sizeDetails?.map((size, index) => (
            <option key={index} value={size.size}>
              {size.size}({size.openingStock})
            </option>
          ))}
        </select>
        <div className="flex justify-end gap-2 mt-5">
          <button className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100" onClick={onClose}>
            Cancel
          </button>
          <button className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-green-600 text-white hover:bg-green-700" onClick={handleConfirm}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default SizeModal;
