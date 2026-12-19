import { useEffect, useState } from 'react';
import { PiPlus } from 'react-icons/pi';
import { TbTrash } from 'react-icons/tb';
import baseUrl from '../../Components/services/baseUrl';
import { CiBarcode } from "react-icons/ci";
import axios from 'axios';


const PaymentModal = ({ employeeId, setPaymentModalVisible, finalAmount, userInfo, orderItems, discount, exchangeDetails, exchangeAmount,cardNumber, membershipDiscount }) => {
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [payments, setPayments] = useState([
    { id: 1, accountType: 'Cash', paymentOption: '', accountNumber: '', amount: '' },
  ]);
  const [accounts, setAccounts] = useState([]); // Store the accounts data
  const [giftCardCode, setGiftCardCode] = useState('');
  const [giftAmount, setGiftAmount] = useState(0);
  const [appliedGiftCard, setAppliedGiftCard] = useState('')

  // Fill a line's account options, and choose the account when there is only one
  const withOptions = (payment, allAccounts) => {
    const options = allAccounts.find((acc) => acc.accountType === payment.accountType)?.payments || [];
    const only = options.length === 1 ? options[0] : null;
    return { ...payment, paymentOptions: options, paymentOption: only?.paymentOption || '', accountNumber: only?.accountNumber || '' };
  };

  // Fetch accounts data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${baseUrl}/api/payment/showroom-accounts`);
        const data = await response.json();
        if (data && data.length > 0) {
          const loaded = data[0].accounts; // Assuming "accounts" is inside the first object
          setAccounts(loaded);
          // Lines shown before the accounts arrived (the default Cash line) still need their options
          setPayments((prev) => prev.map((p) => p.paymentOptions ? p : withOptions(p, loaded)));
        }
      } catch (error) {
        console.error('Error fetching accounts:', error);
      }
    };
    // console.log(payments.length);
    

    fetchData();
  }, []);
  // Handle the account type selection
  const handleAccountTypeChange = (id, value) => {
    setPayments((prevPayments) =>
      prevPayments.map((payment) =>
        payment.id === id
          ? withOptions({ ...payment, accountType: value }, accounts)
          : payment
      )
    );
  };

  const addPaymentRow = () => {
    const newPayment = { id: Date.now(), accountType: '', paymentOption: '', amount: '', paymentOptions: [] };
    setPayments([...payments, newPayment]);
  };

  const removePaymentRow = (id) => {
    setPayments(payments.filter((payment) => payment.id !== id));
  };

  const handleInputChange = (id, field, value) => {
    setPayments((prevPayments) =>
      prevPayments.map((payment) => {
        if (payment.id === id) {
          if (field === 'paymentOption') {
            // Find the selected account and payment option details
            const selectedAccount = accounts.find((acc) => acc.accountType === payment.accountType);
            const selectedPaymentOption = selectedAccount?.payments.find((opt) => opt.paymentOption === value);
            const accountNumber = selectedPaymentOption?.accountNumber || '';

            // Update payment option and set the corresponding account number
            return { ...payment, paymentOption: value, accountNumber };
          }
          // For other fields, simply update the value
          return { ...payment, [field]: value };
        }
        return payment;
      })
    );
  };

  const handleGiftCardInputChange = (e) => {
    setGiftCardCode(e.target.value);
  };

  const handleApplyGiftCard = async () => {
    // Check if gift card already applied
    if (payments.some(p => p.accountType === 'gift card' && p.giftCardCode === giftCardCode)) {
      alert('Gift card already applied');
      return;
    }
    try {
      // Make the API request to apply the gift card
      const response = await axios.get(`${baseUrl}/api/giftcards/apply/${giftCardCode}`);
      setGiftAmount(response.data.amount)
      setAppliedGiftCard(response.data.code)
      const newPayment = { id: Date.now(), accountType: 'gift card', paymentOption: '', amount: response.data.amount, paymentOptions: [], giftCardCode: response.data.code };

      if(payments.length == 1 && payments[0].amount == ''){
        setPayments([newPayment]);
      }else{
        setPayments([...payments, newPayment]);
      }


    } catch (error) {
      // Log the error for debugging
      console.error('Error applying gift card:', error);

      // Handle different error scenarios
      if (error.response) {
        // If the error is from the server, show an appropriate message
        const errorMessage = error.response.data || 'An error occurred. Please try again.';
        alert(`Error: ${errorMessage}`);
      } else if (error.request) {
        // If the request was made but no response was received
        alert('No response from the server. Please try again later.');
      } else {
        // Any other errors (e.g., in setting up the request)
        alert('An error occurred. Please try again.');
      }
    }
  };


  const totalAmount = payments.reduce(
    (acc, payment) => Math.round((acc + Number(payment.amount || 0)) * 100) / 100, 0
  );
  const [remark, setRemark] = useState('');
  const totalDiscount = discount.type === 'percentage' ? finalAmount * discount.value / 100 : discount.value

  const change = Math.round((totalAmount - finalAmount) * 100) / 100;
  const totalOrderDiscount = orderItems.reduce((acc, item) => acc + item.discountAmount * item.quantity, 0);

  const handleCheckOut = async () => {
    if (isSubmitting) return;
    if (change < 0) {
      alert('Pay More....!');
    } else {
      setLoading(true);
      setIsSubmitting(true);
      const userIdString = localStorage.getItem('userId');
      let userId;
      try {
        userId = JSON.parse(userIdString);
      } catch {
        userId = null;
      }
      const orderData = {
        serialId: 'showroom',
        name: userInfo.name,
        phone: userInfo.phone,
        deliveryCharge: 0,
        address: userInfo.address,
        orderNotes: remark,
        cartItems: orderItems.map((item) => ({
          productId: item.isManual ? null : item.productId,
          manualSku: item.isManual ? item.manualSku : undefined,
          title: item.productName,
          quantity: item.quantity,
          price: item.salePrice,
          discountAmount: item.discountAmount,
          size: item.size,
        })),
        paymentMethod: 'Cash on Delivery',
        totalAmount: finalAmount,
        userId: null,
        discount: Number(totalDiscount) + Number(totalOrderDiscount),
        grandTotal: finalAmount,
        advanced: totalAmount,
        dueAmount: 0,
        note: '',
        area: '',
        manager: userId,
        employeeId,
        payments,
        exchangeAmount,
        exchangeDetails,
        giftCard: {
          giftAmount,
          code: appliedGiftCard
        },
        membership:{
          cardNumber,
          membershipDiscount,
          phone:userInfo.phone
        }
      };
      try {
        const response = await fetch(`${baseUrl}/api/orders/pos-order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(orderData),
        });
        if (response.ok) {
          const responseData = await response.json();
          alert('Order placed successfully!');
          window.location.href = `/invoice/${responseData.order._id}`;
        } else {
          const problem = await response.json().catch(() => ({}));
          console.error('There was an error placing the order:', response.status, problem);
          alert(`Order not placed: ${problem.error || problem.message || 'something went wrong, please try again'}`);
        }
      } catch (error) {
        console.error('There was an error placing the order:', error);
        alert('Order not placed: no connection to the server. Please check the internet and try again.');
      } finally {
        setLoading(false); // Set loading to false after the request completes
        setIsSubmitting(false);
      }
    }
  };
  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setPaymentModalVisible(false);
    }
    else if (event.key === "Enter") {
      if (event.target.tagName !== 'INPUT' && event.target.tagName !== 'TEXTAREA') {
        handleCheckOut();
      }
    }
  };

  useEffect(() => {
    // Attach the event listener when the component mounts
    window.addEventListener("keydown", handleKeyDown);

    // Clean up the event listener when the component unmounts
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-12">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 p-5 w-full max-w-6xl">
        <div className="flex flex-col lg:flex-row gap-5">
          {/* Payment Details Section */}
          <div className="lg:w-5/12 text-sm bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Summary</h3>
            <table className="table-auto w-full">
              <tbody>
                <tr>
                  <td className="font-medium py-1">Total Amount:</td>
                  <td className="text-right">{finalAmount.toFixed(2)}TK</td>
                </tr>
                <tr>
                  <td className="font-medium py-1">Paid Amount:</td>
                  <td className="text-right">{totalAmount.toFixed(2)}TK</td>
                </tr>
                <tr>
                  <td className="font-medium py-1">Total Change:</td>
                  <td className="text-right">{change.toFixed(2)}TK</td>
                </tr>
              </tbody>
            </table>
          </div>
          {/* Payment Type Section */}
          <div className="lg:w-7/12 space-y-4">
            <div className="flex justify-between items-center mb-4 bg-slate-900 rounded-lg px-4">
              <h2 className="text-xl font-semibold py-3 m-0 text-white flex w-full justify-between">
                <span className="text-slate-300 font-normal">Total amount</span> <span className="tabular-nums">{finalAmount.toFixed(2)} TK</span>
              </h2>
            </div>
            <label className="input rounded-sm input-bordered flex items-center gap-2 my-3 h-10">
              <CiBarcode />
              <input
                type="text"
                className="grow"
                placeholder="Gift Card Code"
                value={giftCardCode}
                onChange={handleGiftCardInputChange} // Handle input changes
              />
              <button
                onClick={handleApplyGiftCard} // Handle applying the gift card
                className="btn btn-sm bg-success text-white"
              >
                Apply
              </button>
            </label>
            <div className='max-h-44 overflow-y-auto mt-3 w-full'>
              {payments?.map((payment) => (
                <div className="grid grid-cols-5 gap-4 mb-2" key={payment.id}>
                  {/* Payment Type */}
                  <div className="col-span-1">
                    <select
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
                      value={payment.accountType}
                      disabled = {payment.accountType == 'gift card'}
                      onChange={(e) => handleAccountTypeChange(payment.id, e.target.value)}
                    >
                      <option value="">Select Account Type</option>
                      {accounts.map((account) => (
                        <option key={account._id} value={account.accountType}>
                          {account.accountType.charAt(0).toUpperCase() + account.accountType.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Payment Option */}
                  <div className="col-span-1">
                    <select
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
                      value={payment.paymentOption}
                      disabled = {payment.accountType == 'gift card' || payment.accountType=='cash'}
                      onChange={(e) => handleInputChange(payment.id, 'paymentOption', e.target.value)}
                    >
                      <option  value="">Account option</option>
                      {payment?.paymentOptions?.map(option => (
                        <option key={option._id} value={option.paymentOption}>
                          {option.paymentOption}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Amount */}
                  <div className="col-span-1">
                    <input
                      type="text"
                      disabled
                      placeholder="accountNumber"
                      value={payment.accountNumber}
                      onChange={(e) => handleInputChange(payment.id, 'accountNumber', e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
                    />
                  </div>
                  <div className="col-span-1">
                    <input
                    disabled={payment.accountType=='gift card'}
                      type="number"
                      placeholder="Amount"
                      value={payment.amount}
                      onChange={(e) => handleInputChange(payment.id, 'amount', e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="col-span-1 flex items-center space-x-2">
                    <button aria-label="Add payment line" className="text-slate-700 hover:bg-slate-100 rounded-md p-2 cursor-pointer" onClick={addPaymentRow}>
                      <PiPlus />
                    </button>
                    {payments.length > 1 && (
                      <button
                        aria-label="Remove payment line" className="text-red-600 hover:bg-red-50 rounded-md p-2 cursor-pointer"
                        onClick={() => removePaymentRow(payment.id)}
                      >
                        <TbTrash />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-4">
              <label className="form-control w-full ">
                <div className="label">
                  <span className="label-text">Change:</span>
                </div>
                <input
                  type="text"
                  placeholder="Change"
                  value={change.toFixed(2)}
                  readOnly
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
                />
              </label>
              <input
                type="text"
                placeholder="Remark"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100"
              />
            </div>
            <div className="flex justify-between items-center mt-4 gap-3 border-t border-slate-200 pt-4">
              <button onClick={() => setPaymentModalVisible(false)} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100 w-full">
                Cancel [Esc]
              </button>
              <button
                className={`inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-green-600 text-white hover:bg-green-700 w-full font-semibold ${loading || isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={handleCheckOut}
                disabled={loading || isSubmitting} // Disable button when loading or submitting
              >
                {loading || isSubmitting ? 'Processing...' : 'Checkout'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
