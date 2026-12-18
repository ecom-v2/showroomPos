import { useState, useEffect } from 'react';
import baseUrl from '../../Components/services/baseUrl';

const HoldList = ({ isOpen, onClose, setUserInfo, setOrderItems }) => {
    const [sales, setSales] = useState([]);

    // Fetch sales data when the modal is opened
    useEffect(() => {
        if (isOpen) {
            fetchSalesData();
        }
    }, [isOpen]);

    const fetchSalesData = async () => {
        const userIdString = localStorage.getItem('userId');
        if (!userIdString) {
            console.error('User ID not found in localStorage.');
            return;
        }

        let userId;
        try {
            userId = JSON.parse(userIdString);
        } catch (error) {
            console.error('Error parsing user ID from localStorage:', error);
            return;
        }

        try {
            const response = await fetch(`${baseUrl}/api/showroomOrderHold/user/${userId}`);
            if (response.ok) {
                const data = await response.json();
                setSales(data);
            } else {
                console.error('Failed to fetch sales data:', response.statusText);
            }
        } catch (error) {
            console.error('Error fetching sales data:', error);
        }
    };


    const handleRestore = async (sale) => {
        setOrderItems(sale.orderItems)
        setUserInfo({
            phone: sale.userInfo.phone,
            name: sale.userInfo.name,
            address: sale.userInfo.address,
        });
        handleDelete(sale._id);
        onClose();
    };

    const handleDelete = async (id) => {
        try {
            const response = await fetch(`${baseUrl}/api/showroomOrderHold/${id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                setSales(sales.filter((sale) => sale._id !== id));
            } else {
                console.error('Failed to delete sale:', response.statusText);
            }
        } catch (error) {
            console.error('Error deleting sale:', error);
        }
    };
    function formatDateTime(isoDateString) {
        const date = new Date(isoDateString);

        // Format the date and time with AM/PM
        const formattedDate = date.toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        });

        return formattedDate;
    }
    if (!isOpen) return null;

    return (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-12">
            <div className="w-full rounded-xl bg-white shadow-xl border border-slate-200 max-w-4xl p-5">
                <div>
                    <h2 className="text-base font-semibold text-slate-900 mb-3">Hold Sale List</h2>
                    <table className="table w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                <th className="py-2 px-2">SL.</th>
                                <th>Customer</th>
                                <th>Time</th>
                                <th>Note</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.length === 0 && (<tr><td colSpan={5} className="py-8 text-center text-slate-400">No held sales</td></tr>)}
                            {sales.map((sale, index) => (
                                <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="py-2">{index + 1}</td>
                                    <td>{sale?.userInfo?.name}</td>
                                    <td>{formatDateTime(sale?.createdAt)}</td>
                                    <td>{sale?.note}</td>
                                    <td className="flex gap-2 py-2">
                                        <button
                                            onClick={() => handleRestore(sale)}
                                            aria-label="Restore sale" className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 h-8 px-3 bg-green-600 text-white hover:bg-green-700"
                                        >
                                            Restore
                                        </button>
                                        <button
                                            onClick={() => handleDelete(sale._id)}
                                            aria-label="Delete sale" className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 h-8 px-3 border border-red-300 text-red-700 hover:bg-red-50"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <button
                        className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 mt-4 w-full border border-slate-300 text-slate-700 hover:bg-slate-100"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HoldList;
