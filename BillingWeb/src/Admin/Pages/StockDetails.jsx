import React, { useState, useEffect } from "react";
import { useAdmin } from "../../PrivateRouter/AdminContext";
import api from "../../api";
import { toast, Toaster } from "react-hot-toast";
import {
    FiBox, FiAlertCircle, FiTrendingDown, FiPackage, FiFilter, 
    FiSearch, FiSave, FiPlus, FiX, FiArrowLeft, FiActivity, FiRefreshCw
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";

const StockDetails = () => {
    const navigate = useNavigate();
    const { stockCache, setStockCached } = useAdmin();

    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const currentCacheKey = JSON.stringify({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm
    });
    
    const pageData = stockCache[currentCacheKey];
    const [products, setProducts] = useState(pageData?.products || []);
    const [loading, setLoading] = useState(!pageData);
    const [isSyncing, setIsSyncing] = useState(false);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pagination, setPagination] = useState(pageData?.pagination || { total: 0, totalPages: 1 });
    const [stats, setStats] = useState(pageData?.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 });
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [updatedVariants, setUpdatedVariants] = useState([]);
    const [manualTotalStock, setManualTotalStock] = useState("0");
    const [isUpdating, setIsUpdating] = useState(false);
    const [fetchingDetail, setFetchingDetail] = useState(false);

    const fetchProducts = async () => {
        const params = {
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm
        };
        const cacheKey = JSON.stringify(params);
        if (!stockCache[cacheKey]) setLoading(true);

        try {
            const response = await api.get("/products", { params });
            const data = response.data;
            let finalData = {};

            if (Array.isArray(data)) {
                finalData = { 
                    products: data, 
                    pagination: { total: data.length, totalPages: 1 }, 
                    stats: { total: data.length, active: 0, lowStock: 0, outOfStock: 0 }
                };
            } else {
                finalData = {
                    products: Array.isArray(data.products) ? data.products : [],
                    pagination: data.pagination || { total: 0, totalPages: 1 },
                    stats: data.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 }
                };
            }
            setProducts(finalData.products);
            setPagination(finalData.pagination);
            setStats(finalData.stats);
            setStockCached(prev => ({ ...prev, [cacheKey]: finalData }));
        } catch (error) {
            console.error("Error fetching products:", error);
            setProducts([]);
        } finally {
            setLoading(false);
            setIsSyncing(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, [currentPage, searchTerm]);

    const handleSync = () => {
        setIsSyncing(true);
        fetchProducts();
    };

    const getStockLevel = (product) => {
        return product.total_stock ?? product.stock ?? 0;
    };

    const getProductImage = (product) => {
        try {
            let imgUrl = null;
            const images = typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []);
            if (Array.isArray(images) && images.length > 0) imgUrl = images[0];

            if (!imgUrl) return `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || 'P')}&background=random`;
            if (imgUrl.startsWith('http') || imgUrl.startsWith('data:')) return imgUrl;

            const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
            const cleanPath = imgUrl.startsWith('/') ? imgUrl : `/${imgUrl}`;
            return `${backendUrl}${cleanPath}`;
        } catch (e) {
            return `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || 'P')}&background=random`;
        }
    };

    const deriveStatus = (stock) => {
        if (stock <= 0) return "Out of Stock";
        if (stock < 10) return "Low Stock";
        return "In Stock";
    };

    const totalInventoryValue = products.reduce((acc, p) => {
        const stock = getStockLevel(p);
        const price = parseFloat(p.offer_price || p.price || 0);
        return acc + (stock * price);
    }, 0);

    const openUpdateModal = async (product) => {
        setIsModalOpen(true);
        setSelectedProduct(product);
        setUpdatedVariants(Array.isArray(product.variants) ? product.variants : []);
        setManualTotalStock(product.total_stock?.toString() || "0");
        setFetchingDetail(true);

        try {
            const res = await api.get(`/products/${product.id}`);
            const fullP = res.data;
            let vars = [];
            if (fullP.variants) {
                vars = typeof fullP.variants === 'string' ? JSON.parse(fullP.variants) : fullP.variants;
            }
            setSelectedProduct(fullP);
            setUpdatedVariants(Array.isArray(vars) ? vars : []);
            setManualTotalStock(fullP.total_stock?.toString() || "0");
        } catch (e) {
            console.error("Failed to fetch full product details", e);
            toast.error("Failed to fetch detailed stock data");
        } finally {
            setFetchingDetail(false);
        }
    };

    const handleVariantStockChange = (vIndex, size, value) => {
        const newVars = [...updatedVariants];
        if (!newVars[vIndex].sizesStock) newVars[vIndex].sizesStock = {};
        newVars[vIndex].sizesStock[size] = parseInt(value) || 0;
        setUpdatedVariants(newVars);
    };

    const handleSaveStock = async () => {
        if (!selectedProduct) return;
        setIsUpdating(true);
        try {
            let newTotalStock = 0;
            const vars = Array.isArray(updatedVariants) ? updatedVariants : [];
            const hasVariantsWithSizes = vars.some(v => v.sizesStock && Object.keys(v.sizesStock).length > 0);

            if (hasVariantsWithSizes) {
                vars.forEach(v => {
                    Object.values(v.sizesStock || {}).forEach(qty => {
                        newTotalStock += parseInt(qty) || 0;
                    });
                });
            } else {
                newTotalStock = parseInt(manualTotalStock) || 0;
            }

            const status = deriveStatus(newTotalStock);

            const payload = {
                ...selectedProduct,
                total_stock: newTotalStock.toString(),
                status: status,
                variants: vars
            };

            await api.put(`/products/${selectedProduct.id}`, payload);
            toast.success("Stock updated successfully");
            fetchProducts();
            setIsModalOpen(false);
        } catch (error) {
            toast.error("Failed to update stock");
        } finally {
            setIsUpdating(false);
        }
    };

    const healthyCount = Math.max(0, (stats.total || 0) - (stats.lowStock || 0) - (stats.outOfStock || 0));

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20 min-h-screen">
            <Toaster position="top-right" />

            {/* Header */}
            <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="p-3 glass-tile rounded-2xl text-slate-600 hover:text-[#D1225B] hover:bg-white transition-all cursor-pointer"
                    >
                        <FiArrowLeft size={19} />
                    </button>
                    <div>
                        <p className="text-[10px] text-[#D1225B] font-black uppercase tracking-[0.2em]">
                            Real-time Stock Management
                        </p>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                            Inventory Status
                        </h1>
                    </div>
                </div>
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleSync}
                        title="Sync Stock"
                        className={`p-3 glass-tile rounded-2xl text-[#D1225B] hover:bg-white transition-all flex items-center gap-2 cursor-pointer ${isSyncing ? 'animate-spin' : ''}`}
                    >
                        <FiRefreshCw size={18} />
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/products/stock/add')}
                        className="flex items-center gap-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-500/25 transition-all active:scale-95 cursor-pointer"
                    >
                        <FiPlus size={16} /> <span>New Stock Entry</span>
                    </button>
                </div>
            </div>

            {/* Quick Stats Glass Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    {
                        label: "Total Value",
                        value: `₹${totalInventoryValue.toLocaleString("en-IN")}`,
                        icon: <FiActivity size={20} />,
                        accent: "from-[#D1225B] to-[#F25C27]",
                        tint: "from-rose-500/[0.09] via-white/70 to-orange-400/[0.08]",
                        iconShadow: "shadow-rose-500/30",
                        badge: `${products.length} loaded`,
                        subText: "Page stock value",
                    },
                    {
                        label: "Healthy Items",
                        value: `${healthyCount} items`,
                        icon: <FiPackage size={20} />,
                        accent: "from-emerald-500 to-teal-500",
                        tint: "from-emerald-500/[0.09] via-white/70 to-teal-400/[0.08]",
                        iconShadow: "shadow-emerald-500/30",
                        badge: stats.total > 0 ? `${Math.round((healthyCount / stats.total) * 100)}%` : "0%",
                        subText: "Well stocked",
                    },
                    {
                        label: "Low Stock",
                        value: `${stats.lowStock} items`,
                        icon: <FiAlertCircle size={20} />,
                        accent: "from-amber-500 to-orange-500",
                        tint: "from-amber-500/[0.09] via-white/70 to-orange-400/[0.08]",
                        iconShadow: "shadow-amber-500/30",
                        badge: "Below 10 units",
                        subText: "Needs restock",
                    },
                    {
                        label: "Out Of Stock",
                        value: `${stats.outOfStock} items`,
                        icon: <FiTrendingDown size={20} />,
                        accent: "from-rose-600 to-red-500",
                        tint: "from-red-500/[0.09] via-white/70 to-rose-400/[0.08]",
                        iconShadow: "shadow-red-500/30",
                        badge: "0 units",
                        subText: "Urgent refill",
                    },
                ].map((card) => (
                    <div
                        key={card.label}
                        className={`relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br ${card.tint} backdrop-blur-2xl border border-white/90 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] group hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-between`}
                    >
                        <div className={`pointer-events-none absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br ${card.accent} opacity-20 group-hover:opacity-30 blur-2xl transition-opacity`} />

                        <div className="relative z-10 flex items-start justify-between gap-3 mb-4">
                            <div className="space-y-1.5 min-w-0">
                                <div className={`w-7 h-1 rounded-full bg-gradient-to-r ${card.accent}`} />
                                <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500 truncate">
                                    {card.label}
                                </p>
                                <p className="text-2xl font-black text-slate-900 tracking-tight tabular-nums leading-none pt-0.5">
                                    {card.value}
                                </p>
                            </div>
                            <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-lg ${card.iconShadow} ring-2 ring-white/70 group-hover:scale-105 transition-transform shrink-0`}>
                                {card.icon}
                            </div>
                        </div>

                        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/65 backdrop-blur-md border border-white/90 rounded-2xl px-3 py-2 text-[11px]">
                            <span className="font-extrabold px-2 py-0.5 rounded-full bg-slate-900/[0.05] text-slate-700">
                                {card.badge}
                            </span>
                            <span className="text-slate-500 font-bold">
                                {card.subText}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Table */}
            <div className="glass-panel rounded-3xl overflow-hidden text-slate-800">
                <div className="p-5 sm:p-6 border-b border-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/35">
                    <h3 className="text-xs font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl glass-tile flex items-center justify-center text-[#D1225B]">
                            <FiBox />
                        </span>
                        Stock Listing
                    </h3>
                    <div className="relative w-full sm:w-72 group">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#D1225B] transition-colors" />
                        <input
                            type="text"
                            placeholder="Filter by name or code..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-white/75 border border-white focus:border-rose-300 rounded-2xl outline-none focus:bg-white transition-all text-xs font-bold text-slate-800 placeholder:text-slate-400"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto min-h-[380px]">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-36">
                            <div className="w-11 h-11 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin mb-4"></div>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest animate-pulse">Fetching inventory details...</p>
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead className="bg-white/55 border-b border-white/80 text-slate-500 text-[10px] font-black uppercase tracking-[0.18em] leading-none">
                                <tr>
                                    <th className="px-6 py-5">Product Details</th>
                                    <th className="px-6 py-5">Category</th>
                                    <th className="px-6 py-5">Inventory Depth</th>
                                    <th className="px-6 py-5">Status</th>
                                    <th className="px-6 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/70">
                                {products.length > 0 ? (
                                    products.map((item) => {
                                        const stock = getStockLevel(item);
                                        const status = deriveStatus(stock);
                                        const minStock = 10;

                                        return (
                                            <tr key={item.id} className="hover:bg-white/55 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 rounded-2xl bg-white/85 border border-white overflow-hidden shrink-0 shadow-xs p-1">
                                                            <img
                                                                src={getProductImage(item)}
                                                                alt={item.name}
                                                                className="w-full h-full object-contain"
                                                            />
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-slate-900 text-xs sm:text-[13px] uppercase tracking-tight">{item.name}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-widest flex items-center gap-2">
                                                                <span className="bg-white/80 border border-white px-2 py-0.5 rounded-lg text-[#D1225B]"># {item.product_code || item.id}</span>
                                                                {item.brand && <span>{item.brand}</span>}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-[10px] font-black uppercase text-slate-600 glass-tile px-3 py-1.5 rounded-xl">
                                                        {item.category || "General"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="w-full max-w-[140px] space-y-2">
                                                        <div className="flex items-center justify-between text-xs font-black tabular-nums">
                                                            <span className={stock <= 0 ? 'text-rose-600' : stock < minStock ? 'text-amber-600' : 'text-emerald-600'}>{stock} Units</span>
                                                        </div>
                                                        <div className="w-full h-2 bg-white/80 border border-white rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full transition-all duration-700 rounded-full ${stock <= 0 ? 'bg-rose-500' : stock < minStock ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                                                style={{ width: `${Math.min((stock / 100) * 100, 100)}%` }}
                                                            ></div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest inline-flex items-center gap-2 border ${
                                                        status === "Out of Stock" ? 'bg-rose-500/10 text-rose-600 border-rose-200/70' :
                                                        status === "Low Stock" ? 'bg-amber-500/10 text-amber-700 border-amber-200/70' :
                                                        'bg-emerald-500/10 text-emerald-700 border-emerald-200/70'
                                                    }`}>
                                                        <div className={`w-1.5 h-1.5 rounded-full ${
                                                            status === "Out of Stock" ? 'bg-rose-500' :
                                                            status === "Low Stock" ? 'bg-amber-500' :
                                                            'bg-emerald-500'
                                                        }`}></div>
                                                        {status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => openUpdateModal(item)}
                                                        title="Update Stock"
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 glass-tile text-[#D1225B] rounded-2xl hover:bg-gradient-to-r hover:from-[#D1225B] hover:to-[#F25C27] hover:text-white transition-all text-[10px] font-black uppercase tracking-wider cursor-pointer"
                                                    >
                                                        <FiActivity size={14} />
                                                        <span className="hidden sm:inline">Update</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-8 py-28 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="w-16 h-16 glass-tile text-slate-300 rounded-full flex items-center justify-center text-3xl"><FiBox /></div>
                                                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">No matching stock found</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="p-5 sm:p-6 bg-white/45 border-t border-white/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-700">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            Page {currentPage} of {pagination.totalPages} <span className="mx-2">|</span> {pagination.total} Total Records
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 rounded-xl glass-tile text-[10px] font-black uppercase tracking-widest hover:text-[#D1225B] disabled:opacity-35 transition-all cursor-pointer"
                            >
                                Prev
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => (
                                <button
                                    type="button"
                                    key={i + 1}
                                    onClick={() => setCurrentPage(i + 1)}
                                    className={`w-9 h-9 rounded-xl text-[11px] font-black transition-all cursor-pointer ${currentPage === i + 1 ? 'bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-md shadow-rose-500/25' : 'glass-tile text-slate-600 hover:bg-white'}`}
                                >
                                    {i + 1}
                                </button>
                            )).slice(0, 5)}
                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.totalPages))}
                                disabled={currentPage === pagination.totalPages}
                                className="px-4 py-2 rounded-xl glass-tile text-[10px] font-black uppercase tracking-widest hover:text-[#D1225B] disabled:opacity-35 transition-all cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Modal Update */}
            {isModalOpen && selectedProduct && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4 animate-in fade-in duration-300">
                    <div className="bg-white/90 backdrop-blur-2xl rounded-3xl w-full max-w-lg shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200 text-slate-800 border-2 border-white">
                        <div className="p-6 sm:p-7 border-b border-slate-100 flex justify-between items-center bg-white/60">
                            <div>
                                <h3 className="font-black text-slate-900 text-lg uppercase tracking-tight">Update Inventory</h3>
                                <p className="text-[10px] text-[#D1225B] font-black tracking-widest uppercase mt-1">{selectedProduct.name}</p>
                            </div>
                            <button type="button" onClick={() => setIsModalOpen(false)} className="glass-tile p-2.5 rounded-2xl text-slate-500 hover:text-rose-600 transition-colors cursor-pointer">
                                <FiX size={20} />
                            </button>
                        </div>

                        <div className="p-6 sm:p-7 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                            {fetchingDetail ? (
                                <div className="py-20 flex flex-col items-center justify-center gap-3">
                                    <div className="w-8 h-8 border-4 border-rose-100 border-t-[#D1225B] rounded-full animate-spin"></div>
                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Loading Configuration...</p>
                                </div>
                            ) : (
                                <>
                                    {updatedVariants.length > 0 && updatedVariants.some(v => v.sizesStock) ? (
                                        <div className="space-y-5">
                                            {updatedVariants.map((variant, vIndex) => (
                                                <div key={vIndex} className="glass-tile p-5 rounded-3xl">
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <div className="w-6 h-6 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: variant.color }}></div>
                                                        <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest">{variant.colorName || 'Option Shade'}</span>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-3.5">
                                                        {variant.sizesStock && Object.entries(variant.sizesStock).map(([size, currentQty]) => (
                                                            <div key={size} className="bg-white/85 p-3.5 rounded-2xl border border-white focus-within:border-rose-300 transition-all shadow-xs">
                                                                <div className="flex justify-between items-center mb-1">
                                                                    <label className="text-[9px] font-black text-slate-400 uppercase">{size}</label>
                                                                    <span className="text-[8px] font-black text-[#D1225B]">Stock: {currentQty}</span>
                                                                </div>
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    value={variant.sizesStock?.[size] ?? 0}
                                                                    onChange={(e) => handleVariantStockChange(vIndex, size, e.target.value)}
                                                                    className="w-full text-lg font-black text-slate-900 outline-none bg-transparent"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-7 rounded-3xl text-white shadow-lg">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Manual Total Stock</label>
                                            <div className="flex items-center gap-4">
                                                <FiBox className="text-3xl text-[#F25C27]" />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={manualTotalStock}
                                                    onChange={(e) => setManualTotalStock(e.target.value)}
                                                    className="bg-transparent text-4xl font-black text-white w-full outline-none tabular-nums"
                                                    autoFocus
                                                />
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-white/60 flex gap-3">
                            <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3.5 rounded-2xl glass-tile text-[11px] font-black uppercase text-slate-500 hover:text-slate-800 transition-colors cursor-pointer">Discard</button>
                            <button
                                type="button"
                                onClick={handleSaveStock}
                                disabled={isUpdating || fetchingDetail}
                                className="flex-[2] bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-[0.18em] shadow-lg shadow-rose-500/25 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isUpdating ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div> : <><FiSave /> Save Changes</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockDetails;
