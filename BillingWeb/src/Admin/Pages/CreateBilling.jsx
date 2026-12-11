import React, { useState, useEffect, useRef } from "react";
import {
    FiArrowLeft, FiPlus, FiTrash2, FiSave, FiUser, FiPackage,
    FiSearch, FiPhone, FiCheckCircle, FiMic, FiMaximize, FiLayers, FiCamera, FiX
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { toast } from "react-hot-toast";
import { Html5QrcodeScanner } from "html5-qrcode";
import { transliterateToTamil, transliterateTamilToLatin } from "../../utils/tamilPhonetic";
import { getTamilProductName } from "../../utils/tamilProductNames";

const CreateBilling = () => {
    const navigate = useNavigate();
    const barcodeInputRef = useRef(null);
    const [loading, setLoading] = useState(false);

    // Data States
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [productSearchTerm, setProductSearchTerm] = useState("");

    // UI States
    const [showVariantModal, setShowVariantModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [dropdownValue, setDropdownValue] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [voiceLang, setVoiceLang] = useState("ta-IN");
    const [isScannerFocused, setIsScannerFocused] = useState(true);
    const [showCameraScanner, setShowCameraScanner] = useState(false);
    const [viewMode, setViewMode] = useState("grid"); // grid or table
    const [selectMode, setSelectMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState([]);

    // Form State
    const [formData, setFormData] = useState({
        customer_name: "",
        customer_phone: "",
        items: [],
        total_amount: 0,
        status: "Paid"
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [productRes, categoryRes] = await Promise.all([
                    api.get("/products?limit=200"),
                    api.get("/categories")
                ]);

                const productsData = productRes.data;
                const productsArray = Array.isArray(productsData) ? productsData : (productsData.products || []);

                setProducts(productsArray);
                setCategories(categoryRes.data || []);
            } catch (error) {
                console.error("Error fetching data:", error);
                toast.error("Failed to load initial data");
            }
        };
        fetchData();

        // Scanner Focus Management
        const handleFocus = () => setIsScannerFocused(true);
        const handleBlur = () => setIsScannerFocused(false);
        const currentInput = barcodeInputRef.current;
        if (currentInput) {
            currentInput.addEventListener("focus", handleFocus);
            currentInput.addEventListener("blur", handleBlur);
            currentInput.focus();
        }
        return () => {
            if (currentInput) {
                currentInput.removeEventListener("focus", handleFocus);
                currentInput.removeEventListener("blur", handleBlur);
            }
        };
    }, []);

    // Global click listener to re-focus scanner
    useEffect(() => {
        const handleClick = (e) => {
            const tagName = e.target.tagName.toLowerCase();
            const ignoreTags = ["input", "textarea", "select", "button"];
            if (!ignoreTags.includes(tagName) && barcodeInputRef.current) {
                barcodeInputRef.current.focus();
            }
        };
        window.addEventListener("click", handleClick);
        return () => window.removeEventListener("click", handleClick);
    }, []);

    // Camera Scanner Logic
    useEffect(() => {
        if (showCameraScanner) {
            const scanner = new Html5QrcodeScanner("reader", {
                fps: 10,
                qrbox: { width: 250, height: 150 },
                aspectRatio: 1.0
            });
            scanner.render((decodedText) => {
                const product = products.find(p => p.product_code === decodedText);
                if (product) {
                    handleProductClick(product);
                    toast.success(`Scanned: ${product.name}`);
                    setShowCameraScanner(false);
                    scanner.clear();
                } else {
                    toast.error(`Product ${decodedText} not found`);
                }
            }, (error) => { });
            return () => { scanner.clear().catch(err => console.error("Scanner clear error", err)); };
        }
    }, [showCameraScanner, products]);

    const filteredProducts = (products || []).filter(p => {
        const matchCat = selectedCategory === "All" || p.category === selectedCategory;

        const rawSearch = productSearchTerm.trim();
        const normalizedSearch = rawSearch.toLowerCase().normalize('NFC');
        const containsTamil = /[\u0B80-\u0BFF]/.test(rawSearch);

        // If user typed Tamil chars, transliterate it into Latin for matching against English product names
        const searchLatin = containsTamil ? transliterateTamilToLatin(rawSearch) : normalizedSearch;

        // If user typed Latin chars, transliterate into Tamil to match Tamil product names
        const searchTamil = containsTamil ? rawSearch : transliterateToTamil(normalizedSearch);

        const productName = (p.name || "").toString().toLowerCase().normalize('NFC');
        const productCode = (p.product_code || "").toString().toLowerCase().normalize('NFC');
        
        // Use stored Tamil name from database if available, otherwise phonetically generate it
        const storedProductNameTamil = p.name_tamil ? (p.name_tamil || "").toString().toLowerCase().normalize('NFC') : "";
        const properProductNameTamil = getTamilProductName(p.name) || transliterateToTamil(productName);
        const productNameTamil = storedProductNameTamil || properProductNameTamil;

        const matchSearch =
            (rawSearch && (
                productName.includes(normalizedSearch) ||
                productName.includes(searchLatin) ||
                productNameTamil.includes(searchTamil) ||
                storedProductNameTamil.includes(searchTamil) ||
                productCode.includes(normalizedSearch) ||
                productCode.includes(searchLatin)
            ));

        return matchCat && (rawSearch ? matchSearch : true);
    });

    // Derived State for live search results
    const liveSearchResults = productSearchTerm.trim() !== "" ? filteredProducts.slice(0, 8) : [];

    // Speech Recognition
    const startVoiceSearch = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            toast.error("Voice search not supported in this browser");
            return;
        }
        const recognition = new SpeechRecognition();
        // Set language based on user selection (Tamil or English)
        recognition.lang = voiceLang;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.start();
        setIsListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setProductSearchTerm(transcript);
            setIsListening(false);
        };

        recognition.onerror = (event) => {
            setIsListening(false);
            if (event.error === 'not-allowed' || event.error === 'permission-denied') {
                toast.error('Please allow microphone access for voice search');
            } else {
                toast.error('Voice search failed, please try typing');
            }
        };
    };

    // Handlers
    const handleBarcodeScan = (e) => {
        if (e.key === 'Enter') {
            const code = e.target.value.trim();
            if (code) {
                const product = products.find(p => p.product_code === code);
                if (product) handleProductClick(product);
                else toast.error("Product not found");
                e.target.value = "";
            }
        }
    };

    const handleProductClick = (product) => {
        setSelectedProduct(product);
        if (product.variants && product.variants.length > 0) {
            setShowVariantModal(true);
        } else {
            addItemToBill(product, null);
        }
    };

    const addItemToBill = (product, variant) => {
        setFormData(prev => {
            const itemId = variant ? `${product.id}-${variant.quantity}-${variant.unit}` : product.id;
            
            // Duplicate prevention
            if (prev.items.find(item => item.id === itemId)) {
                toast.error("Item already added");
                return prev;
            }

            const price = variant ? parseFloat(vPrice(variant)) : parseFloat(product.offer_price || product.price || 0);
            const newItem = {
                id: itemId,
                product_id: product.id,
                name: variant ? `${product.name} (${variant.quantity} ${variant.unit})` : product.name,
                price: price,
                quantity: 1,
                total: price,
                variant_info: variant ? { weight: variant.quantity, unit: variant.unit } : null
            };

            const updatedItems = [...prev.items, newItem];
            const updatedTotal = updatedItems.reduce((sum, item) => sum + item.total, 0);

            return {
                ...prev,
                items: updatedItems,
                total_amount: updatedTotal
            };
        });
        setShowVariantModal(false);
    };

    const vPrice = (v) => v.sellingPrice || v.mrp || 0;

    const handleRemoveItem = (idx) => {
        const updatedItems = formData.items.filter((_, i) => i !== idx);
        updateTotal(updatedItems);
    };

    const handleQuantityChange = (idx, qty) => {
        const updatedItems = [...formData.items];
        updatedItems[idx].quantity = parseInt(qty) || 1;
        updatedItems[idx].total = updatedItems[idx].price * updatedItems[idx].quantity;
        updateTotal(updatedItems);
    };

    const updateTotal = (items) => {
        const total = items.reduce((sum, item) => sum + item.total, 0);
        setFormData(p => ({ ...p, items, total_amount: total }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.customer_name || !formData.customer_phone) return toast.error("Enter customer details");
        if (formData.items.length === 0) return toast.error("Add products to bill");
        setLoading(true);
        try {
            await api.post("/orders", formData);
            toast.success("Bill finalized!");
            setTimeout(() => navigate("/billing"), 1200);
        } catch (error) {
            toast.error("Failed to generate bill");
        } finally {
            setLoading(false);
        }
    };


    const toggleSelectItem = (product) => {
        setSelectedItems(prev => {
            const exists = prev.find(p => p.id === product.id);
            if (exists) return prev.filter(p => p.id !== product.id);
            return [...prev, product];
        });
    };

    const addSelectedToBill = () => {
        setFormData(prev => {
            const currentItems = [...prev.items];
            let addedCount = 0;

            selectedItems.forEach(p => {
                const variant = (p.variants && p.variants.length > 0) ? p.variants[0] : null;
                const itemId = variant ? `${p.id}-${variant.quantity}-${variant.unit}` : p.id;

                if (!currentItems.find(item => item.id === itemId)) {
                    const price = variant ? parseFloat(vPrice(variant)) : parseFloat(p.offer_price || p.price || 0);
                    const newItem = {
                        id: itemId,
                        product_id: p.id,
                        name: variant ? `${p.name} (${variant.quantity} ${variant.unit})` : p.name,
                        price: price,
                        quantity: 1,
                        total: price,
                        variant_info: variant ? { weight: variant.quantity, unit: variant.unit } : null
                    };
                    currentItems.push(newItem);
                    addedCount++;
                }
            });

            if (addedCount > 0) {
                toast.success(`Broadly added ${addedCount} items`);
                return {
                    ...prev,
                    items: currentItems,
                    total_amount: currentItems.reduce((sum, i) => sum + i.total, 0)
                };
            } else {
                toast.error("No new items were added (already in bill)");
                return prev;
            }
        });

        setSelectedItems([]);
        setSelectMode(false);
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

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20 min-h-screen">
            <input ref={barcodeInputRef} type="text" className="opacity-0 fixed pointer-events-none" onKeyDown={handleBarcodeScan} autoFocus />

            {/* Header */}
            <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="p-3 glass-tile rounded-2xl text-slate-600 hover:text-[#D1225B] hover:bg-white transition-all cursor-pointer"
                    >
                        <FiArrowLeft size={19} />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-[10px] text-[#D1225B] font-black uppercase tracking-[0.2em]">Quick Billing System</p>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${isScannerFocused ? 'bg-emerald-500/12 text-emerald-700' : 'bg-slate-200/70 text-slate-500'}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${isScannerFocused ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {isScannerFocused ? 'Scanner Ready' : 'Scanner Idle'}
                            </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">New Bill</h1>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative hidden md:block group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#D1225B] transition-colors">
                            <FiSearch size={14} />
                        </div>
                        <input
                            list="product-options"
                            placeholder="Quick Select Product..."
                            onChange={(e) => {
                                const p = products.find(prod => prod.name === e.target.value);
                                if (p) {
                                    if (selectMode) {
                                        toggleSelectItem(p);
                                    } else {
                                        handleProductClick(p);
                                    }
                                    e.target.value = "";
                                }
                            }}
                            className="pl-9 pr-4 py-2.5 bg-white/75 border border-white rounded-2xl text-[11px] font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-rose-300 transition-all outline-none w-52"
                        />
                        <datalist id="product-options">
                            {products.map(p => <option key={p.id} value={p.name} />)}
                        </datalist>
                    </div>

                    <div className="relative hidden xl:block">
                        <select
                            value={dropdownValue}
                            onChange={(e) => {
                                const productId = e.target.value;
                                setDropdownValue(productId);

                                const p = products.find(prod => String(prod.id) === String(productId));
                                if (p) {
                                    if (selectMode) {
                                        toggleSelectItem(p);
                                    } else {
                                        handleProductClick(p);
                                    }
                                    setDropdownValue("");
                                }
                            }}
                            className="pl-3.5 pr-8 py-2.5 glass-tile rounded-2xl text-[11px] font-bold text-slate-700 focus:bg-white transition-all outline-none w-48 cursor-pointer"
                        >
                            <option value="" disabled>
                                Browse Product List...
                            </option>

                            {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowCameraScanner(true)}
                        className="px-4 py-2.5 glass-tile rounded-2xl text-[#D1225B] hover:bg-white transition-all flex items-center gap-2 cursor-pointer"
                    >
                        <FiCamera size={17} /> <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Scan Barcode</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Product & Cart Area */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Customer Glass Card */}
                    <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-[11px] font-black text-slate-600 uppercase tracking-[0.18em] flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl glass-tile flex items-center justify-center text-[#D1225B]"><FiUser size={14} /></span>
                                Customer Details
                            </h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="relative">
                                <FiUser size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Customer Name"
                                    value={formData.customer_name}
                                    onChange={(e) => setFormData(p => ({ ...p, customer_name: e.target.value }))}
                                    className="w-full pl-10 pr-4 py-3.5 bg-white/75 rounded-2xl focus:bg-white border border-white focus:border-rose-300 outline-none transition-all text-sm font-bold text-slate-800 placeholder:text-slate-400"
                                />
                            </div>
                            <div className="relative">
                                <FiPhone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Phone Number"
                                    value={formData.customer_phone}
                                    onChange={(e) => setFormData(p => ({ ...p, customer_phone: e.target.value }))}
                                    className="w-full pl-10 pr-4 py-3.5 bg-white/75 rounded-2xl focus:bg-white border border-white focus:border-rose-300 outline-none transition-all text-sm font-bold text-slate-800 placeholder:text-slate-400"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Products Browser Glass Card */}
                    <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4">
                        <div className="flex flex-wrap justify-between items-center gap-3">
                            <h3 className="flex items-center gap-2 text-[11px] font-black text-slate-600 uppercase tracking-[0.18em]">
                                <span className="w-7 h-7 rounded-xl glass-tile flex items-center justify-center text-[#D1225B]"><FiPackage size={14} /></span>
                                Products ({filteredProducts.length})
                            </h3>

                            <div className="flex items-center gap-2">
                                {/* View Mode */}
                                <div className="hidden sm:inline-flex glass-tile p-1 rounded-xl gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode("grid")}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                            viewMode === "grid"
                                                ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                                                : "text-slate-500 hover:text-slate-800"
                                        }`}
                                    >
                                        Grid
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode("table")}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                            viewMode === "table"
                                                ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                                                : "text-slate-500 hover:text-slate-800"
                                        }`}
                                    >
                                        Table
                                    </button>
                                </div>

                                {/* Select Mode */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectMode(!selectMode);
                                        if (selectMode) setSelectedItems([]);
                                    }}
                                    className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                        selectMode
                                            ? "bg-slate-900 text-white shadow-md"
                                            : "glass-tile text-slate-600 hover:bg-white"
                                    }`}
                                >
                                    {selectMode ? "Cancel Selection" : "Select Multiple"}
                                </button>

                                {/* Add Selected */}
                                {selectMode && selectedItems.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={addSelectedToBill}
                                        className="px-3.5 py-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md cursor-pointer"
                                    >
                                        Add {selectedItems.length}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Category Filter Pills */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
                            <button
                                type="button"
                                onClick={() => setSelectedCategory("All")}
                                className={`px-3.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap transition-all cursor-pointer ${
                                    selectedCategory === "All"
                                        ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                                        : "glass-tile text-slate-600 hover:bg-white"
                                }`}
                            >
                                All
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id || cat.name}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat.name)}
                                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                                        selectedCategory === cat.name
                                            ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                                            : "glass-tile text-slate-600 hover:bg-white"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        {/* Search + Voice */}
                        <div className="flex flex-col sm:flex-row gap-2.5 relative">
                            <div className="relative flex-1">
                                <FiSearch size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search product name, Tamil name, or code..."
                                    value={productSearchTerm}
                                    onChange={(e) => setProductSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-white/75 rounded-2xl focus:bg-white border border-white focus:border-rose-300 transition-all text-sm outline-none font-bold text-slate-800 placeholder:text-slate-400"
                                />

                                {/* Live Search Dropdown */}
                                {liveSearchResults.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl border border-white rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest px-2">Quick Select</p>
                                        </div>
                                        <div className="max-h-60 overflow-y-auto">
                                            {liveSearchResults.map(p => (
                                                <button
                                                    type="button"
                                                    key={p.id}
                                                    onClick={() => {
                                                        if (selectMode) {
                                                            toggleSelectItem(p);
                                                        } else {
                                                            handleProductClick(p);
                                                            setProductSearchTerm("");
                                                        }
                                                    }}
                                                    className={`w-full px-4 py-3 flex items-center justify-between hover:bg-rose-50/60 transition-colors border-b border-slate-100/70 last:border-0 group text-left cursor-pointer ${selectMode && selectedItems.find(si => si.id === p.id) ? 'bg-rose-50/70' : ''}`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center p-1 overflow-hidden border border-slate-100 shrink-0">
                                                            <img src={getProductImage(p)} alt={p.name} className="w-full h-full object-contain" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#D1225B] transition-colors truncate uppercase">{p.name}</p>
                                                            <p className="text-[10px] font-black text-slate-400"># {p.product_code}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0 ml-3">
                                                        <p className="text-sm font-black text-slate-900 tabular-nums">₹{parseFloat(p.offer_price || p.price || 0)}</p>
                                                        <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">{p.total_stock} Units</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <select
                                    value={voiceLang}
                                    onChange={(e) => setVoiceLang(e.target.value)}
                                    className="glass-tile rounded-2xl text-xs font-bold text-slate-700 px-3 py-3 focus:outline-none cursor-pointer"
                                >
                                    <option value="ta-IN">தமிழ்</option>
                                    <option value="en-US">English</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={startVoiceSearch}
                                    className={`p-3 rounded-2xl transition-all cursor-pointer ${isListening ? 'bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-500/30' : 'glass-tile text-[#D1225B] hover:bg-white'}`}
                                    title={`Voice search (${voiceLang === 'ta-IN' ? 'Tamil' : 'English'})`}
                                >
                                    <FiMic size={18} />
                                </button>
                            </div>
                        </div>

                        {viewMode === "grid" ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                                {filteredProducts.slice(0, 12).map(p => {
                                    const isSelected = selectMode && selectedItems.find(si => si.id === p.id);
                                    return (
                                        <button
                                            type="button"
                                            key={p.id}
                                            onClick={() => selectMode ? toggleSelectItem(p) : handleProductClick(p)}
                                            className={`p-3 rounded-2xl text-left transition-all border group relative cursor-pointer ${
                                                isSelected
                                                    ? 'bg-rose-50/90 border-rose-300 shadow-md'
                                                    : 'glass-tile hover:bg-white/95 hover:-translate-y-0.5 hover:shadow-md'
                                            }`}
                                        >
                                            {selectMode && (
                                                <div className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-[#D1225B] border-[#D1225B]' : 'bg-white border-slate-300'}`}>
                                                    {isSelected && <FiCheckCircle className="text-white" size={12} />}
                                                </div>
                                            )}
                                            <div className="aspect-square bg-white/85 rounded-xl mb-2.5 overflow-hidden flex items-center justify-center p-2 border border-white">
                                                <img
                                                    src={getProductImage(p)}
                                                    alt={p.name}
                                                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                                                />
                                            </div>
                                            <p className="text-[11px] font-black text-slate-800 line-clamp-1 uppercase">{p.name}</p>
                                            <div className="flex items-center justify-between mt-1">
                                                <p className="text-xs font-black text-[#D1225B] tabular-nums">₹{parseFloat(p.offer_price || p.price || 0)}</p>
                                                <span className="text-[9px] font-bold text-slate-400">{p.total_stock ?? 0} qty</span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="overflow-hidden glass-tile rounded-2xl">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-white/60 border-b border-white/80">
                                        <tr>
                                            <th className="px-4 py-3 font-black uppercase text-slate-500">Name</th>
                                            <th className="px-4 py-3 font-black uppercase text-slate-500">Price</th>
                                            <th className="px-4 py-3 font-black uppercase text-slate-500">Stock</th>
                                            <th className="px-4 py-3"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/70 text-slate-700">
                                        {filteredProducts.slice(0, 15).map(p => (
                                            <tr
                                                key={p.id}
                                                onClick={() => selectMode && toggleSelectItem(p)}
                                                className={`hover:bg-white/65 group transition-colors cursor-pointer ${selectMode && selectedItems.find(si => si.id === p.id) ? 'bg-rose-50/70' : ''}`}
                                            >
                                                <td className="px-4 py-3 font-bold flex items-center gap-3 uppercase">
                                                    {selectMode && (
                                                        <div className={`w-4 h-4 rounded border transition-all ${selectedItems.find(si => si.id === p.id) ? 'bg-[#D1225B] border-[#D1225B] flex items-center justify-center' : 'bg-white border-slate-300'}`}>
                                                            {selectedItems.find(si => si.id === p.id) && <FiCheckCircle className="text-white" size={10} />}
                                                        </div>
                                                    )}
                                                    {p.name}
                                                </td>
                                                <td className="px-4 py-3 font-black tabular-nums">₹{parseFloat(p.offer_price || p.price || 0)}</td>
                                                <td className="px-4 py-3 text-slate-500 font-bold">{p.total_stock} Units</td>
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleProductClick(p);
                                                        }}
                                                        className="p-2 glass-tile rounded-xl text-[#D1225B] group-hover:bg-gradient-to-r group-hover:from-[#D1225B] group-hover:to-[#F25C27] group-hover:text-white transition-all cursor-pointer"
                                                    >
                                                        <FiPlus size={13} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Bill Items Glass Table */}
                    <div className="glass-panel p-5 sm:p-6 rounded-3xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-600 flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl glass-tile flex items-center justify-center text-[#D1225B]"><FiLayers size={14} /></span>
                                Bill Items
                            </h3>
                            <span className="px-3 py-1 rounded-full glass-tile text-[10px] font-black text-slate-600">
                                {formData.items.length} Line Items
                            </span>
                        </div>
                        <div className="overflow-x-auto min-h-[240px] glass-tile rounded-2xl">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-white/60 text-slate-500 border-b border-white/80 uppercase font-black tracking-widest">
                                    <tr>
                                        <th className="px-4 py-3.5">Product</th>
                                        <th className="px-4 py-3.5">Price</th>
                                        <th className="px-4 py-3.5 w-20">Qty</th>
                                        <th className="px-4 py-3.5 text-right">Total</th>
                                        <th className="px-4 py-3.5 text-center"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/70">
                                    <tr className="bg-white/45">
                                        <td colSpan={5} className="px-4 py-2.5">
                                            <input
                                                type="text"
                                                placeholder="Easy Add: Type Product Name or Code and press Enter..."
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        const v = e.target.value.trim();
                                                        const search = v.toLowerCase();
                                                        const tamilSearch = transliterateToTamil(search);
                                                        const p = products.find(prod => {
                                                            const name = (prod.name || '').toLowerCase();
                                                            const code = (prod.product_code || '').toLowerCase();
                                                            return name.includes(search) || name.includes(tamilSearch) || code === search;
                                                        });
                                                        if (p) {
                                                            handleProductClick(p);
                                                            e.target.value = "";
                                                        } else {
                                                            toast.error("Product not found");
                                                        }
                                                    }
                                                }}
                                                className="w-full bg-transparent border-none outline-none text-[#D1225B] placeholder:text-slate-400 font-bold text-xs"
                                            />
                                        </td>
                                    </tr>
                                    {formData.items.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-16 text-center text-slate-400 font-black uppercase tracking-widest text-[10px]">
                                                No Items Added Yet
                                            </td>
                                        </tr>
                                    ) : formData.items.map((item, i) => (
                                        <tr key={item.id} className="hover:bg-white/60 transition-colors">
                                            <td className="px-4 py-3.5">
                                                <p className="font-bold text-slate-900 leading-none">{item.name}</p>
                                                {item.variant_info && (
                                                    <p className="text-[9px] text-[#D1225B] font-bold uppercase mt-1">
                                                        Variant: {item.variant_info.weight}{item.variant_info.unit}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-600 font-bold tabular-nums">₹{item.price}</td>
                                            <td className="px-4 py-3.5">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={item.quantity}
                                                    onChange={(e) => handleQuantityChange(i, e.target.value)}
                                                    className="w-14 bg-white/90 border border-white rounded-xl px-2 text-center py-1.5 outline-none font-black text-slate-900 shadow-2xs"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-black text-slate-900 tabular-nums">₹{item.total}</td>
                                            <td className="px-4 py-3.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveItem(i)}
                                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                                                >
                                                    <FiTrash2 size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Sidebar Summary */}
                <div className="lg:col-span-4">
                    <div className="glass-panel p-6 sm:p-7 rounded-3xl sticky top-24 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-white/80">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-800">Bill Summary</h3>
                            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                                {formData.status}
                            </span>
                        </div>

                        <div className="space-y-3.5">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                                <span>Subtotal</span>
                                <span className="text-slate-900 font-black tabular-nums">₹{formData.total_amount}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                                <span>Total Quantity</span>
                                <span className="text-slate-900 font-black tabular-nums">{formData.items.reduce((s, i) => s + i.quantity, 0)}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-emerald-600">
                                <span>Tax (0%)</span>
                                <span className="font-black">₹0</span>
                            </div>
                        </div>

                        <div className="rounded-2xl p-5 bg-gradient-to-br from-rose-500/[0.08] via-white/80 to-orange-400/[0.08] border border-white text-center shadow-inner">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D1225B] mb-1">Grand Total</p>
                            <h2 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight tabular-nums">
                                ₹{formData.total_amount.toLocaleString("en-IN")}
                            </h2>
                        </div>

                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={loading || formData.items.length === 0}
                            className="w-full bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-rose-500/25 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <FiCheckCircle size={19} /> <span>Finish Bill</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* MODALS */}
            {showVariantModal && selectedProduct && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4">
                    <div className="bg-white/90 backdrop-blur-2xl rounded-3xl border-2 border-white w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white/60">
                            <div>
                                <h3 className="font-black text-slate-900 text-base">Select Variant</h3>
                                <p className="text-[10px] text-[#D1225B] font-black tracking-widest uppercase mt-0.5">{selectedProduct.name}</p>
                            </div>
                            <button type="button" onClick={() => setShowVariantModal(false)} className="glass-tile p-2 rounded-xl text-slate-500 hover:text-rose-600 cursor-pointer"><FiX size={18} /></button>
                        </div>
                        <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
                            {selectedProduct.variants?.map((v, i) => (
                                <button
                                    type="button"
                                    key={i}
                                    onClick={() => addItemToBill(selectedProduct, v)}
                                    className="w-full p-4 glass-tile rounded-2xl flex justify-between items-center hover:bg-white hover:border-rose-200 transition-all cursor-pointer"
                                >
                                    <div className="text-left">
                                        <p className="font-black text-slate-800 text-sm">{v.quantity} {v.unit}</p>
                                        <p className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">Stock: {v.stock}</p>
                                    </div>
                                    <p className="font-black text-[#D1225B] text-base tabular-nums">₹{v.sellingPrice || v.mrp}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {showCameraScanner && (
                <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
                    <div className="bg-white/95 backdrop-blur-2xl rounded-3xl border-2 border-white w-full max-w-lg overflow-hidden relative shadow-2xl">
                        <div className="p-5 bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white flex justify-between items-center">
                            <div>
                                <h3 className="font-black text-base">Camera Scanner</h3>
                                <p className="text-[10px] uppercase tracking-[0.2em] opacity-85">Focus on product barcode</p>
                            </div>
                            <button type="button" onClick={() => setShowCameraScanner(false)} className="bg-white/20 hover:bg-white/30 p-2 rounded-xl cursor-pointer"><FiX /></button>
                        </div>
                        <div className="p-4 bg-slate-100/70">
                            <div id="reader" className="w-full aspect-[4/3] rounded-2xl overflow-hidden border-4 border-white shadow-inner bg-black"></div>
                        </div>
                        <div className="p-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Ensure good lighting and hold steady</div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreateBilling;
