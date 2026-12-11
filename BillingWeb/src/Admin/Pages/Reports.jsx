import React, { useState, useEffect } from "react";
import {
  FiSearch,
  FiUsers,
  FiDollarSign,
  FiBarChart2,
  FiLayers,
  FiTrendingUp,
} from "react-icons/fi";
import api from "../../api";
import { toast, Toaster } from "react-hot-toast";

const ReportPage = () => {
    const [tab, setTab] = useState("overview");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [reportData, setReportData] = useState({
        stats: { totalRevenue: 0, totalBilling: 0, totalCustomers: 0, totalCategories: 0 },
        sales: [],
        categories: [],
        customers: []
    });

    useEffect(() => {
        const fetchReport = async () => {
            setLoading(true);
            try {
                const res = await api.get("/reports/summary");
                setReportData(res.data);
            } catch (error) {
                console.error("Report Error:", error);
                toast.error("Failed to load analytics");
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, []);

    const { stats, sales, categories, customers } = reportData;

    const avgBillValue =
        Number(stats.totalBilling) > 0
            ? Number(stats.totalRevenue || 0) / Number(stats.totalBilling)
            : 0;

    const activeRows = (tab === "customers" ? customers : tab === "sales" ? sales : categories)
        .filter((item) => {
            const name = item.name || item.date || "";
            return name.toString().toLowerCase().includes(searchTerm.toLowerCase());
        });

    const statCards = [
        {
            label: "Revenue",
            value: loading
                ? "..."
                : `₹${parseFloat(stats.totalRevenue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            icon: <FiDollarSign size={18} />,
            accent: "from-[#D1225B] to-[#F25C27]",
            tint: "from-rose-500/[0.09] via-white/70 to-orange-400/[0.08]",
            iconShadow: "shadow-rose-500/30",
            badge: `Avg ₹${Math.round(avgBillValue).toLocaleString("en-IN")}`,
            subText: "Per bill",
        },
        {
            label: "Billing",
            value: loading ? "..." : stats.totalBilling,
            icon: <FiBarChart2 size={18} />,
            accent: "from-emerald-500 to-teal-500",
            tint: "from-emerald-500/[0.09] via-white/70 to-teal-400/[0.08]",
            iconShadow: "shadow-emerald-500/30",
            badge: `${sales.length} days`,
            subText: "Invoices count",
        },
        {
            label: "Customers",
            value: loading ? "..." : stats.totalCustomers,
            icon: <FiUsers size={18} />,
            accent: "from-blue-600 to-indigo-600",
            tint: "from-blue-500/[0.09] via-white/70 to-indigo-400/[0.08]",
            iconShadow: "shadow-blue-500/30",
            badge: `${customers.length} ranked`,
            subText: "Unique buyers",
        },
        {
            label: "Categories",
            value: loading ? "..." : stats.totalCategories,
            icon: <FiLayers size={18} />,
            accent: "from-amber-500 to-orange-500",
            tint: "from-amber-500/[0.09] via-white/70 to-orange-400/[0.08]",
            iconShadow: "shadow-amber-500/30",
            badge: `${categories.length} tracked`,
            subText: "Product groups",
        },
    ];

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 min-h-screen pb-20">
            <Toaster position="top-right" />

            {/* HEADER */}
            <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D1225B]">
                        Business Intelligence
                    </p>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                        Sales &amp; Performance Reports
                    </h1>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl glass-tile text-xs font-bold text-slate-700 self-start sm:self-auto">
                    <FiTrendingUp className="text-emerald-600" />
                    <span>Live Analytics</span>
                </div>
            </div>

            {/* STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((stat) => (
                    <div
                        key={stat.label}
                        className={`relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br ${stat.tint} backdrop-blur-2xl border border-white/90 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] group hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-between`}
                    >
                        <div className={`pointer-events-none absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br ${stat.accent} opacity-20 group-hover:opacity-30 blur-2xl transition-opacity`} />

                        <div className="relative z-10 flex items-start justify-between gap-3 mb-4">
                            <div className="space-y-1.5 min-w-0">
                                <div className={`w-7 h-1 rounded-full bg-gradient-to-r ${stat.accent}`} />
                                <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500 truncate">
                                    {stat.label}
                                </p>
                                <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums leading-none pt-0.5 truncate">
                                    {stat.value}
                                </p>
                            </div>
                            <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${stat.accent} text-white flex items-center justify-center shadow-lg ${stat.iconShadow} ring-2 ring-white/70 group-hover:scale-105 transition-transform shrink-0`}>
                                {stat.icon}
                            </div>
                        </div>

                        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/65 backdrop-blur-md border border-white/90 rounded-2xl px-3 py-2 text-[11px]">
                            <span className="font-extrabold px-2 py-0.5 rounded-full bg-slate-900/[0.05] text-slate-700">
                                {stat.badge}
                            </span>
                            <span className="text-slate-500 font-bold">
                                {stat.subText}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* CONTROLS */}
            <div className="glass-panel rounded-3xl p-4 md:p-5 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
                <div className="relative flex-1 w-full lg:max-w-md group">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#D1225B] transition-colors" />
                    <input
                        type="text"
                        placeholder={`Search ${tab === "overview" ? "reports" : tab}...`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white/75 border border-white rounded-2xl outline-none focus:bg-white focus:border-rose-300 transition-all text-xs font-bold text-slate-800 placeholder:text-slate-400"
                    />
                </div>

                <div className="inline-flex items-center gap-1.5 glass-tile p-1.5 rounded-2xl overflow-x-auto hide-scrollbar">
                    {[
                        { key: "overview", label: "Overview" },
                        { key: "customers", label: "Top Customers" },
                        { key: "sales", label: "Daily Sales" },
                        { key: "category", label: "Categories" },
                    ].map((t) => (
                        <button
                            type="button"
                            key={t.key}
                            onClick={() => setTab(t.key)}
                            className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${tab === t.key ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-md shadow-rose-500/20" : "text-slate-600 hover:text-slate-900 hover:bg-white/70"}`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* CONTENT */}
            <div className="glass-panel rounded-3xl overflow-hidden">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-24">
                        <div className="w-11 h-11 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin mb-4"></div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Compiling Data...</p>
                    </div>
                ) : (
                <div className="overflow-x-auto">
                    {tab === "overview" && (
                        <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                { label: "Total Revenue Generated", value: `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}`, hint: "Cumulative sales total" },
                                { label: "Total Billing Transactions", value: stats.totalBilling, hint: "Invoices completed" },
                                { label: "Unique Customer Base", value: stats.totalCustomers, hint: "Distinct customer contacts" },
                                { label: "Active Product Categories", value: stats.totalCategories, hint: "Catalog groups tracked" }
                            ].map((row, i) => (
                                <div key={i} className="glass-tile p-6 rounded-2xl flex items-center justify-between gap-4 hover:bg-white/85 transition-all">
                                    <div>
                                        <span className="text-xs font-black text-slate-500 uppercase tracking-wider block">{row.label}</span>
                                        <span className="text-[11px] font-semibold text-slate-400 mt-1 block">{row.hint}</span>
                                    </div>
                                    <span className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums shrink-0">{row.value}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {tab !== "overview" && (
                        <table className="w-full text-left">
                            <thead className="bg-white/55 border-b border-white/80">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">
                                        {tab === "customers" ? "Customer Profile" : tab === "sales" ? "Transaction Date" : "Category / Product Line"}
                                    </th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">
                                        {tab === "customers" ? "Transaction Count" : "Performance Metrics"}
                                    </th>
                                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em] text-right">
                                        Total Revenue
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-white/70">
                                {activeRows.map((item, i) => (
                                    <tr key={i} className="hover:bg-white/55 transition-colors group">
                                        <td className="px-6 py-5">
                                            <p className="font-black text-slate-900 text-sm">
                                                {tab === "sales" ? new Date(item.date).toLocaleDateString("en-IN", {
                                                    weekday: "short", year: "numeric", month: "short", day: "numeric"
                                                }) : (item.name || "N/A")}
                                            </p>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className="bg-emerald-500/10 text-emerald-700 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-200/70">
                                                {tab === "customers" ? `${item.billing} Invoices` : `${item.count || 0} Units Sold`}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <p className="font-black text-slate-900 tabular-nums">
                                                ₹{parseFloat(item.total || 0).toLocaleString("en-IN")}
                                            </p>
                                        </td>
                                    </tr>
                                ))}
                                {activeRows.length === 0 && (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-20 text-center">
                                            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                                                No matching records found for &ldquo;{searchTerm}&rdquo;
                                            </p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
                )}
            </div>
        </div>
    );
};

export default ReportPage;
