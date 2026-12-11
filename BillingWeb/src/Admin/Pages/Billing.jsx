import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
    FiDownload,
    FiFilter,
    FiSearch,
    FiCreditCard,
    FiFileText,
    FiTrendingUp,
    FiPlus,
    FiRefreshCw,
    FiCalendar,
    FiUser,
    FiPackage
} from "react-icons/fi";
import api from "../../api";
import { toast } from "react-hot-toast";

const Billing = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get("/orders");
            setOrders(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Fetch orders error:", error);
            toast.error("Failed to load orders");
        } finally {
            setLoading(false);
        }
    };

    const formatDateTime = (dateStr) => {
        if (!dateStr) return "—";
        try {
            const date = new Date(dateStr);
            return date.toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
            });
        } catch {
            return dateStr;
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "Paid": return "bg-emerald-100 text-emerald-700";
            case "Pending": return "bg-amber-100 text-amber-700";
            case "Overdue": return "bg-red-100 text-red-700";
            default: return "bg-gray-100 text-gray-700";
        }
    };

    const filteredOrders = orders.filter(order => {
        const s = searchTerm.toLowerCase();
        return (
            !s ||
            String(order.id).includes(s) ||
            (order.customer_name || "").toLowerCase().includes(s) ||
            (order.customer_phone || "").toLowerCase().includes(s) ||
            (order.status || "").toLowerCase().includes(s)
        );
    });

    // Summary stats
    const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);
    const totalItems = orders.reduce((sum, o) => {
        let items = [];
        try { items = typeof o.items === "string" ? JSON.parse(o.items) : (o.items || []); } catch { }
        return sum + items.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0);
    }, 0);
    const todayOrders = orders.filter(o => {
        if (!o.created_at) return false;
        const d = new Date(o.created_at);
        const today = new Date();
        return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    }).length;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Billing & Orders</h1>
                    <p className="text-sm text-gray-500 font-medium mt-1">Track all customer bills and transactions</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchOrders}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-100 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-all shadow-sm"
                    >
                        <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                    <Link
                        to="/admin/billing/create"
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-100"
                    >
                        <FiPlus /> Create New Bill
                    </Link>
                </div>
            </div>

            {/* Billing Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Total Revenue</p>
                        <h2 className="text-4xl font-black text-slate-800">₹{totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</h2>
                    </div>
                    <div className="mt-6 flex items-center gap-2 text-emerald-500 font-bold text-sm">
                        <FiTrendingUp /> {orders.length} total bills
                    </div>
                </div>
                <div className="bg-primary p-8 rounded-[2rem] shadow-xl shadow-blue-100 flex flex-col justify-between text-white">
                    <div>
                        <p className="text-sm font-bold opacity-70 uppercase tracking-widest mb-4">Today's Bills</p>
                        <h2 className="text-4xl font-black">{todayOrders}</h2>
                    </div>
                    <p className="mt-6 text-xs font-bold opacity-80 uppercase tracking-widest flex items-center gap-1"><FiCalendar size={12} /> Orders placed today</p>
                </div>
                <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Total Items Sold</p>
                        <h2 className="text-4xl font-black text-slate-800">{totalItems}</h2>
                    </div>
                    <div className="mt-6 flex items-center gap-2 text-indigo-500 font-bold text-sm">
                        <FiPackage size={14} /> Units across all orders
                    </div>
                </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h3 className="text-xl font-bold text-slate-800">All Orders</h3>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search by name, ID or phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-12 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:bg-white focus:border-primary transition-all text-sm w-full md:w-72"
                            />
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-24 gap-4">
                            <div className="w-10 h-10 border-4 border-blue-100 border-t-primary rounded-full animate-spin" />
                            <p className="text-xs font-black uppercase text-gray-300 tracking-widest">Loading Orders...</p>
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-24 gap-4 opacity-40">
                            <FiFileText size={40} className="text-gray-300" />
                            <p className="text-sm font-black uppercase text-gray-400 tracking-widest">{searchTerm ? "No matching orders" : "No orders yet"}</p>
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50">
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Order ID</th>
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Date & Time</th>
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Customer</th>
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Items</th>
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                                    <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {filteredOrders.map((order) => {
                                    let items = [];
                                    try { items = typeof order.items === "string" ? JSON.parse(order.items) : (order.items || []); } catch { }
                                    const itemCount = items.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0);

                                    return (
                                        <tr key={order.id} className="hover:bg-primary/5 transition-colors group">
                                            <td className="px-8 py-6 font-bold text-slate-800">
                                                <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-lg text-xs font-black">#{order.id}</span>
                                            </td>
                                            <td className="px-8 py-6 text-sm text-gray-500">
                                                <div className="flex items-center gap-1.5">
                                                    <FiCalendar size={12} className="text-gray-300" />
                                                    {formatDateTime(order.created_at)}
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <p className="font-bold text-slate-700 flex items-center gap-1.5">
                                                    <FiUser size={12} className="text-gray-300" />
                                                    {order.customer_name}
                                                </p>
                                                <p className="text-xs text-gray-400 mt-0.5">{order.customer_phone}</p>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg">
                                                    {itemCount} unit{itemCount !== 1 ? "s" : ""}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${getStatusStyle(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6 font-black text-slate-800 text-base">
                                                ₹{parseFloat(order.total_amount || 0).toFixed(2)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Billing;
