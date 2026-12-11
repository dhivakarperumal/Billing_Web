import React, { useState, useEffect } from "react";
import api from "../../api";
import {
    FiSearch,
    FiFilter,
    FiUserPlus,
    FiMoreVertical,
    FiMail,
    FiPhone,
    FiCalendar,
    FiUserX,
    FiX,
    FiEdit2
} from "react-icons/fi";
import { toast, Toaster } from "react-hot-toast";


const Users = ({ initialTab = "All" }) => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTab, setSelectedTab] = useState(initialTab);
    const [selectedRole, setSelectedRole] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Update tab when initialTab prop changes
    useEffect(() => {
        setSelectedTab(initialTab);
    }, [initialTab]);

    // ---- Modal State for Registering/Editing User ----
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editUserId, setEditUserId] = useState(null);
    const [formData, setFormData] = useState({
        username: "",
        name: "",
        email: "",
        phone: "",
        role: "user",
        password: ""
    });
    const [submitLoading, setSubmitLoading] = useState(false);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await api.get("/auth/users");
                // Transform data if needed for UI
                const fetchedUsers = response.data.map(u => ({
                    id: u.id,
                    userId: u.userId,
                    name: u.name,
                    email: u.email,
                    phone: u.phone,
                    role: u.role ? u.role.toLowerCase() : 'user',
                    status: 'Active',
                    joined: u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A',
                    rawCreated_at: u.created_at,
                    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || 'User')}&background=random`
                }));
                setUsers(fetchedUsers);
            } catch (error) {
                console.error("Failed to fetch users:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get("/auth/users");
            const fetchedUsers = response.data.map(u => ({
                id: u.id,
                userId: u.userId,
                name: u.name,
                email: u.email,
                phone: u.phone,
                role: u.role ? u.role.toLowerCase() : 'user',
                status: 'Active',
                joined: u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A',
                rawCreated_at: u.created_at,
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || 'User')}&background=random`
            }));
            setUsers(fetchedUsers);
        } catch (error) {
            console.error("Failed to fetch users:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSaveUser = async () => {
        if (!formData.name || !formData.email) return;
        if (!isEditing && !formData.password) return;

        setSubmitLoading(true);
        try {
            if (isEditing) {
                await api.put(`/auth/users/${editUserId}`, { ...formData, role: formData.role.toLowerCase() });
                toast.success("User updated successfully!");
            } else {
                await api.post("/auth/register", { ...formData, role: formData.role.toLowerCase() });
                toast.success("User registered successfully!");
            }
            setIsModalOpen(false);
            setFormData({ name: "", email: "", phone: "", role: "user", password: "" });
            setIsEditing(false);
            setEditUserId(null);
            fetchUsers();
        } catch (error) {
            console.error("Operation failed:", error);
            toast.error(error.response?.data?.message || "Operation failed");
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) return;
        try {
            await api.delete(`/auth/users/${id}`);
            toast.success("User eliminated from system.");
            fetchUsers();
        } catch (error) {
            toast.error("Failed to delete user");
        }
    };

    const handleQuickRoleUpdate = async (id, newRole, user) => {
        try {
            const payload = {
                name: user.name,
                email: user.email,
                phone: user.phone || ""
            };
            await api.put(`/auth/users/${id}`, { ...payload, role: newRole.toLowerCase() });
            toast.success(`Role updated to ${newRole.toLowerCase()}`);
            fetchUsers();
        } catch (error) {
            toast.error("Failed to update role");
        }
    };

    const openEditModal = (user) => {
        setFormData({
            name: user.name,
            email: user.email,
            phone: user.phone || "",
            role: user.role,
            password: ""
        });
        setEditUserId(user.id);
        setIsEditing(true);
        setIsModalOpen(true);
    };

    const getRoleStyle = (role) => {
        const normalizedRole = role ? role.toLowerCase() : "";
        if (normalizedRole.includes("admin")) return "bg-slate-900 text-white shadow-sm";
        if (normalizedRole.includes("manager")) return "bg-indigo-50 text-indigo-600 border border-indigo-100";
        if (normalizedRole.includes("dealer")) return "bg-amber-50 text-amber-600 border border-amber-100";
        return "bg-emerald-50 text-emerald-600 border border-emerald-100"; // User / Customer
    };

    const isToday = (dateString) => {
        if (!dateString || dateString === 'N/A') return false;
        const date = new Date(dateString);
        const today = new Date();
        return date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear();
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesTab = selectedTab === "All" || (selectedTab === "New" && isToday(user.rawCreated_at));
        const matchesRole = selectedRole === "all" || (user.role && user.role.toLowerCase() === selectedRole.toLowerCase());

        return matchesSearch && matchesTab && matchesRole;
    });

    const newUsersCount = users.filter(u => isToday(u.rawCreated_at)).length;
    const customerCount = users.filter(u => u.role === "user").length;
    const staffDealerCount = users.filter(u => u.role && u.role !== "user").length;

    // Pagination Logic
    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedTab, selectedRole]);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
            <Toaster position="top-right" />

            {/* Header */}
            <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D1225B]">
                        Account Directory
                    </p>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                        Customers &amp; Users
                    </h1>
                </div>
                <button
                    type="button"
                    onClick={() => { setIsEditing(false); setFormData({ name: "", email: "", phone: "", role: "user", password: "" }); setIsModalOpen(true); }}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-rose-500/25 active:scale-95 cursor-pointer"
                >
                    <FiUserPlus size={16} /> Add New User
                </button>
            </div>

            {/* Quick Summary Glass Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    {
                        label: "Total Accounts",
                        value: users.length,
                        icon: <FiUserPlus size={18} />,
                        accent: "from-[#D1225B] to-[#F25C27]",
                        tint: "from-rose-500/[0.09] via-white/70 to-orange-400/[0.08]",
                        iconShadow: "shadow-rose-500/30",
                        badge: `${filteredUsers.length} shown`,
                        subText: "All roles",
                        onClick: () => { setSelectedTab("All"); setSelectedRole("all"); },
                    },
                    {
                        label: "Joined Today",
                        value: newUsersCount,
                        icon: <FiCalendar size={18} />,
                        accent: "from-emerald-500 to-teal-500",
                        tint: "from-emerald-500/[0.09] via-white/70 to-teal-400/[0.08]",
                        iconShadow: "shadow-emerald-500/30",
                        badge: selectedTab === "New" ? "Filtered" : "Tap to view",
                        subText: "New signups",
                        onClick: () => setSelectedTab((prev) => (prev === "New" ? "All" : "New")),
                    },
                    {
                        label: "Customers",
                        value: customerCount,
                        icon: <FiMail size={18} />,
                        accent: "from-blue-600 to-indigo-600",
                        tint: "from-blue-500/[0.09] via-white/70 to-indigo-400/[0.08]",
                        iconShadow: "shadow-blue-500/30",
                        badge: users.length > 0 ? `${Math.round((customerCount / users.length) * 100)}%` : "0%",
                        subText: "User accounts",
                        onClick: () => setSelectedRole((prev) => (prev === "user" ? "all" : "user")),
                    },
                    {
                        label: "Staff & Dealers",
                        value: staffDealerCount,
                        icon: <FiPhone size={18} />,
                        accent: "from-violet-500 to-purple-600",
                        tint: "from-violet-500/[0.09] via-white/70 to-purple-400/[0.08]",
                        iconShadow: "shadow-violet-500/30",
                        badge: "Admin / Dealer",
                        subText: "Privileged roles",
                        onClick: () => setSelectedRole((prev) => (prev === "dealer" ? "all" : "dealer")),
                    },
                ].map((card) => (
                    <div
                        key={card.label}
                        onClick={card.onClick}
                        className={`relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br ${card.tint} backdrop-blur-2xl border border-white/90 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] group hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-between`}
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

            {/* Table Container */}
            <div className="glass-panel rounded-3xl overflow-hidden text-slate-800">
                <div className="p-5 sm:p-6 border-b border-white/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/35">
                    {/* Segmented Glass Tabs */}
                    <div className="inline-flex glass-tile p-1 rounded-2xl self-start">
                        <button
                            type="button"
                            onClick={() => setSelectedTab("All")}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${selectedTab === "All" ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                        >
                            All Users
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${selectedTab === "All" ? "bg-white/25 text-white" : "bg-white/80 text-slate-600"}`}>
                                {users.length}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedTab("New")}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${selectedTab === "New" ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                        >
                            New Users
                            {newUsersCount > 0 && (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${selectedTab === "New" ? "bg-white/25 text-white" : "bg-rose-500/15 text-[#D1225B]"}`}>
                                    {newUsersCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:max-w-lg lg:justify-end">
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Find by name or email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-2.5 bg-white/75 border border-white rounded-2xl outline-none focus:bg-white focus:border-rose-300 transition-all text-xs font-bold text-slate-800 placeholder:text-slate-400"
                            />
                        </div>
                        <div className="relative">
                            <FiFilter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="w-full sm:w-auto pl-10 pr-6 py-2.5 glass-tile rounded-2xl outline-none focus:bg-white transition-all text-xs font-black uppercase tracking-wider text-slate-700 cursor-pointer appearance-none min-w-[140px]"
                            >
                                <option value="all">All Roles</option>
                                <option value="admin">Admin</option>
                                <option value="manager">Manager</option>
                                <option value="dealer">Dealer</option>
                                <option value="user">User</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse block md:table">
                        <thead className="hidden md:table-header-group bg-white/55 border-b border-white/80">
                            <tr>
                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">User Profile</th>
                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">Role</th>
                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">Status</th>
                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em]">Joined Date</th>
                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.18em] text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="block md:table-row-group divide-y divide-white/70 px-3 py-4 md:p-0">
                            {loading ? (
                                <tr className="block md:table-row">
                                    <td colSpan="5" className="px-6 py-20 text-center block md:table-cell">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-10 h-10 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin" />
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Loading users...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr className="block md:table-row">
                                    <td colSpan="5" className="px-6 py-16 text-center block md:table-cell">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <div className="w-14 h-14 glass-tile rounded-full flex items-center justify-center text-slate-300">
                                                <FiSearch size={24} />
                                            </div>
                                            <p className="text-slate-600 font-bold text-sm">No users found</p>
                                            <p className="text-xs text-slate-400">Try adjusting your search or filters</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                currentItems.map((user) => (
                                    <tr key={user.id} className="hover:bg-white/55 transition-colors group block md:table-row glass-tile md:bg-transparent md:backdrop-blur-none md:shadow-none md:border-0 rounded-2xl md:rounded-none mb-3 md:mb-0">
                                        <td className="px-4 py-4 md:px-6 md:py-4 block md:table-cell border-b border-white/70 md:border-b-0">
                                            <div className="flex md:block items-center justify-between w-full">
                                                <span className="md:hidden text-[10px] font-black text-slate-400 uppercase tracking-widest">User Profile</span>
                                                <div className="flex items-center gap-3.5 text-right md:text-left">
                                                    <div className="w-10 h-10 rounded-2xl bg-white overflow-hidden ring-2 ring-white shadow-xs shrink-0">
                                                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-black text-slate-900 truncate">{user.name}</p>
                                                        <p className="text-[11px] text-slate-500 font-semibold truncate">
                                                            {user.email}{user.phone ? ` • ${user.phone}` : ""}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 md:px-6 md:py-4 block md:table-cell border-b border-white/70 md:border-b-0">
                                            <div className="flex md:block items-center justify-between w-full">
                                                <span className="md:hidden text-[10px] font-black text-slate-400 uppercase tracking-widest">Role</span>
                                                <div className="relative group/role">
                                                    <select
                                                        value={user.role}
                                                        onChange={(e) => handleQuickRoleUpdate(user.id, e.target.value, user)}
                                                        className={`appearance-none cursor-pointer px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/60 outline-none transition-all ${getRoleStyle(user.role)}`}
                                                    >
                                                        <option value="admin">admin</option>
                                                        <option value="manager">manager</option>
                                                        <option value="dealer">dealer</option>
                                                        <option value="user">user</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 md:px-6 md:py-4 block md:table-cell border-b border-white/70 md:border-b-0">
                                            <div className="flex md:block items-center justify-between w-full">
                                                <span className="md:hidden text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                                                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-xs font-bold">
                                                    <span className={`w-2 h-2 rounded-full ${user.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                                    {user.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 md:px-6 md:py-4 text-xs font-bold text-slate-500 block md:table-cell border-b border-white/70 md:border-b-0">
                                            <div className="flex md:block items-center justify-between w-full">
                                                <span className="md:hidden text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined Date</span>
                                                <span>{user.joined}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 md:px-6 md:py-4 block md:table-cell text-right">
                                            <div className="flex md:block items-center justify-between w-full">
                                                <span className="md:hidden text-[10px] font-black text-slate-400 uppercase tracking-widest">Actions</span>
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(user)}
                                                        className="w-9 h-9 glass-tile text-slate-600 rounded-xl hover:bg-white hover:text-[#D1225B] transition-all flex items-center justify-center cursor-pointer"
                                                        title="Edit User"
                                                    >
                                                        <FiEdit2 size={15} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteUser(user.id)}
                                                        className="w-9 h-9 glass-tile text-slate-600 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-all flex items-center justify-center cursor-pointer"
                                                        title="Delete User"
                                                    >
                                                        <FiUserX size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination UI */}
                {totalPages > 1 && (
                    <div className="p-5 sm:p-6 border-t border-white/80 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/45">
                        <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
                            Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredUsers.length)} of {filteredUsers.length} Users
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 rounded-xl glass-tile text-[11px] font-black uppercase tracking-widest text-slate-600 hover:text-[#D1225B] disabled:opacity-35 transition-all cursor-pointer"
                            >
                                Previous
                            </button>
                            <div className="flex items-center gap-1.5">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        type="button"
                                        key={i}
                                        onClick={() => setCurrentPage(i + 1)}
                                        className={`w-9 h-9 rounded-xl text-[11px] font-black transition-all cursor-pointer ${currentPage === i + 1 ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-md shadow-rose-500/25" : "glass-tile text-slate-600 hover:bg-white"}`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 rounded-xl glass-tile text-[11px] font-black uppercase tracking-widest text-slate-600 hover:text-[#D1225B] disabled:opacity-35 transition-all cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Add / Edit User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4">
                    <div className="bg-white/90 backdrop-blur-2xl rounded-3xl border-2 border-white shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white/60 shrink-0">
                            <div>
                                <h2 className="text-lg font-black text-slate-900">{isEditing ? 'Modify Domain Privileges' : 'Register New User'}</h2>
                                <p className="text-xs text-slate-500 mt-0.5">{isEditing ? `Updating permissions for ID: ${editUserId}` : 'Add a new user to your system'}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 glass-tile text-slate-500 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                            >
                                <FiX className="text-lg" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4">
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Full Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="e.g. John Doe"
                                    className="w-full bg-white/80 border border-white text-slate-800 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-300 transition-all font-semibold text-sm shadow-2xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Email Address *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    placeholder="john@example.com"
                                    className="w-full bg-white/80 border border-white text-slate-800 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-300 transition-all font-semibold text-sm shadow-2xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Phone Number</label>
                                <input
                                    type="text"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    placeholder="+91 98765 43210"
                                    className="w-full bg-white/80 border border-white text-slate-800 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-300 transition-all font-semibold text-sm shadow-2xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Assign Role *</label>
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/80 border border-white text-slate-800 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-300 transition-all font-semibold text-sm cursor-pointer shadow-2xs"
                                >
                                    <option value="admin">admin</option>
                                    <option value="manager">manager</option>
                                    <option value="dealer">dealer</option>
                                    <option value="user">user</option>
                                </select>
                            </div>
                            {!isEditing && (
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Password *</label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        placeholder="Enter a secure password"
                                        className="w-full bg-white/80 border border-white text-slate-800 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-rose-300 transition-all font-semibold text-sm shadow-2xs"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-white/60 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-500 hover:text-slate-800 glass-tile rounded-2xl transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveUser}
                                disabled={submitLoading || !formData.name || !formData.email || (!isEditing && !formData.password)}
                                className="px-7 py-2.5 bg-gradient-to-r from-[#D1225B] to-[#F25C27] hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-wider rounded-2xl transition-all shadow-lg shadow-rose-500/25 active:scale-95 flex items-center gap-2 cursor-pointer"
                            >
                                {submitLoading ? "Processing..." : isEditing ? "Update Credentials" : "Register User"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
