import { useState, useEffect } from 'react';
import axios from 'axios';
import { exchangeCredit } from './exchangeCredit';
import baseUrl from '../../Components/services/baseUrl';
export default function Modal({ setUserInfo, setExchangeAmount, setExchangeDetail }) {
  const [invoiceNo, setInvoiceNo] = useState('');
  const [exchangeDetails, setExchangeDetails] = useState({
    exchangeProduct: 0,
    exchangeTotal: 0,
    cartTotal: 0,
    difference: 0,
  });
  const [products, setProducts] = useState([]);
  const [data, setData] = useState({})
  const [problem, setProblem] = useState(''); // why this invoice cannot be exchanged

  useEffect(() => {
    // Look the invoice up once typing (or scanning) stops, and ignore replies for an earlier number
    setData({});
    setProducts([]);
    setProblem('');
    calculateExchangeDetails([], 0, {});
    if (!invoiceNo.trim()) return;
    const lookup = { current: true };
    const timer = setTimeout(() => fetchOrderDetails(lookup), 300);
    return () => {
      lookup.current = false;
      clearTimeout(timer);
    };
  }, [invoiceNo]);

  const handleInvoiceChange = (e) => {
    setInvoiceNo(e.target.value);
  };

  const fetchOrderDetails = async (lookup) => {
    try {
      const response = await axios.get(`${baseUrl}/api/orders/order/invoice/${encodeURIComponent(invoiceNo.trim())}`);
      if (!lookup.current) return;
      const order = response.data;
      // Only what was bought and not yet returned can be exchanged
      const delivered = ['delivered', 'partialReturn', 'exchange'].includes(order.lastStatusName);
      const items = order.exchangedIn || !delivered ? [] : order.cartItems
        .map((item) => ({ ...item, quantity: item.quantity - (item.returnedQuantity || 0) }))
        .map((item) => ({ ...item, maxQuantity: item.quantity }))
        .filter((item) => item.maxQuantity > 0);
      setData(order)
      setProducts(items);
      calculateExchangeDetails(items, order.totalAmount, order);
      setProblem(order.exchangedIn
        ? `This invoice was already exchanged (see ${order.exchangedIn}).`
        : !delivered ? `This order cannot be exchanged: its status is "${order.lastStatusName}", not delivered.`
        : items.length === 0 ? 'Everything on this invoice was already returned.' : '');
    } catch (error) {
      if (!lookup.current) return;
      console.error('Failed to fetch order details:', error);
      setProblem(error.response?.status === 404 ? 'No sale found with this invoice number.' : 'Could not load this invoice. Please try again.');
    }
  };

  const calculateExchangeDetails = (cartItems, exchangeTotal, order = data) => {
    const cartTotal = exchangeCredit(order, cartItems);
    const difference = Math.round((exchangeTotal - cartTotal) * 100) / 100;

    setExchangeDetails({
      exchangeProduct: cartItems.length,
      exchangeTotal,
      cartTotal,
      difference,
    });
  };

  const handleQuantityChange = (index, quantity) => {
    const updatedProducts = products.map((product, i) =>
      i === index ? { ...product, quantity: Math.min(product.maxQuantity, Math.max(1, parseInt(quantity, 10) || 1)) } : product
    );
    setProducts(updatedProducts);
    calculateExchangeDetails(updatedProducts, exchangeDetails.exchangeTotal);
  };

  const handleRemoveProduct = (index) => {
    const updatedProducts = products.filter((_, i) => i !== index);
    setProducts(updatedProducts);
    calculateExchangeDetails(updatedProducts, exchangeDetails.exchangeTotal);
  };

  const clearExchange = () => {
    setInvoiceNo('');
    setData({});
    setProblem('');
    setExchangeDetails({
      exchangeProduct: 0,
      exchangeTotal: 0,
      cartTotal: 0,
      difference: 0,
    });
    setProducts([]);
  };

  const canContinue = Boolean(data?.invoice) && products.length > 0 && !problem;

  const continueExchange = () => {
    if (!canContinue) return;
    // Take the customer from the original invoice, but keep what was typed if that invoice has none
    setUserInfo((typed) => ({
      phone: data.phone || typed.phone,
      name: data.name || typed.name,
      address: data.address || typed.address,
    }))
    setExchangeAmount(exchangeDetails.cartTotal)
    setExchangeDetail({
      invoiceNo: data.invoice,
      items: products
    })
    document.getElementById('my_modal_3').close()
  };
  const handleKeyDown = (event) => {
    // This box stays on the page while hidden: only react while it is open. Otherwise Enter anywhere on the POS
    // (a barcode scanner sends one too) wiped the customer's details and the exchange.
    if (!document.getElementById('my_modal_3')?.open) return;
    if (event.key === "Escape") {
      clearExchange();
    }
    else if (event.key === "Enter" && data?.invoice) {
      event.preventDefault();
      continueExchange();
    }
  };

  useEffect(() => {
    // Attach the event listener when the component mounts
    window.addEventListener("keydown", handleKeyDown);

    // Clean up the event listener when the component unmounts
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }); // every render, so it always sees the current invoice
  return (
    <div className="w-full">
      <div className="w-full p-2 bg-white">
        <div className="flex flex-col lg:flex-row gap-6 mb-4">
          <div className="lg:w-80 shrink-0">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900 mb-3">Exchange details</h2>
              <table className="table table-sm w-full text-left border border-slate-200 rounded-lg overflow-hidden text-sm">
                <tbody>
                  <tr>
                    <td className="border-b border-slate-200 px-3 py-2">Exchange Product</td>
                    <td className="border-b border-slate-200 px-3 py-2">{exchangeDetails.exchangeProduct}</td>
                  </tr>
                  <tr>
                    <td className="border-b border-slate-200 px-3 py-2">Exchange Total</td>
                    <td className="border-b border-slate-200 px-3 py-2">{exchangeDetails.exchangeTotal}</td>
                  </tr>
                  <tr>
                    <td className="border-b border-slate-200 px-3 py-2">Difference</td>
                    <td className="border-b border-slate-200 px-3 py-2">{exchangeDetails.difference}</td>
                  </tr>
                  <tr>
                    <td className="border-b border-slate-200 px-3 py-2">Cart Total</td>
                    <td className="border-b border-slate-200 px-3 py-2">{exchangeDetails.cartTotal}</td>
                  </tr>

                  <tr>
                    <td className="border-b border-slate-200 px-3 py-2">Invoice No</td>
                    <td className="border-b border-slate-200 px-3 py-2">{invoiceNo}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-center">
              <input
                type="text"
                value={invoiceNo}
                onChange={handleInvoiceChange}
                placeholder="Enter Full Invoice No"
                aria-label="Invoice number" className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100 max-w-xl"
              />
            </div>

            {problem && invoiceNo && <p role="alert" className="mt-3 text-center text-sm font-medium text-red-700">{problem}</p>}

            <div className="overflow-x-auto mt-4 border border-slate-200 rounded-lg">
              <table className="table table-sm w-full text-sm">
                <thead>
                  <tr>
                    <th className="px-3 py-2 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 font-semibold">Product Name</th>
                    <th className="px-3 py-2 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 font-semibold">Qty</th>
                    <th className="px-3 py-2 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 font-semibold">Price</th>
                    <th className="px-3 py-2 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 font-semibold">Total</th>
                    <th className="px-3 py-2 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, index) => (
                    <tr key={index}>
                      <td className="border-b border-slate-200 px-3 py-2">{product.title}</td>
                      <td className="border-b border-slate-200 px-3 py-2">
                        <input
                          type="number"
                          min="1"
                          max={product.maxQuantity}
                          value={product.quantity}
                          onChange={(e) => handleQuantityChange(index, e.target.value)}
                          aria-label="Quantity" className="w-16 h-8 px-2 rounded-md border border-slate-300 text-sm"
                        />
                      </td>
                      <td className="border-b border-slate-200 px-3 py-2">{product.price}</td>
                      <td className="border-b border-slate-200 px-3 py-2">{product.price * product.quantity}</td>
                      <td className="border-b border-slate-200 px-3 py-2">
                        <button
                          onClick={() => handleRemoveProduct(index)}
                          className="text-red-600 hover:underline cursor-pointer text-sm"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6 border-t border-slate-200 pt-4">
          <button
            onClick={clearExchange}
            className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-red-300 text-red-700 hover:bg-red-50"
          >
            Clear Exchange(Esc)
          </button>
          <button
            onClick={continueExchange}
            disabled={!canContinue}
            className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-green-600 text-white hover:bg-green-700 px-8"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
