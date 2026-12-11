import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Users,
  BarChart3,
  X,
  ChevronDown,
  ChevronLeft,
  PlusCircle,
  List,
  Layers,
  Archive,
  Handshake,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";

/* ================= NAV ITEMS ================= */
const navItems = [
  { path: "", label: "Dashboard", icon: LayoutDashboard, exact: true },

  {
    label: "Inventory",
    icon: Package,
    children: [
      { path: "/products/all", label: "All Products", icon: List },
      { path: "/products/add", label: "Add Product", icon: PlusCircle },
      { path: "/products/category", label: "Categories", icon: Layers },
      { path: "/products/stock", label: "Stock Details", icon: Archive },
    ],
  },

  { path: "/billing/create", label: "Create Bill", icon: PlusCircle },

  { path: "/users/all", label: "Customers", icon: Users },
  {
    label: "Dealers",
    icon: Handshake,
    children: [
      { path: "/dealers", label: "Dealers List", icon: List },
      { path: "/invoices/add", label: "New Invoice", icon: PlusCircle },
    ],
  },

  { path: "/reports", label: "Reports", icon: BarChart3 },
  { path: "/more", label: "More", icon: Layers },
];

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { profileName } = useAuth();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState(null);

  const isActiveRoute = (item) => {
    const currentPath = location.pathname;

    if (item.path === "/" || item.path === "" || item.exact) {
      return currentPath === "/" || currentPath === item.path;
    }

    if (item.children) {
      return item.children.some(
        (child) =>
          currentPath === child.path ||
          currentPath.startsWith(`${child.path}/`)
      );
    }

    if (item.path) {
      return (
        currentPath === item.path || currentPath.startsWith(`${item.path}/`)
      );
    }

    return false;
  };

  const toggleMenu = (label) => {
    if (collapsed && onToggleCollapse) {
      onToggleCollapse();
      setOpenMenu(label);
      return;
    }
    setOpenMenu((prev) => (prev === label ? null : label));
  };

  useEffect(() => {
    const currentPath = location.pathname;
    navItems.forEach((item) => {
      if (
        item.children?.some(
          (child) =>
            currentPath === child.path ||
            currentPath.startsWith(`${child.path}/`)
        )
      ) {
        setOpenMenu(item.label);
      }
    });
  }, [location.pathname]);

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {/* ========== GLASS SIDEBAR ========== */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full
          border-r border-white/85
          shadow-[8px_0_32px_-8px_rgba(15,23,42,0.12)]
          flex flex-col transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          ${collapsed ? "w-20" : "w-72"}
        `}
      >
        {/* Frosted Aurora Glass Background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#fecdd3] via-[#e9d5ff] to-[#bae6fd]">
          <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-gradient-to-br from-[#D1225B]/45 to-[#F25C27]/35 blur-2xl" />
          <div className="absolute top-1/4 -right-20 w-60 h-60 rounded-full bg-[#F25C27]/30 blur-3xl" />
          <div className="absolute top-1/2 -left-20 w-64 h-64 rounded-full bg-purple-500/30 blur-3xl" />
          <div className="absolute -bottom-20 -right-12 w-64 h-64 rounded-full bg-sky-500/35 blur-2xl" />
          {/* Subtle glass rings & diagonal specular sheen */}
          <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full border border-white/45" />
          <div className="absolute bottom-14 -left-12 w-48 h-48 rounded-full border border-white/40" />
          <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-white/30 to-transparent" />
          <div className="absolute inset-0 bg-white/25 backdrop-blur-2xl" />
        </div>

        {/* ========== LOGO ========== */}
        <div
          className={`relative z-10 flex items-center gap-3 py-4 border-b border-white/75 bg-white/35 backdrop-blur-md overflow-hidden ${
            collapsed ? "px-3 justify-center" : "px-5"
          }`}
        >
          <div className="w-10 h-10 rounded-2xl bg-white/95 border border-white flex items-center justify-center shadow-sm shadow-rose-500/10 shrink-0 overflow-hidden">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-8 h-8 object-contain"
              onError={(e) => {
                e.target.src =
                  "https://ui-avatars.com/api/?name=SP&background=D1225B&color=fff";
              }}
            />
          </div>

          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="text-base font-black text-slate-900 tracking-tight uppercase leading-none">
                Billing
              </h1>
              <p className="text-[10px] text-[#D1225B] font-black tracking-widest uppercase mt-1">
                Billing Admin
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto p-2 rounded-xl text-slate-500 hover:bg-white/80 hover:text-slate-900 lg:hidden border border-transparent hover:border-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========== NAVIGATION ========== */}
        <nav className="relative z-10 flex-1 px-3 py-5 space-y-1.5 overflow-y-auto hide-scrollbar">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-600/80">
              Menu
            </p>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;

            /* ===== DROPDOWN ITEM ===== */
            if (item.children) {
              const isMenuOpen = openMenu === item.label;
              const isAnyChildActive = isActiveRoute(item);

              return (
                <div key={item.label} className="space-y-1">
                  <button
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => toggleMenu(item.label)}
                    className={`
                      relative w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all cursor-pointer border
                      ${collapsed ? "justify-center" : ""}
                      ${
                        isMenuOpen || isAnyChildActive
                          ? "bg-white/85 backdrop-blur-xl text-slate-900 border-white shadow-[0_6px_18px_-6px_rgba(15,23,42,0.1)] ring-1 ring-rose-500/15"
                          : "border-transparent text-slate-800 hover:bg-white/70 hover:border-white/90 hover:text-slate-900"
                      }
                    `}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                        isMenuOpen || isAnyChildActive
                          ? "bg-rose-500/10 text-[#D1225B]"
                          : "bg-transparent text-slate-600"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>

                    {!collapsed && (
                      <>
                        <span
                          className={`flex-1 text-left text-sm tracking-wide ${
                            isMenuOpen || isAnyChildActive
                              ? "font-extrabold text-slate-900"
                              : "font-bold"
                          }`}
                        >
                          {item.label}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isMenuOpen
                              ? "rotate-180 text-[#D1225B]"
                              : "text-slate-400"
                          }`}
                        />
                      </>
                    )}
                  </button>

                  {/* ===== SUB MENU ===== */}
                  {!collapsed && (
                    <div
                      className={`ml-5 pl-3 border-l-2 border-rose-200/70 space-y-1 overflow-hidden transition-all duration-300 ${
                        isMenuOpen
                          ? "max-h-64 opacity-100 py-1"
                          : "max-h-0 opacity-0"
                      }`}
                    >
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive =
                          location.pathname === sub.path ||
                          (sub.path !== "" &&
                            location.pathname.startsWith(`${sub.path}/`));

                        return (
                          <NavLink
                            key={sub.path}
                            to={sub.path}
                            onClick={() => isOpen && onClose()}
                            className={`
                              flex items-center justify-between gap-2 px-3 py-3.5 rounded-xl text-xs transition-all border
                              ${
                                isSubActive
                                  ? "bg-white/95 backdrop-blur-md text-[#D1225B] font-extrabold border-white shadow-[0_6px_16px_-6px_rgba(209,34,91,0.28)] ring-1 ring-rose-500/20"
                                  : "border-transparent font-bold text-slate-600 hover:text-slate-900 hover:bg-white/65 hover:border-white/85"
                              }
                            `}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <SubIcon
                                className={`w-4 h-4 shrink-0 ${
                                  isSubActive ? "text-[#D1225B]" : "text-slate-400"
                                }`}
                              />
                              <span className="truncate">{sub.label}</span>
                            </span>
                            {isSubActive && (
                              <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#D1225B] to-[#F25C27] shrink-0" />
                            )}
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            /* ===== NORMAL ITEM ===== */
            const isActive = isActiveRoute(item);
            const targetPath = item.path === "" ? "/" : item.path;

            return (
              <NavLink
                key={item.label}
                to={targetPath}
                end={item.exact}
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  setOpenMenu(null);
                  if (isOpen) onClose();
                }}
                className={`
                  relative flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all border
                  ${collapsed ? "justify-center" : ""}
                  ${
                    isActive
                      ? "bg-white/90 backdrop-blur-xl text-slate-900 border-white shadow-[0_10px_24px_-8px_rgba(209,34,91,0.28)] ring-1 ring-rose-500/20"
                      : "border-transparent text-slate-800 hover:bg-white/70 hover:border-white/90 hover:text-slate-900"
                  }
                `}
              >
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-[#D1225B] to-[#F25C27]" />
                )}
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    isActive
                      ? "bg-gradient-to-br from-[#D1225B] to-[#F25C27] text-white shadow-md shadow-rose-500/30"
                      : "bg-transparent text-slate-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {!collapsed && (
                  <span
                    className={`text-sm tracking-wide ${
                      isActive ? "font-extrabold text-slate-900" : "font-bold"
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* ========== FOOTER / PROFILE ========== */}
        <div className="relative z-10 p-3 mb-2">
          {!collapsed ? (
            <div className="glass-tile p-3.5 rounded-2xl">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2.5 pl-0.5">
                System Identity
              </p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-[#D1225B] to-[#F25C27] shadow-md shadow-rose-500/25 shrink-0">
                  {profileName?.charAt(0)?.toUpperCase() || "A"}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-black text-slate-900 truncate">
                    {profileName || "Administrator"}
                  </p>
                  <p className="text-[10px] text-[#D1225B] font-bold uppercase tracking-wider truncate">
                    Master Control
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div
              title={profileName || "Administrator"}
              className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-[#D1225B] to-[#F25C27] shadow-md shadow-rose-500/25"
            >
              {profileName?.charAt(0)?.toUpperCase() || "A"}
            </div>
          )}
        </div>

        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="
            hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2
            w-7 h-7 rounded-full
            bg-white/90 backdrop-blur-md border border-white
            shadow-[0_4px_14px_rgba(15,23,42,0.12)]
            items-center justify-center
            text-slate-600 hover:text-[#D1225B] hover:scale-110 transition-all z-50 cursor-pointer
          "
        >
          <ChevronLeft
            className={`w-4 h-4 transition-transform duration-300 ${
              collapsed ? "rotate-180" : ""
            }`}
          />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
