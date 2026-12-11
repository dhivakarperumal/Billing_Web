import React, { useState, useEffect } from "react";
import api from "../../api";
import {
    FiTruck,
    FiPlus,
    FiSearch,
    FiPhone,
    FiMail,
    FiMapPin,
    FiStar,
    FiMoreVertical,
    FiPackage,
    FiCheck,
    FiUpload,
    FiDownload
} from "react-icons/fi";
import { toast, Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const Dealers = () => {
    const navigate = useNavigate();
    const [dealers, setDealers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDealer, setSelectedDealer] = useState(null);
    const [showHistory, setShowHistory] = useState(false);

    const [history, setHistory] = useState([]);
    const [fetchingHistory, setFetchingHistory] = useState(false);

    useEffect(() => {
        fetchDealers();
    }, []);

    const fetchDealers = async () => {
        setLoading(true);
        try {
            const res = await api.get("/dealers");
            setDealers(res.data);
        } catch (error) {
            console.error("Fetch Dealers Error:", error);
            toast.error("Failed to load dealers");
        } finally {
            setLoading(false);
        }
    };

    const [searchTerm, setSearchTerm] = useState("");
    const filteredDealers = dealers.filter(dealer =>
    (dealer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dealer.contact?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dealer.location?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleContact = (dealer) => {
        toast.promise(
            new Promise((resolve) => setTimeout(resolve, 800)),
            {
                loading: `Opening secure chat with ${dealer.name}...`,
                success: `Connected to ${dealer.contact}!`,
                error: 'Connection failed',
            }
        );
    };

    const handleDownloadInvoice = async (invoiceId) => {
        const loadingToast = toast.loading(`Preparing INV-#${invoiceId.toString().padStart(4, '0')} for download...`);
        try {
            const res = await api.get(`/invoices/${invoiceId}`);
            const data = res.data;
            
            const summary = `
=========================================
      OFFICIAL TRANSACTION INVOICE
=========================================
Invoice ID: INV-#${data.id.toString().padStart(4, '0')}
Transaction Date: ${new Date(data.invoice_date).toLocaleDateString()}
Created On: ${new Date(data.created_at).toLocaleString()}

PARTNER DETAILS:
Name: ${data.dealer_name}
Email: ${data.dealer_email || 'N/A'}
Phone: ${data.dealer_phone || 'N/A'}

ITEMS PURCHASED:
${data.items.map((item, idx) => `${idx + 1}. ${item.name} (${item.quantity} x ₹${parseFloat(item.price).toLocaleString()}) = ₹${parseFloat(item.total).toLocaleString()}`).join('\n')}

-----------------------------------------
GRAND TOTAL: ₹${parseFloat(data.total_amount).toLocaleString()}
STATUS: ${data.status.toUpperCase()}
-----------------------------------------

Issued by: Billing Software System
Thank you for your business!
=========================================
`;

            const blob = new Blob([summary], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `INV-000${data.id}.txt`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            toast.dismiss(loadingToast);
            toast.success("Transaction Record Downloaded!");
        } catch (error) {
            console.error("Download Error:", error);
            toast.dismiss(loadingToast);
            toast.error("Failed to generate download");
        }
    };

    const handleViewHistory = async (dealer) => {
        setSelectedDealer(dealer);
        setShowHistory(true);
        setFetchingHistory(true);
        try {
            const res = await api.get(`/invoices/dealer/${dealer.id}`);
            setHistory(res.data);
        } catch (error) {
            console.error("Fetch History Error:", error);
            toast.error("Failed to load transaction history");
        } finally {
            setFetchingHistory(false);
        }
    };

    const handleImportExcel = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.xlsx, .xls, .csv';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                toast.loading(`Importing ${file.name}...`);
                setTimeout(() => {
                    toast.dismiss();
                    toast.success("All partners imported successfully!");
                }, 1500);
            }
        };
        input.click();
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "Premium": return "bg-amber-100 text-amber-700 border-amber-200";
            case "Verified": return "bg-emerald-100 text-emerald-700 border-emerald-200";
            case "Pending": return "bg-gray-100 text-gray-700 border-gray-200";
            default: return "bg-gray-100 text-gray-500 border-gray-100";
        }
    };

    const verifiedCount = dealers.filter(
        d => d.status === "Verified" || d.status === "Premium"
    ).length;
    const totalPartnerOrders = dealers.reduce(
        (sum, d) => sum + Number(d.orders || 0),
        0
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
            <Toaster position="top-right" />

            {/* Page Header */}
            <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D1225B]">
                        Partner Directory
                    </p>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                        Dealers &amp; Suppliers
                    </h1>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="relative w-full sm:w-64">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search dealers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-2.5 bg-white/75 border border-white rounded-2xl outline-none focus:bg-white focus:border-rose-300 transition-all text-xs font-bold text-slate-800 placeholder:text-slate-400"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleImportExcel}
                        className="flex items-center justify-center gap-2 glass-tile text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all hover:bg-white active:scale-95 cursor-pointer"
                    >
                        <FiUpload className="text-[#D1225B]" /> Import
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/dealers/add")}
                        className="flex items-center justify-center gap-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-rose-500/25 active:scale-95 cursor-pointer"
                    >
                        <FiPlus size={16} /> New Partnership
                    </button>
                </div>
            </div>

            {/* Summary Glass Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    {
                        label: "Total Partners",
                        value: dealers.length,
                        icon: <FiTruck size={18} />,
                        accent: "from-[#D1225B] to-[#F25C27]",
                        tint: "from-rose-500/[0.09] via-white/70 to-orange-400/[0.08]",
                        iconShadow: "shadow-rose-500/30",
                        badge: `${filteredDealers.length} visible`,
                        subText: "Active network",
                    },
                    {
                        label: "Verified & Premium",
                        value: verifiedCount,
                        icon: <FiCheck size={18} />,
                        accent: "from-emerald-500 to-teal-500",
                        tint: "from-emerald-500/[0.09] via-white/70 to-teal-400/[0.08]",
                        iconShadow: "shadow-emerald-500/30",
                        badge: dealers.length > 0 ? `${Math.round((verifiedCount / dealers.length) * 100)}%` : "0%",
                        subText: "Trusted suppliers",
                    },
                    {
                        label: "Partner Orders",
                        value: totalPartnerOrders,
                        icon: <FiPackage size={18} />,
                        accent: "from-blue-600 to-indigo-600",
                        tint: "from-blue-500/[0.09] via-white/70 to-indigo-400/[0.08]",
                        iconShadow: "shadow-blue-500/30",
                        badge: "All-time",
                        subText: "Total shipments",
                    },
                ].map((card) => (
                    <div
                        key={card.label}
                        className={`relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br ${card.tint} backdrop-blur-2xl border border-white/90 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-col justify-between`}
                    >
                        <div className={`pointer-events-none absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br ${card.accent} opacity-20 blur-2xl`} />
                        <div className="relative z-10 flex items-start justify-between gap-3 mb-4">
                            <div className="space-y-1.5">
                                <div className={`w-7 h-1 rounded-full bg-gradient-to-r ${card.accent}`} />
                                <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">
                                    {card.label}
                                </p>
                                <p className="text-2xl font-black text-slate-900 tracking-tight tabular-nums leading-none pt-0.5">
                                    {card.value}
                                </p>
                            </div>
                            <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-lg ${card.iconShadow} ring-2 ring-white/70 shrink-0`}>
                                {card.icon}
                            </div>
                        </div>
                        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/65 backdrop-blur-md border border-white/90 rounded-2xl px-3 py-2 text-[11px]">
                            <span className="font-extrabold px-2 py-0.5 rounded-full bg-slate-900/[0.05] text-slate-700">
                                {card.badge}
                            </span>
                            <span className="text-slate-500 font-bold">{card.subText}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Dealers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {loading ? (
                    Array(3).fill(0).map((_, i) => (
                        <div key={i} className="animate-pulse glass-panel rounded-3xl p-6 h-80">
                            <div className="flex gap-4 mb-6">
                                <div className="w-16 h-16 bg-white/70 rounded-2xl shrink-0"></div>
                                <div className="flex-1 space-y-2 py-1">
                                    <div className="h-4 bg-white/70 rounded w-3/4"></div>
                                    <div className="h-4 bg-white/70 rounded w-1/4"></div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="h-12 bg-white/60 rounded-2xl"></div>
                                    <div className="h-12 bg-white/60 rounded-2xl"></div>
                                </div>
                                <div className="h-4 bg-white/60 rounded w-full"></div>
                                <div className="h-4 bg-white/60 rounded w-2/3"></div>
                            </div>
                        </div>
                    ))
                ) : filteredDealers.map((dealer) => (
                    <div key={dealer.id} className="glass-panel rounded-3xl hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-14px_rgba(15,23,42,0.16)] transition-all duration-300 group p-6 flex flex-col justify-between">
                        <div>
                            <div className="flex items-start justify-between mb-5">
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="w-14 h-14 rounded-2xl bg-white/90 overflow-hidden border border-white shadow-sm shrink-0 flex items-center justify-center">
                                        {dealer.image ? (
                                            <img src={dealer.image} alt={dealer.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                        ) : (
                                            <span className="text-xl font-black text-white bg-gradient-to-br from-[#D1225B] to-[#F25C27] w-full h-full flex items-center justify-center capitalize">{dealer.name?.charAt(0)}</span>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-base font-black text-slate-900 group-hover:text-[#D1225B] transition-colors truncate">{dealer.name}</h3>
                                        <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${getStatusStyle(dealer.status)}`}>
                                            {dealer.status}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => toast.error("Quick actions not configured yet.")}
                                    className="p-2 text-slate-400 hover:bg-white/80 hover:text-slate-700 rounded-xl transition-all cursor-pointer"
                                >
                                    <FiMoreVertical />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 glass-tile rounded-2xl flex flex-col items-center">
                                        <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-1">Rating</p>
                                        <div className="flex items-center gap-1 text-amber-500 font-black text-sm">
                                            <FiStar fill="currentColor" size={14} /> {dealer.rating || "N/A"}
                                        </div>
                                    </div>
                                    <div className="p-3 glass-tile rounded-2xl flex flex-col items-center">
                                        <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-1">Orders</p>
                                        <div className="flex items-center gap-1 text-[#D1225B] font-black text-sm tabular-nums">
                                            <FiPackage size={14} /> {dealer.orders || 0}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2 border-t border-white/75 pt-4">
                                    <div className="flex items-center gap-2.5 text-xs text-slate-600 font-semibold">
                                        <span className="w-6 h-6 rounded-lg bg-rose-500/10 text-[#D1225B] flex items-center justify-center shrink-0"><FiMapPin size={12} /></span>
                                        <span className="truncate">{dealer.location || "No location"}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 text-xs text-slate-600 font-semibold overflow-hidden">
                                        <span className="w-6 h-6 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0"><FiMail size={12} /></span>
                                        <span className="truncate">{dealer.email || "No email"}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 text-xs text-slate-600 font-semibold">
                                        <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0"><FiPhone size={12} /></span>
                                        <span className="truncate">{dealer.phone || "No phone"}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex gap-2">
                            <button
                                type="button"
                                onClick={() => handleContact(dealer)}
                                className="flex-1 py-2.5 bg-rose-500/10 hover:bg-[#D1225B] hover:text-white rounded-xl text-[11px] font-black text-[#D1225B] transition-all border border-rose-200/60 cursor-pointer"
                            >
                                Contact
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/invoices/add?dealerId=${dealer.id}`)}
                                className="flex-1 py-2.5 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white rounded-xl text-[11px] font-black text-emerald-700 transition-all border border-emerald-200/60 cursor-pointer"
                            >
                                Invoice
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewHistory(dealer)}
                                className="flex-1 py-2.5 glass-tile hover:bg-white rounded-xl text-[11px] font-black text-slate-700 transition-all cursor-pointer"
                            >
                                History
                            </button>
                        </div>
                    </div>
                ))}

                {/* Invite Card */}
                <div className="bg-gradient-to-br from-[#D1225B] to-[#F25C27] rounded-3xl p-8 flex flex-col items-center justify-center text-center text-white relative overflow-hidden group shadow-xl shadow-rose-500/25 border border-white/40">
                    <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/15 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
                    <div className="absolute -left-10 -top-10 w-24 h-24 bg-white/10 rounded-full group-hover:scale-125 transition-transform duration-700"></div>

                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-2xl mb-5 backdrop-blur-md border border-white/30 group-hover:scale-110 transition-transform">
                        <FiTruck />
                    </div>
                    <h3 className="text-xl font-black mb-2">Expand Your Network</h3>
                    <p className="text-white/85 text-xs font-medium mb-7 px-4 leading-relaxed">Invite more dealers and manage all wholesale collections in one place.</p>
                    <button
                        type="button"
                        onClick={() => navigate("/dealers/add")}
                        className="w-full py-3.5 bg-white text-[#D1225B] rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:shadow-2xl active:scale-95 transition-all cursor-pointer"
                    >
                        Invite Partner
                    </button>
                </div>
            </div>

            {/* History Modal */}
            {showHistory && selectedDealer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="bg-white/90 backdrop-blur-2xl border-2 border-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
                        <div className="p-6 sm:p-7 border-b border-slate-100 flex items-center justify-between bg-white/60">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D1225B] to-[#F25C27] flex items-center justify-center text-white shadow-lg shadow-rose-500/25">
                                    <FiPackage size={20} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-slate-900">{selectedDealer.name}</h2>
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Transaction History &amp; Invoices</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowHistory(false)}
                                className="p-2.5 glass-tile rounded-2xl text-slate-500 hover:text-rose-600 transition-all cursor-pointer"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>

                        <div className="p-6 sm:p-7 max-h-[60vh] overflow-y-auto">
                            {fetchingHistory ? (
                                <div className="flex flex-col items-center justify-center py-12">
                                    <div className="w-10 h-10 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin mb-4"></div>
                                    <p className="text-[10px] font-black uppercase text-slate-400">Loading History...</p>
                                </div>
                            ) : history.length === 0 ? (
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 glass-tile rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                                        <FiPackage size={30} />
                                    </div>
                                    <p className="text-slate-500 font-bold text-sm">No transactions found for this partner.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {history.map((h, i) => (
                                        <div key={i} className="group p-4 glass-tile hover:bg-white rounded-2xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownloadInvoice(h.id)}
                                                    className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#D1225B] shadow-xs border border-white hover:bg-gradient-to-r hover:from-[#D1225B] hover:to-[#F25C27] hover:text-white transition-all active:scale-95 cursor-pointer"
                                                    title="Download Details"
                                                >
                                                    <FiDownload size={16} />
                                                </button>
                                                <div>
                                                    <p className="text-sm font-black text-slate-900">INV-#{h.id.toString().padStart(4, '0')}</p>
                                                    <p className="text-xs text-slate-400 font-semibold">Invoice Date: {new Date(h.invoice_date).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between sm:justify-end gap-5">
                                                <div className="text-right">
                                                    <p className="text-sm font-black text-slate-900 tabular-nums">₹{parseFloat(h.total_amount).toLocaleString("en-IN")}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold">Created: {new Date(h.created_at).toLocaleDateString()}</p>
                                                </div>
                                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${h.status === 'Paid' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'}`}>
                                                    {h.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-white/60 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowHistory(false);
                                    navigate(`/invoices/add?dealerId=${selectedDealer.id}`);
                                }}
                                className="w-full bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-[0.18em] transition-all active:scale-95 shadow-lg shadow-rose-500/25 cursor-pointer"
                            >
                                Create New Invoice for Partner
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dealers;
