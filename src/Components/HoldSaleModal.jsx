import { useState } from 'react';
import baseUrl from './services/baseUrl';

const HoldSaleModal = ({ isOpen, onClose, orderItems, userInfo, setOrders, setUserInfo, setOrderItems }) => {
    const [note, setNote] = useState('');

    if (!isOpen) return null;

    const handleHold = async () => {
        const userIdString = localStorage.getItem('userId');
        const userId = JSON.parse(userIdString);
        try {
            const response = await fetch(`${baseUrl}/api/showroomOrderHold`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ orderItems, userInfo, note , user:userId }),
            });

            if (response.ok) {
                const data = await response.json();
                setNote('')
                setUserInfo({
                    phone: '',
                    name: '',
                    address: ''
                })
                setOrders([])
                setOrderItems([])
                onClose();
            } else {
                console.error('Failed to create hold:', response.statusText);
            }
        } catch (error) {
            console.error('Error creating hold:', error);
        }
    };

    return (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-12">
            <div className="w-full rounded-xl bg-white shadow-xl border border-slate-200 max-w-md p-5">
                <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
                    <h2 className="text-base font-semibold text-slate-900 m-0">Hold Sale</h2>
                    <button type="button" aria-label="Close" onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-2 cursor-pointer">&times;</button>
                </div>
                <div className="mb-4">
                    <label htmlFor="note" className="block text-sm font-medium text-slate-700">
                        Note
                    </label>
                    <textarea
                        type="text"
                        id="note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={3} className="mt-1 p-3 rounded-lg border border-slate-300 w-full text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15"
                        placeholder="Note"
                    />
                </div>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 border border-slate-300 text-slate-700 hover:bg-slate-100">Cancel</button>
                    <button
                        onClick={handleHold}
                        className="inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 bg-slate-900 text-white hover:bg-slate-700"
                    >
                        Hold
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HoldSaleModal;
