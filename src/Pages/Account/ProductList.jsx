import React, { useEffect, useState } from "react";
import axios from "axios";
import RequestModal from "./RequestModal";
import { IoNotificationsCircle } from "react-icons/io5";
import InvestorWithdrawModal from "./InvestorWithdrawModal";
import ExpenseModal from "./ExpenseModal";
import baseUrl from "../../Components/services/baseUrl";

const ProductList = () => {
  document.title = "Estarch | Account";
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(10)
  const [count, setCount] = useState(1)
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)

  const [showModal, setShowModal] = useState(false);
  const [showInvestorModal, setShowInvestorModal] = useState(false);
  const [showMyRequestModal, setShowMyRequestModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [myExpenses, setMyExpenses] = useState([]);
  const loadMyExpenses = async () => {
    try {
      const res = await fetch(`${baseUrl}/api/expenses/expenses?limit=10`);
      if (res.ok) { const j = await res.json(); setMyExpenses(Array.isArray(j) ? j : []); }
    } catch { /* non-critical */ }
  };
  useEffect(() => { loadMyExpenses(); }, []);
  const [myTransaction, setMyTransaction] = useState([])
  const [investingCalculation, setInvestingCalculation] = useState(null)
  const [account, setAccount] = useState({})



  const handleModalOpen = () => setShowModal(true);
  const handleModalClose = () => setShowModal(false);

  const handleInvestorModalOpen = () => setShowInvestorModal(true);
  const handleInvestorModalClose = () => setShowInvestorModal(false);
  const handleMyRequestModalOpen = () => setShowMyRequestModal(true); // Function to show modal
  const handleMyRequestModalClose = () => setShowMyRequestModal(false);

  // new
  const [accountInfo, setAccountInfo] = useState(null)
  const [moneyRequests, setMoneyRequests] = useState([])
  const [myRequests, setRequests] = useState([])


  const fetchMyRequest = async () => {
    try {
      const userId = (() => { try { return JSON.parse(localStorage.getItem('userId')); } catch { return null; } })();

      // Check if userId exists and is valid
      if (!userId) {
        throw new Error("Invalid or missing userId.");
      }

      // Try to fetch notifications
      const response = await axios.get(`${baseUrl}/api/payment/user-payment-options/${userId}`);

      // Set the response data in state
      setAccount(response.data);

    } catch (error) {
      // Handle errors here
      if (error.response) {
        // If the server responded with a status other than 2xx
        console.error("Server Error:", error.response.data);
      } else if (error.request) {
        // If the request was made but no response was received
        console.error("Network Error: No response received.");
      } else if (error.message === "Invalid or missing userId.") {
        // If userId is invalid or missing in localStorage
        console.error("Error:", error.message);
      } else {
        // Other unknown errors
        console.error("Error:", error.message);
      }
    }
  };

  const fetchIncomingRequest = async () => {
    try {
      const userId = (() => { try { return JSON.parse(localStorage.getItem('userId')); } catch { return null; } })();

      // Check if userId exists and is valid
      if (!userId) {
        throw new Error("Invalid or missing userId.");
      }

      // Try to fetch notifications
      const response = await axios.get(`${baseUrl}/api/transaction/get-notification/${userId}`);

      // Set the response data in state
      setMoneyRequests(response.data);

    } catch (error) {
      // Handle errors here
      if (error.response) {
        // If the server responded with a status other than 2xx
        console.error("Server Error:", error.response.data);
      } else if (error.request) {
        // If the request was made but no response was received
        console.error("Network Error: No response received.");
      } else if (error.message === "Invalid or missing userId.") {
        // If userId is invalid or missing in localStorage
        console.error("Error:", error.message);
      } else {
        // Other unknown errors
        console.error("Error:", error.message);
      }
    }
  };

  const fetchAccountInfo = () => {
    axios.get(`${baseUrl}/api/account/main-account`)
      .then(res => {
        setAccountInfo(res.data)
      })
      .catch(error => {
        console.error('Error fetching account info:', error);
      });
  }


  const fetchMyAllTransaction = async () => {
    try {
      const userId = (() => { try { return JSON.parse(localStorage.getItem('userId')); } catch { return null; } })();

      // Check if userId exists and is valid
      if (!userId) {
        throw new Error("Invalid or missing userId.");
      }
      // Try to fetch notifications
      const response = await axios.get(`${baseUrl}/api/transaction/get-my-transaction/${userId}?page=${currentPage}&size=${limit}&search=${search}`);

      // Set the response data in state
      setMyTransaction(response.data.transactions);
      setCount(response.data.totalTransaction)
      setCurrentPage(response.data.currentPage)
      setTotalPages(response.data.totalPages)
      setLoading(false)

    } catch (error) {
      // Handle errors here
      if (error.response) {
        // If the server responded with a status other than 2xx
        console.error("Server Error:", error.response.data);
      } else if (error.request) {
        // If the request was made but no response was received
        console.error("Network Error: No response received.");
      } else if (error.message === "Invalid or missing userId.") {
        // If userId is invalid or missing in localStorage
        console.error("Error:", error.message);
      } else {
        // Other unknown errors
        console.error("Error:", error.message);
      }
    }
  };

  const fetchInvestingCalculation = () => {
    axios.get(`${baseUrl}/api/account/calculate-invested-balance`)
      .then(res => {
        setInvestingCalculation(res.data)
      })
      .catch(error => {
        console.error('Error fetching investing calculation:', error);
      });
  }

  useEffect(() => {
    fetchIncomingRequest();
    fetchMyRequest();
    fetchAccountInfo()
    fetchMyAllTransaction()
    fetchInvestingCalculation();
  }, [currentPage, limit, showInvestorModal])


  const pageRange = 2;

  const getPageNumbers = () => {
    const pageNumbers = [];
    const startPage = Math.max(1, currentPage - pageRange);
    const endPage = Math.min(totalPages, currentPage + pageRange);

    if (startPage > 1) {
      pageNumbers.push(1);
      if (startPage > 2) pageNumbers.push('...');
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pageNumbers.push('...');
      pageNumbers.push(totalPages);
    }

    return pageNumbers;
  };


  const onPageChange = (page) => {
    const clampedPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(clampedPage);
  };

  
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Handle card click event
  const handleCardClick = (account) => {
    setSelectedAccount(account); // Set the selected account details
    setIsModalOpen(true); // Open the modal
  };

  // Handle modal close
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedAccount(null);
  };
  function transformPayments(payments) {
    return payments.map(payment => {
      return {
        paymentOption: payment.paymentOption || payment.accountType,
        amount: payment.amount
      };
    });
  }
  const fmtTx = (iso) => new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "2-digit", hour: "numeric", minute: "2-digit", hour12: true });
  const statusOf = (t) => (t.isDecline ? "declined" : t.isApprove ? "accepted" : "pending");
  const STATUS_STYLE = {
    accepted: "bg-green-100 text-green-800",
    declined: "bg-red-100 text-red-800",
    pending: "bg-amber-100 text-amber-800",
  };

  return (
    <React.Fragment>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold m-0">Account</h1>
            <p className="text-sm text-slate-500 m-0">Showroom balances, withdrawals and expenses</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleInvestorModalOpen} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-slate-900 text-white hover:bg-slate-700">Withdraw</button>
            <button type="button" onClick={() => setShowExpenseModal(true)} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100">Add expense</button>
            <button type="button" onClick={handleMyRequestModalOpen} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100">
              My pending requests
              <span className="ml-1 rounded-full bg-amber-100 text-amber-800 px-2 text-xs">{myRequests.length}</span>
            </button>
            <button type="button" onClick={handleModalOpen} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer border border-slate-300 text-slate-700 hover:bg-slate-100">
              Incoming requests
              <span className="ml-1 rounded-full bg-slate-100 text-slate-700 px-2 text-xs">{moneyRequests.length}</span>
            </button>
          </div>
        </div>

        {/* Balance */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
          <div className="card bg-neutral text-neutral-content p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-300 m-0">Total balance</h2>
            <p className="text-3xl font-semibold tabular-nums mt-2 mb-0">৳ {Number(account.totalAmount || 0).toLocaleString()}</p>
          </div>
          <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-3">
            {(account?.accountDetails || []).map((acc, index) => (
              <button
                type="button"
                key={index}
                onClick={() => handleCardClick(acc)}
                className="card bg-base-100 border border-base-300 p-4 text-left hover:border-slate-500 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 m-0">{acc.accountType}</h2>
                <p className="text-2xl font-semibold tabular-nums mt-1 mb-0">৳ {Number(acc.totalAmount || 0).toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1 mb-0">View breakdown</p>
              </button>
            ))}
            {!(account?.accountDetails || []).length && (
              <div className="card bg-base-100 border border-base-300 p-4 text-sm text-slate-400 col-span-full">No account balances yet</div>
            )}
          </div>
        </div>


        {/* My expenses */}
        <section className="card bg-base-100 border border-base-300 overflow-hidden">
          <div className="px-5 py-4 border-b border-base-300"><h3 className="text-base font-semibold m-0">My expenses</h3><p className="text-xs text-slate-500 m-0">Leaves your cash once the accountant approves it</p></div>
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead><tr className="text-xs uppercase text-slate-500 bg-slate-50"><th>Date</th><th>For</th><th>Details</th><th className="text-end">Amount</th><th>Status</th></tr></thead>
              <tbody>
                {myExpenses.length === 0 && <tr><td colSpan={5} className="text-center text-slate-400 py-8">No expenses yet</td></tr>}
                {myExpenses.map((x) => (
                  <tr key={x._id || x.id}>
                    <td className="whitespace-nowrap text-xs">{new Date(x.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</td>
                    <td className="font-medium text-slate-900">{x.expenseType}</td>
                    <td className="text-sm text-slate-600">{x.details}</td>
                    <td className="text-end tabular-nums font-semibold">{Number(x.amount).toLocaleString()} ৳</td>
                    <td><span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${x.isApprove ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{x.isApprove ? "Approved" : "Pending"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Transactions */}
        <section className="card bg-base-100 border border-base-300">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-base-300">
            <h3 className="text-base font-semibold m-0">Transactions</h3>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                Show
                <select value={limit} onChange={(e) => { setLimit(e.target.value); setCurrentPage(1); }} className="select select-bordered select-sm">
                  {[10, 20, 50, 100, 150].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <input
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                type="search"
                aria-label="Search transaction ID"
                className="input input-bordered input-sm w-60"
                placeholder="Search transaction ID"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr className="text-xs uppercase text-slate-500 bg-slate-50">
                  <th>#</th><th>Transaction</th><th>Type</th><th>Account</th><th>Payment option</th>
                  <th>Sender</th><th>Receiver</th><th className="text-end">Amount</th><th>Date</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myTransaction.length === 0 && (
                  <tr><td colSpan={10} className="text-center text-slate-400 py-12">No transactions found</td></tr>
                )}
                {myTransaction.map((t, index) => (
                  <tr key={t._id || t.tId || index} className="hover">
                    <td className="text-slate-400">{(currentPage - 1) * Number(limit) + index + 1}</td>
                    <td className="whitespace-nowrap font-mono text-xs">{t.tId}</td>
                    <td className="capitalize">{t.type}</td>
                    <td className="capitalize">{t.accountType}</td>
                    <td className="text-xs">
                      {transformPayments(t?.payments).map((payment, i) => (
                        <div key={i} className="whitespace-nowrap">{payment.paymentOption} <span className="text-slate-500">· {payment.amount} ৳</span></div>
                      ))}
                    </td>
                    <td>{t?.senderId?.fullName}</td>
                    <td>{t?.receiverId?.fullName}</td>
                    <td className="text-end font-semibold tabular-nums whitespace-nowrap">{Number(t?.amount || 0).toLocaleString()} ৳</td>
                    <td className="whitespace-nowrap text-xs">{fmtTx(t.createdAt)}</td>
                    <td>
                      <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[statusOf(t)]}`}>{statusOf(t)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-base-300 text-sm">
            <span className="text-slate-500">Page {currentPage} of {totalPages}</span>
            <div className="join">
              <button type="button" className="join-item btn btn-sm" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}>Prev</button>
              {getPageNumbers().map((pageNumber, index) =>
                pageNumber === '...' ? (
                  <span key={index} className="join-item btn btn-sm btn-disabled">…</span>
                ) : (
                  <button
                    type="button"
                    key={index}
                    onClick={() => onPageChange(pageNumber)}
                    aria-current={pageNumber === currentPage ? "page" : undefined}
                    className={`join-item btn btn-sm ${pageNumber === currentPage ? "btn-primary" : ""}`}
                  >
                    {pageNumber}
                  </button>
                )
              )}
              <button type="button" className="join-item btn btn-sm" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages}>Next</button>
            </div>
          </div>
        </section>
      </div>

      <ExpenseModal show={showExpenseModal} handleClose={() => setShowExpenseModal(false)} onCreated={loadMyExpenses} />
      <RequestModal fetchAccountInfo={fetchAccountInfo} fetchIncomingRequest={fetchIncomingRequest} show={showModal} handleClose={handleModalClose} moneyRequests={moneyRequests} />
      <InvestorWithdrawModal fetchIncomingRequest={fetchIncomingRequest} fetchMyRequest={fetchMyRequest} show={showInvestorModal} handleClose={handleInvestorModalClose} />

      {isModalOpen && selectedAccount && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) handleCloseModal(); }}>
          <div className="w-full max-w-sm rounded-xl bg-white shadow-xl border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-900 capitalize mb-3">{selectedAccount?.accountType} breakdown</h2>
            <ul className="divide-y divide-slate-100 m-0 p-0 list-none">
              {(selectedAccount?.payments || []).map((payment, index) => (
                <li key={index} className="flex justify-between py-2 text-sm">
                  <span>{payment.paymentOption}</span>
                  <span className="font-medium tabular-nums">৳ {Number(payment.amount || 0).toLocaleString()}</span>
                </li>
              ))}
              {!(selectedAccount?.payments || []).length && <li className="py-4 text-sm text-slate-400 text-center">No payment lines</li>}
            </ul>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={handleCloseModal} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100">Close</button>
            </div>
          </div>
        </div>
      )}
    </React.Fragment>
  );
};

export default ProductList;
