import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Table as TableIcon,
  LayoutGrid,
  Zap,
  Layers,
  ChevronRight,
  ChevronLeft,
  Eye,
} from "lucide-react";

export default function CategoryList() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("card"); // table | card
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get("/categories");
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error("Failed to sync category stream");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteCategory = async (id) => {
    if (
      !window.confirm("Acknowledge permanent removal of this category stream?")
    )
      return;

    try {
      await api.delete(`/categories/${id}`);
      toast.success("Stream archived successfully");
      setCategories((prev) =>
        Array.isArray(prev) ? prev.filter((c) => c.id !== id) : [],
      );
    } catch {
      toast.error("Process failed");
    }
  };

  const filtered = Array.isArray(categories)
    ? categories.filter(
        (c) =>
          c.name?.toLowerCase().includes(search.toLowerCase()) ||
          c.catId?.toLowerCase().includes(search.toLowerCase()),
      )
    : [];

  const totalPages = Math.ceil(filtered.length / pageSize);
  const currentData = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Reset to page 1 on search
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalSubcategories = Array.isArray(categories)
    ? categories.reduce((sum, c) => sum + (c.subcategories?.length || 0), 0)
    : 0;

  return (
    <div className="space-y-6 pb-20">
      {/* Header Area */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D1225B]">
            Catalog Structure
          </p>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            Product Categories
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex glass-tile p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${view === "table" ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              <TableIcon size={15} />
              <span className="hidden sm:inline">Table</span>
            </button>

            <button
              type="button"
              onClick={() => setView("card")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${view === "card" ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              <LayoutGrid size={15} />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate("/products/addcategory")}
            className="flex items-center gap-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-500/25 transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={16} /> New Category
          </button>
        </div>
      </div>

      {/* Control Matrix */}
      <div className="glass-panel rounded-3xl p-4 md:p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 w-full md:max-w-md group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#D1225B] transition-colors" size={17} />
          <input
            type="text"
            placeholder="Search categories by name or ID..."
            className="w-full pl-11 pr-4 py-3 bg-white/75 border border-white focus:border-rose-300 focus:bg-white transition-all rounded-2xl outline-none text-xs font-bold text-slate-800 placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="text-[11px] font-black text-slate-500 uppercase tracking-widest glass-tile px-4 py-2.5 rounded-2xl">
            Categories: <span className="text-slate-900 tabular-nums">{filtered.length}</span>
          </div>
          <div className="text-[11px] font-black text-slate-500 uppercase tracking-widest glass-tile px-4 py-2.5 rounded-2xl">
            Subcategories: <span className="text-[#D1225B] tabular-nums">{totalSubcategories}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-3xl flex flex-col items-center justify-center py-36 gap-5">
          <div className="w-12 h-12 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin" />
          <p className="text-slate-400 text-[10px] uppercase font-black tracking-[0.25em]">
            Synchronizing Categories...
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {view === "card" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {currentData.map((cat) => (
                <div
                  key={cat.id}
                  className="glass-panel rounded-3xl overflow-hidden group hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-14px_rgba(15,23,42,0.16)] transition-all duration-300 relative flex flex-col h-full"
                >
                  <div className="relative aspect-video m-2.5 rounded-2xl bg-white/80 border border-white overflow-hidden shrink-0">
                    <img
                      src={cat.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(cat.name)}&background=D1225B&color=fff&size=400`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      alt={cat.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-black tracking-widest text-[#D1225B] shadow-xs border border-white">
                      {cat.catId}
                    </div>

                    <div className="absolute top-2.5 right-2.5 bg-slate-900/75 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-black tracking-wider text-white">
                      {(cat.subcategories || []).length} Sub
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-1 flex flex-col flex-grow">
                    <div className="mb-3">
                      <h4 className="text-base font-black text-slate-900 tracking-tight group-hover:text-[#D1225B] transition-colors line-clamp-1">
                        {cat.name}
                      </h4>
                      <p className="text-xs font-medium text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {cat.description || "No description provided for this category."}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-auto pb-4">
                      {(cat.subcategories || []).slice(0, 3).map((sub, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-bold text-slate-700 bg-white/75 px-2.5 py-1 rounded-xl border border-white shadow-2xs"
                        >
                          {sub}
                        </span>
                      ))}
                      {(cat.subcategories || []).length > 3 && (
                        <span className="text-[10px] font-black text-[#D1225B] px-1.5 py-1">
                          +{(cat.subcategories || []).length - 3} more
                        </span>
                      )}
                      {(cat.subcategories || []).length === 0 && (
                        <span className="text-[10px] font-semibold text-slate-400 italic">
                          No subcategories
                        </span>
                      )}
                    </div>

                    <div className="bg-white/65 backdrop-blur-md border border-white/90 rounded-2xl px-2.5 py-1.5 flex items-center justify-between mt-auto">
                      <button
                        type="button"
                        onClick={() => navigate(`/products/category/edit/${cat.id}`)}
                        className="flex items-center gap-1.5 text-xs font-black text-slate-700 hover:text-[#D1225B] transition-colors px-3 py-1.5 rounded-xl hover:bg-white cursor-pointer"
                      >
                        <Pencil size={14} strokeWidth={2.5} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteCategory(cat.id)}
                        className="flex items-center gap-1.5 text-xs font-black text-slate-600 hover:text-rose-600 transition-colors px-3 py-1.5 rounded-xl hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 size={14} strokeWidth={2.5} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left font-bold">
                  <thead>
                    <tr className="bg-white/55 border-b border-white/80 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <th className="px-6 py-5">Category Detail</th>
                      <th className="px-6 py-5">Identity</th>
                      <th className="px-6 py-5">Subcategories</th>
                      <th className="px-6 py-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/70">
                    {currentData.map((cat) => (
                      <tr
                        key={cat.id}
                        className="group hover:bg-white/55 transition-colors"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white bg-white/80 shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                              <img
                                src={cat.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(cat.name)}&background=D1225B&color=fff`}
                                className="w-full h-full object-cover"
                                alt={cat.name}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-black text-slate-900 tracking-tight truncate max-w-[220px]">
                                {cat.name}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-500 mt-0.5 line-clamp-1 max-w-[240px]">
                                {cat.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className="text-xs font-black text-[#D1225B] bg-rose-500/10 px-3 py-1.5 rounded-xl border border-rose-200/60">
                            {cat.catId}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-wrap gap-1.5 max-w-[260px]">
                            {(cat.subcategories || [])
                              .slice(0, 3)
                              .map((sub, i) => (
                                <span
                                  key={i}
                                  className="text-[10px] font-bold text-slate-700 bg-white/80 px-2.5 py-1 rounded-xl border border-white"
                                >
                                  {sub}
                                </span>
                              ))}
                            {(cat.subcategories || []).length > 3 && (
                              <span className="text-[10px] font-black text-[#D1225B] px-1 py-1">
                                +{(cat.subcategories || []).length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/products/category/edit/${cat.id}`,
                                )
                              }
                              title="Edit Category"
                              className="w-9 h-9 rounded-xl glass-tile flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#D1225B] transition-all cursor-pointer"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCategory(cat.id)}
                              title="Delete Category"
                              className="w-9 h-9 rounded-xl glass-tile flex items-center justify-center text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 px-2">
              <div className="text-xs font-bold text-slate-500">
                Showing <span className="text-slate-900">{(currentPage - 1) * pageSize + 1}</span> to <span className="text-slate-900">{Math.min(currentPage * pageSize, filtered.length)}</span> of <span className="text-slate-900">{filtered.length}</span> results
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-10 h-10 rounded-xl glass-tile flex items-center justify-center text-slate-600 disabled:opacity-35 hover:bg-white hover:text-[#D1225B] transition-all font-bold cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      type="button"
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-10 h-10 rounded-xl border font-black text-xs transition-all cursor-pointer ${
                        currentPage === page
                          ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] border-white/40 text-white shadow-lg shadow-rose-500/25"
                          : "glass-tile text-slate-600 hover:bg-white"
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-10 h-10 rounded-xl glass-tile flex items-center justify-center text-slate-600 disabled:opacity-35 hover:bg-white hover:text-[#D1225B] transition-all font-bold cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}

          {filtered.length === 0 && !loading && (
            <div className="glass-panel py-32 flex flex-col items-center justify-center rounded-3xl text-slate-400">
              <Layers size={56} className="mb-5 opacity-25" />
              <h3 className="text-lg font-black uppercase tracking-widest text-slate-800">
                No Categories Found
              </h3>
              <p className="text-xs font-semibold mt-2 text-slate-500">
                You haven&apos;t set up any categories matching that search yet.
              </p>
              <button
                type="button"
                onClick={() => navigate("/products/addcategory")}
                className="mt-7 flex items-center gap-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-500/25 hover:brightness-110 transition-all cursor-pointer"
              >
                <Plus size={16} /> Add First Category
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
