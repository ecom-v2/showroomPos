import React, { useEffect, useState, useCallback } from "react";
import SizeModal from "./SizeModal";
import { IoPlayBackCircleSharp } from "react-icons/io5";
import { Link } from "react-router-dom";
import Modal from "./modal";
import PaymentModal from "./PaymentModal";
import baseUrl from "../../Components/services/baseUrl";
import FullScreenButton from "../../Components/FullScreenButton";
import FilterDropdown from '../../Components/productFilter'
import HoldList from "./HoldList";
import ManualItemForm from "./ManualItemForm";
import HoldSaleModal from "../../Components/HoldSaleModal";
import { CiBarcode } from "react-icons/ci";
import altImg from '../../assets/avater.jpg'
import { fileUrl } from '../../utils/fileUrl';
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const fmt = (n) => r2(n).toFixed(2);

const PosOrders = () => {
  document.title = "Estarch | Pos Orders";
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [orderItems, setOrderItems] = useState([]);
  const [discount, setDiscount] = useState({ type: 'percentage', value: 0 });
  const [totalTk, setTotalTK] = useState(0)
  const [barcode, setBarcode] = useState('');
  const [membershipCode, setMembershipCode] = useState('');
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [, setError] = useState(null);
  const [team, setTeam] = useState({ showroom: null, employees: [], myEmployees: [] });
  const [employeeId, setEmployeeId] = useState('');
  const [userInfo, setUserInfo] = useState({
    phone: '',
    name: '',
    address: ''
  });

  const [message, setMessage] = useState("");


  const [exchangeAmount, setExchangeAmount] = useState(0);
  const [exchangeDetails, setExchangeDetail] = useState(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [orders, setOrders] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalOpenList, setIsModalOpenList] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [membershipDiscount, setMembershipDiscount] = useState(0);
  const [membershipApplied, setMembershipApplied] = useState(false);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(false);

  const [billNo, setBillNo] = useState(0); // changes with every new bill, so the Exchange box starts empty too

  // Everything that belongs to one bill. Nothing of it may stay for the next customer.
  const loadBill = ({ orderItems = [], userInfo = {}, bill } = {}) => {
    setOrderItems(orderItems);
    setUserInfo({ phone: userInfo.phone || '', name: userInfo.name || '', address: userInfo.address || '' });
    setDiscount(bill?.discount || { type: 'percentage', value: 0 });
    setCard(bill?.card || null);
    setMembershipCode(bill?.card?.cardNumber || '');
    setMembershipApplied(Boolean(bill?.membershipApplied && bill?.card));
    setMembershipDiscount(0); // worked out again from the items when a card is applied
    setExchangeAmount(bill?.exchangeAmount || 0);
    setExchangeDetail(bill?.exchangeDetails || null);
    setEmployeeId(bill?.employeeId || '');
    setOrders([]);
    setBarcode('');
    setBillNo((n) => n + 1);
  };

  const toggleAddMembershipModal = () => {
    setIsOpen(!isOpen);
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };
  const handleOpenModalList = () => {
    setIsModalOpenList(true);
  };

  const handleCloseModalList = () => {
    setIsModalOpenList(false);
  };

  const isApplyMembership = () => {
    if (membershipApplied || !card?.isActive) return;
    setMembershipDiscount(r2((calculateTotalAmount() * card?.discountPercentage) / 100));
    setMembershipApplied(true);
  }

  const fetchUserData = async (phone) => {
    setIsLoadingCustomer(true);
    try {
      const response = await fetch(`${baseUrl}/api/orders/orders/${phone}`);
      const userData = await response.json();
      
      if (userData) {
        setUserInfo({
          phone: userData.phone,
          name: userData.name,
          address: userData.address,
        });
        setOrders(userData.orderList || []);
      } else {
        setUserInfo({ phone, name: '', address: '' });
        setOrders([]);
      }
    } catch (error) {
      setUserInfo({ phone, name: '', address: '' });
      console.error("Error fetching user data:", error);
    } finally {
      setIsLoadingCustomer(false);
    }
  };


  // Function to fetch card by phone number
  const getMembershipCardByPhone = async (phone) => {
    try {
      const response = await fetch(`${baseUrl}/api/memberships/phone/${phone}`);

      if (!response.ok) {
        throw new Error("Card not found for the provided phone number.");
      }

      const result = await response.json();
      setCard(result);  // Set the fetched card data
    } catch (error) {
      if (!membershipCode) setCard(null); // not the previous customer's card
      setError(error.message);  // Set error if any
    } finally {
      setLoading(false);
    }
  };



  const handleUserInfoChange = async (e) => {
    const { name, value } = e.target;

    if (name === 'phone' && value.length === 11) {
      if (!/^01[0-9]{9}$/.test(value)) {
        alert('Invalid phone number format. Must start with 01 and be 11 digits.');
      } else {
        await fetchUserData(value);
        await getMembershipCardByPhone(value);
      }
    }
    setUserInfo((prevUserInfo) => ({
      ...prevUserInfo,
      [name]: value,
    }));
  };
  const handlePaymentClick = () => {
    setPaymentModalVisible(true);
  };


  const handleProductClick = (product) => {
    setSelectedProduct(product);
    setModalVisible(true);
  };

  const handleSizeSelect = (size) => {
    const { price, discountPercent = 0, discountAmount = 0, ...sizeData } = selectedProduct.sizeDetails.find(
      (detail) => detail.size === size
    );
    const afterDiscount = discountAmount > 0
      ? price - discountAmount
      : price - (price * discountPercent) / 100;


    setOrderItems([
      ...orderItems,
      {
        ...selectedProduct,
        ...sizeData,
        size,
        productId: selectedProduct._id,
        quantity: 1,
        discountPercent,
        discountAmount,
        afterDiscount: afterDiscount > 0 ? afterDiscount : 0,
      }
    ]);
    setModalVisible(false);
    setSelectedProduct(null);
  };

  // Old stock that is not in the system: typed in by the cashier (see ManualItemForm).
  const handleAddManualItem = (line) => setOrderItems((items) => [...items, line]);

  const handleQuantityChange = (index, increment) => {
    const newOrderItems = [...orderItems];
    newOrderItems[index].quantity = Math.max(1, (Number(newOrderItems[index].quantity) || 1) + increment);
    setOrderItems(newOrderItems);
  };
  const handleDiscountChange = (index, field, value) => {
    setDiscount((prevDiscount) => ({ ...prevDiscount, value: 0 }));
    const newOrderItems = [...orderItems];
    newOrderItems[index][field] = parseFloat(value) || 0;
    // Discounts are always worked out from the regular price (not the already-discounted price).
    const basePrice = Number(newOrderItems[index].regularPrice) || 0;
    if (field === 'discountPercent') {
      newOrderItems[index].discountAmount = r2((basePrice * newOrderItems[index].discountPercent) / 100);
    } else {
      newOrderItems[index].discountPercent = basePrice > 0 ? r2((newOrderItems[index].discountAmount / basePrice) * 100) : 0;
    }

    newOrderItems[index].salePrice = r2(Math.max(0, basePrice - newOrderItems[index].discountAmount));
    setOrderItems(newOrderItems);
  };

  const clearDiscounts = () => {
    const newOrderItems = orderItems.map(item => ({
      ...item,
      discountPercent: 0,
      discountAmount: 0,
      salePrice: item.regularPrice
    }));
    setOrderItems(newOrderItems);
  };

  const handleDelete = (index) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleTypeChange = (e) => {
    setDiscount((prevDiscount) => ({ ...prevDiscount, type: e.target.value }));
  };

  const handleValueChange = (e) => {
    setDiscount((prevDiscount) => ({ ...prevDiscount, value: e.target.value }));
  };

  useEffect(() => {
    let alive = true;
    fetch(`${baseUrl}/api/showrooms/mine`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d) setTeam({ showroom: d.showroom, employees: d.employees || [], myEmployees: d.myEmployees || [] }); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const needsEmployee = team.employees.length > 0 && !employeeId;

  const calculateTotalItems = () => orderItems.reduce((total, item) => total + item.quantity, 0);

  const manualItems = orderItems.reduce((n, item) => n + (item.isManual ? Number(item.quantity) || 0 : 0), 0);

  // NOTE: Local state is intentionally used for the POS cart instead of Redux.
  // This is because the POS cart is ephemeral (per-session) and doesn't need
  // to persist across page reloads or be shared with other components.
  const calculateTotalAmount = useCallback(() => r2(orderItems.reduce((total, item) => total + item.salePrice * item.quantity, 0)), [orderItems]);

  const totalAmount = calculateTotalAmount();
  const totalDiscount = r2(discount.type === 'percentage' ? totalAmount * discount.value / 100 : Number(discount.value) || 0)

  useEffect(() => {
    setTotalTK(r2(totalAmount - totalDiscount - exchangeAmount - membershipDiscount))
  }, [totalAmount, totalDiscount, exchangeAmount, membershipDiscount]);


  const handleInputChange = (e) => {
    setBarcode(e.target.value);
  };
  const handleMembershipBarcodeInputChange = (e) => {
    setMembershipCode(e.target.value);
  };

  // Keep an applied membership discount in step with cart changes.
  useEffect(() => {
    if (membershipApplied && card?.isActive) {
      setMembershipDiscount(r2((calculateTotalAmount() * card.discountPercentage) / 100));
    } else if (membershipApplied && !card) {
      clearMembershipDiscount(); // the card was taken away: so is its discount
    }
  }, [membershipApplied, card, calculateTotalAmount]);

  const clearMembershipDiscount = () => {
    setMembershipDiscount(0)
    setMembershipApplied(false)
  }



  const handleSearch = async () => {
    try {
      const response = await fetch(`${baseUrl}/api/products/product/pos/${barcode}`);

      if (!response.ok) {
        throw new Error('Product not found or server error');
      }
      const data = await response.json();
      // Make sure a scanned item is a complete cart line, so totals can never show NaN.
      const regularPrice = Number(data.regularPrice ?? data.salePrice) || 0;
      const salePrice = Number(data.salePrice ?? regularPrice) || 0;
      setOrderItems([
        ...orderItems,
        {
          ...data,
          productId: data.productId || data._id,
          regularPrice,
          salePrice,
          discountAmount: r2(Math.max(0, regularPrice - salePrice)),
          discountPercent: regularPrice > 0 ? r2(((regularPrice - salePrice) / regularPrice) * 100) : 0,
          quantity: Number(data.quantity) > 0 ? Number(data.quantity) : 1,
        }
      ]);
      setBarcode('')
    } catch (err) {
      console.error(err);
      alert('Product not found or error searching barcode');
    }
  };

  // Function to fetch card by phone number
  const getMembershipCardByCardNumber = async () => {
    if (!membershipCode || !String(membershipCode).trim()) return; // nothing typed yet
    try {
      const response = await fetch(`${baseUrl}/api/memberships/card-number/${membershipCode}`);
      if (!response.ok) {
        throw new Error("Card not found for the provided phone number.");
      }
      const result = await response.json();
      setCard(result);  // Set the fetched card data
    } catch (error) {
      setCard(null);
      setError(error.message);  // Set error if any
    } finally {
      setLoading(false);
    }
  };

  // Function to handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    // Create an object with the form data
    const formData = { cardNumber: membershipCode, name: userInfo.name, phone: userInfo.phone, address: userInfo.address };


    try {
      // Call the applyMembershipCard function (Make sure this matches your API call setup)
      const response = await fetch(`${baseUrl}/api/memberships/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setMessage("Membership card applied/updated successfully.");
        toggleAddMembershipModal();  // Close modal after success
        getMembershipCardByCardNumber();
      } else {
        setMessage(data.message || "An error occurred.");
      }
    } catch (error) {
      setMessage("Failed to apply card. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Look the card up once the cashier stops typing; clear it when the field is emptied or not found.
    if (!String(membershipCode).trim()) { setCard(null); return; }
    const t = setTimeout(() => { getMembershipCardByCardNumber(); }, 300);
    return () => clearTimeout(t);
  }, [membershipCode])


  useEffect(() => {
    const timer = setTimeout(() => {
      if (barcode) handleSearch();
    }, 300);
    return () => clearTimeout(timer);
  }, [barcode]);

  return (
    <React.Fragment>
      <div className="h-screen flex flex-col bg-base-200">
        {/* Top bar */}
        <header className="flex items-center gap-3 bg-neutral text-neutral-content px-4 h-14 shrink-0">
          <Link to="/" aria-label="Back to dashboard" className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-600 hover:bg-slate-700 cursor-pointer">
            <IoPlayBackCircleSharp className="text-xl" />
          </Link>
          <span className="font-semibold tracking-wide">Estarch <span className="text-green-400">POS</span></span>
          <div className="ms-auto flex items-center gap-2">
            <FullScreenButton />
          </div>
        </header>

        <main className="grid grid-cols-12 auto-rows-max lg:auto-rows-fr gap-3 p-3 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Product picker */}
          <section className="col-span-12 lg:col-span-5 flex flex-col min-h-0 max-h-[60vh] lg:max-h-none bg-white border border-slate-200 rounded-xl p-3">
            <FilterDropdown setProducts={setProducts} />
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 mt-3 overflow-y-auto pr-1 flex-1 min-h-0 auto-rows-max content-start">
              {products?.map((product, index) => (
                <button
                  type="button"
                  key={index}
                  className="flex flex-col text-left bg-white border border-slate-200 rounded-lg overflow-hidden h-[250px] hover:border-slate-500 hover:shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                  onClick={() => handleProductClick(product)}
                >
                  <div className="h-[170px] shrink-0 bg-slate-100">
                    <img className="h-full w-full object-cover" src={product.images[0] ? fileUrl(product.images[0]) : altImg} alt={product.productName} loading="lazy" />
                  </div>
                  <div className="p-2 text-xs leading-snug min-h-0">
                    <p className="text-slate-500">{product.SKU}</p>
                    <p className="font-medium text-slate-900 line-clamp-2">{product.productName}</p>
                    <p className="text-slate-500 mt-0.5">Stock: {product.totalStock ?? (product.sizeDetails || []).reduce((n, d) => n + (Number(d.openingStock) || 0), 0)}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Cart */}
          <section className="col-span-12 lg:col-span-7 flex flex-col min-h-0 lg:overflow-y-auto bg-white border border-slate-200 rounded-xl">
            <div className="p-3 border-b border-slate-200 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="text" name="phone" aria-label="Phone number" placeholder="Phone number" value={userInfo.phone} onChange={handleUserInfoChange} className="h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15" />
                <input type="text" name="name" aria-label="Customer name" placeholder="Customer name" value={userInfo.name} onChange={handleUserInfoChange} className="h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15" />
                <input type="text" name="address" aria-label="Address" placeholder="Address" value={userInfo.address} onChange={handleUserInfoChange} className="h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15" />
              </div>
              {team.employees.length > 0 && (
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-slate-600 whitespace-nowrap">Bill referred by</span>
                  <select
                    aria-label="Referring employee"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className={`h-10 w-full px-3 rounded-lg border bg-white text-sm focus:outline-none focus:border-slate-800 ${needsEmployee ? "border-amber-500" : "border-slate-300"}`}
                  >
                    <option value="">Select employee…</option>
                    {team.myEmployees.length > 0 && (
                      <optgroup label="My team">
                        {team.myEmployees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                      </optgroup>
                    )}
                    <optgroup label={team.myEmployees.length > 0 ? "Other showroom staff" : "Showroom staff"}>
                      {team.employees.filter((e) => !team.myEmployees.some((m) => m.id === e.id)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </optgroup>
                    <option value="none">Direct sale (no employee)</option>
                  </select>
                </label>
              )}
              <p className="text-xs text-slate-500 m-0 min-h-4">
                {isLoadingCustomer ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : orders?.length > 0 ? 'Existing customer' : 'New customer'}
                {orders?.length > 0 && (
                  <button type="button" className="ml-2 underline text-slate-700 cursor-pointer" onClick={() => document.getElementById('orders_modal').showModal()}>
                    see order list
                  </button>
                )}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex items-center gap-2 px-3 h-10 rounded-lg border border-slate-300 bg-white focus-within:border-slate-800">
                  <CiBarcode className="text-slate-500 shrink-0" />
                  <input type="text" className="grow min-w-0 text-sm outline-none bg-transparent" aria-label="Product barcode" placeholder="Scan barcode" value={barcode} onChange={handleInputChange} />
                </label>
                <label className="flex items-center gap-2 px-3 h-10 rounded-lg border border-slate-300 bg-white focus-within:border-slate-800">
                  <CiBarcode className="text-slate-500 shrink-0" />
                  <input type="text" className="grow min-w-0 text-sm outline-none bg-transparent" aria-label="Membership card" placeholder="Membership card" value={membershipCode} onChange={handleMembershipBarcodeInputChange} />
                </label>
                <button type="button" onClick={toggleAddMembershipModal} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100">Handle membership</button>
              </div>

              {card && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  <div className="flex flex-wrap gap-x-5 gap-y-1">
                    <span className={`rounded-md px-2 text-xs font-medium ${card.isActive ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                      {!card.issuedTo ? "Not issued yet" : card.isActive ? "Active" : "Inactive"}
                    </span>
                    <span><span className="text-slate-500">Phone</span> {card?.issuedTo?.phone || "—"}</span>
                    <span><span className="text-slate-500">Name</span> {card?.issuedTo?.name || "—"}</span>
                    <span><span className="text-slate-500">Code</span> {card?.cardNumber}</span>
                    <span><span className="text-slate-500">Tier</span> {card?.tier}</span>
                    <span><span className="text-slate-500">Discount</span> {card?.discountPercentage}%</span>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button type="button" onClick={isApplyMembership} disabled={!card.isActive || membershipApplied} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 h-8 bg-green-600 text-white hover:bg-green-700">Apply</button>
                    <button type="button" onClick={clearMembershipDiscount} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 h-8 border border-red-300 text-red-700 hover:bg-red-50">Clear</button>
                  </div>
                </div>
              )}

              <ManualItemForm onAdd={handleAddManualItem} />
            </div>

            <div className="flex-1 min-h-[170px] overflow-auto">
              <table className="table table-sm w-full">
                <thead className="sticky top-0 bg-slate-50 z-10">
                  <tr className="text-xs uppercase text-slate-500">
                    <th>Item</th><th className="text-end">Price</th><th>Disc %</th><th>Disc Amt</th>
                    <th className="text-end">After</th><th className="text-center">Qty</th><th className="text-end">Total</th><th><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {orderItems.length === 0 && (
                    <tr><td colSpan={8} className="text-center text-slate-400 py-12">Select a product to start a sale</td></tr>
                  )}
                  {orderItems.map((item, index) => (
                    <tr key={index} className={item.isManual ? 'bg-amber-50' : undefined}>
                      <td className="text-xs">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <span>{item.barcode || item.SKU}</span>
                          {item.isManual && <span className="rounded bg-amber-700 px-1.5 py-px text-[10px] font-bold text-white">MANUAL</span>}
                        </div>
                        <div className="font-medium text-slate-900">{item.productName}{item.size ? ` (${item.size})` : ''}</div>
                      </td>
                      <td className="text-end tabular-nums">{fmt(item.regularPrice)}</td>
                      <td><input type="number" min="0" aria-label="Discount percent" value={item.discountPercent} onChange={(e) => handleDiscountChange(index, 'discountPercent', e.target.value)} className="h-8 w-16 px-2 rounded-md border border-slate-300 text-sm" /></td>
                      <td><input type="number" min="0" aria-label="Discount amount" value={item.discountAmount} onChange={(e) => handleDiscountChange(index, 'discountAmount', e.target.value)} className="h-8 w-16 px-2 rounded-md border border-slate-300 text-sm" /></td>
                      <td className="text-end tabular-nums">{fmt(item.salePrice)}</td>
                      <td>
                        <div className="inline-flex items-center gap-1 justify-center w-full">
                          <button type="button" aria-label="Decrease quantity" onClick={() => handleQuantityChange(index, -1)} disabled={item.quantity <= 1} className="h-8 w-8 rounded-md border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">−</button>
                          <span className="w-6 text-center tabular-nums">{item.quantity}</span>
                          <button type="button" aria-label="Increase quantity" onClick={() => handleQuantityChange(index, 1)} className="h-8 w-8 rounded-md border border-slate-300 hover:bg-slate-100 cursor-pointer">+</button>
                        </div>
                      </td>
                      <td className="text-end font-medium tabular-nums">{fmt(item.salePrice * item.quantity)}</td>
                      <td className="text-end">
                        <button type="button" aria-label="Remove item" onClick={() => handleDelete(index)} title="Remove item" className="h-8 w-8 rounded-md border border-slate-200 bg-white text-red-600 hover:bg-red-50 text-sm cursor-pointer">✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="border-t border-slate-200 bg-slate-50 p-3 rounded-b-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Items</span><span className="tabular-nums">{calculateTotalItems()}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="tabular-nums">{fmt(calculateTotalAmount())}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Manual items</span><span className="tabular-nums font-medium text-amber-700">{manualItems}</span></div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Discount</span>
                  <span className="flex gap-2">
                    <select aria-label="Discount type" className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm" value={discount.type} onChange={handleTypeChange}>
                      <option value="percentage">%</option>
                      <option value="amount">Amount</option>
                    </select>
                    <input aria-label="Discount value" className="h-8 w-20 px-2 rounded-md border border-slate-300 text-sm" type="number" value={discount.value} onChange={handleValueChange} placeholder="0" />
                  </span>
                </div>
                <div className="flex justify-between"><span className="text-slate-500">Membership discount</span><span className="tabular-nums">{fmt(membershipDiscount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">VAT</span><span className="tabular-nums">0</span></div>
                {exchangeAmount > 0 && (
                  <div className="flex items-center justify-between sm:col-span-2">
                    <span className="text-slate-500">Exchange credit ({exchangeDetails?.invoiceNo}) <button type="button" onClick={() => { setExchangeAmount(0); setExchangeDetail(null); }} className="text-red-600 hover:underline cursor-pointer">Remove</button></span>
                    <span className="tabular-nums">-{fmt(exchangeAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-slate-900 sm:col-span-2 text-base border-t border-slate-200 pt-1 mt-1"><span>Total payable</span><span className="tabular-nums">{fmt(totalTk)}</span></div>
              </div>
              {orderItems.some(item => item.discountPercent > 0 || item.discountAmount > 0) && (
                <button type="button" onClick={clearDiscounts} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 h-8 mt-2 border border-red-300 text-red-700 hover:bg-red-50">Clear item discounts</button>
              )}
            </div>
          </section>
        </main>

        {/* Action bar */}
        <footer className="shrink-0 flex flex-wrap items-center gap-2 bg-neutral text-neutral-content px-4 py-3">
          <p className="m-0 text-2xl font-semibold tabular-nums">Total: {fmt(totalTk)} TK</p>
          <div className="flex flex-wrap gap-2 ms-auto">
            <button type="button" className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-white text-slate-900 hover:bg-slate-200" onClick={() => document.getElementById('my_modal_3').showModal()}>Exchange</button>
            <button type="button" className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-white text-slate-900 hover:bg-slate-200" onClick={handleOpenModalList}>Hold list</button>
            <button type="button" disabled={orderItems.length === 0} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-amber-500 text-slate-900 hover:bg-amber-400" onClick={handleOpenModal}>Hold</button>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 text-red-300 border border-red-400 hover:bg-red-500 hover:text-white"
              onClick={() => {
                if (window.confirm('Are you sure you want to clear the cart?')) {
                  loadBill();
                }
              }}
            >
              Clear
            </button>
            <button type="button" disabled={orderItems.length === 0 || totalTk < 0 || needsEmployee} title={needsEmployee ? 'Select the referring employee first' : undefined} onClick={handlePaymentClick} className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-green-600 text-white hover:bg-green-700 px-8 font-semibold">Payment</button>
          </div>
        </footer>

        <dialog id="my_modal_3" className="modal">
          <div className="modal-box w-11/12 max-w-7xl">
            <form method="dialog">
              <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" aria-label="Close">✕</button>
            </form>
            <Modal key={billNo} setExchangeAmount={setExchangeAmount} setUserInfo={setUserInfo} setExchangeDetail={setExchangeDetail} />
          </div>
        </dialog>
        <HoldList onRestore={loadBill} hasOpenBill={orderItems.length > 0 || exchangeAmount > 0} isOpen={isModalOpenList} onClose={handleCloseModalList} />
        <HoldSaleModal onHeld={() => loadBill()} bill={{ discount, card, membershipApplied, exchangeAmount, exchangeDetails, employeeId }} userInfo={userInfo} orderItems={orderItems} isOpen={isModalOpen} onClose={handleCloseModal} />
        {modalVisible && (
          <SizeModal product={selectedProduct} onSizeSelect={handleSizeSelect} onClose={() => setModalVisible(false)} />
        )}
        {paymentModalVisible && (
          <PaymentModal employeeId={employeeId && employeeId !== 'none' ? employeeId : undefined} exchangeDetails={exchangeDetails} exchangeAmount={exchangeAmount} totalDiscount={totalDiscount} setPaymentModalVisible={setPaymentModalVisible} userInfo={userInfo} orderItems={orderItems} calculateTotalAmount={calculateTotalAmount} finalAmount={totalTk} cardNumber = {card?.cardNumber} membershipDiscount = {membershipDiscount}/>

        )}

        <dialog id="orders_modal" className="modal">
          <div className="modal-box w-11/12 max-w-5xl">
            <form method="dialog">
              <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">✕</button>
            </form>
            <h3 className="text-base font-semibold mb-3">Previous orders</h3>
            <table className="table table-sm w-full">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left">Invoice</th>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Total Amount</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders?.map((order) => (
                  <tr key={order._id}>
                    <td className="border-b border-slate-100 px-4 py-2">{order.invoice}</td>
                    <td className="border-b border-slate-100 px-4 py-2">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="border-b border-slate-100 px-4 py-2">{order.grandTotal}</td>
                    <td className="border-b border-slate-100 px-4 py-2">{order.lastStatus.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </dialog>

        {
          isOpen && (
            <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
              <div className="bg-white rounded-xl shadow-xl border border-slate-200 p-5 w-full max-w-sm">
                <h2 className="text-base font-semibold text-slate-900 mb-3">Apply membership card</h2>

                {message && <p className="text-center mb-4 text-sm text-red-500">{message}</p>}

                <form onSubmit={handleSubmit}>
                  {/* Card Number */}
                  <div className="mb-4">
                    <label className="flex items-center gap-2 px-3 h-10 rounded-lg border border-slate-300 bg-white">
                      <CiBarcode />
                      <input
                        type="text"
                        className="grow outline-none text-sm"
                        placeholder="Membership card"
                        value={membershipCode}
                        onChange={handleMembershipBarcodeInputChange}
                      />
                    </label>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end mt-4">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-slate-900 text-white hover:bg-slate-700"
                      disabled={loading}
                    >
                      {loading ? "Processing..." : "Apply Card"}
                    </button>
                    <button
                      type="button"
                      onClick={toggleAddMembershipModal}
                      className="inline-flex items-center justify-center gap-1 rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ml-2 border border-slate-300 text-slate-700 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )
        }
      </div>
    </React.Fragment>
  );
};

export default PosOrders;
