import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  IndianRupee,
  Layers,
  Package,
  Plus,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import api from "../api";

const CHART_COLORS = [
  "#D1225B",
  "#F25C27",
  "#3B82F6",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Format a Date or timestamp into a local YYYY-MM-DD key. */
const toDateKey = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Compute percentage delta string when a baseline > 0 exists. */
const computeTrend = (current, previous, fallbackLabel) => {
  if (previous > 0) {
    const pct = ((current - previous) / previous) * 100;
    const rounded = Math.abs(pct).toFixed(1);
    return {
      text: `${pct >= 0 ? "+" : "-"}${rounded}%`,
      isUp: pct >= 0,
      hasDelta: true,
    };
  }
  return {
    text: fallbackLabel,
    isUp: current > 0,
    hasDelta: false,
  };
};

const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const GlassChartTooltip = ({ active, payload, label, mode }) => {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value ?? 0;
  return (
    <div className="glass-panel rounded-2xl px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-bold text-slate-500 mb-1">{label}</p>
      <p className="font-black text-slate-900 tabular-nums">
        {mode === "revenue" ? formatINR(val) : `${val} Bills`}
      </p>
    </div>
  );
};

/** Interactive Glassmorphism Calendar card synced with order activity. */
const GlassCalendar = ({
  selectedDateKey,
  onSelectDate,
  ordersByDate,
  filterBySelectedDate,
  onToggleFilterByDate,
}) => {
  const todayKey = toDateKey(new Date());
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      cells.push({
        day,
        key: toDateKey(dateObj),
      });
    }
    return cells;
  }, [year, month, firstDayWeekday, daysInMonth]);

  const selectedDayOrders = ordersByDate[selectedDateKey] || [];
  const selectedDayRevenue = selectedDayOrders.reduce(
    (sum, o) => sum + Number(o.total_amount || 0),
    0
  );

  const selectedLabel = useMemo(() => {
    if (!selectedDateKey) return "Today";
    const [y, m, d] = selectedDateKey.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }, [selectedDateKey]);

  const handleJumpToday = () => {
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    onSelectDate(todayKey);
  };

  return (
    <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between h-full relative overflow-hidden">
      {/* Subtle top-right frost glow */}
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br from-[#D1225B]/15 to-[#F25C27]/15 blur-2xl pointer-events-none" />

      <div>
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#D1225B] to-[#F25C27] text-white flex items-center justify-center shadow-md shadow-rose-500/20">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-800 leading-tight">
                {MONTH_NAMES[month]} {year}
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Billing Calendar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider glass-tile text-rose-600 hover:bg-white/90 transition cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="w-7 h-7 rounded-xl glass-tile flex items-center justify-center text-slate-600 hover:bg-white/90 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="w-7 h-7 rounded-xl glass-tile flex items-center justify-center text-slate-600 hover:bg-white/90 transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-1"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedDateKey;
            const hasOrders = (ordersByDate[cell.key]?.length || 0) > 0;

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => onSelectDate(cell.key)}
                className={`relative h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
                  isSelected
                    ? "bg-gradient-to-br from-[#D1225B] to-[#F25C27] text-white shadow-md shadow-rose-500/25 scale-[1.03]"
                    : isToday
                    ? "bg-rose-500/10 text-rose-600 ring-1 ring-rose-400/50 hover:bg-rose-500/20"
                    : "text-slate-700 hover:bg-white/80"
                }`}
              >
                <span className="tabular-nums leading-none">{cell.day}</span>
                {hasOrders && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isSelected ? "bg-white" : "bg-emerald-500"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Snapshot */}
      <div className="mt-4 glass-tile rounded-2xl p-3.5 relative z-10">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Selected Day
            </p>
            <p className="text-xs font-black text-slate-800">{selectedLabel}</p>
          </div>
          <button
            type="button"
            onClick={onToggleFilterByDate}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
              filterBySelectedDate
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white/80 text-slate-700 hover:bg-white border border-white"
            }`}
          >
            {filterBySelectedDate ? "Filtering Bills" : "Filter Bills"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/60 rounded-xl px-3 py-2 border border-white/80">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Bills</p>
            <p className="text-sm font-black text-slate-800 tabular-nums">
              {selectedDayOrders.length}
            </p>
          </div>
          <div className="bg-white/60 rounded-xl px-3 py-2 border border-white/80">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Revenue</p>
            <p className="text-sm font-black text-emerald-600 tabular-nums">
              {formatINR(selectedDayRevenue)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState("revenue");
  const [selectedDateKey, setSelectedDateKey] = useState(() =>
    toDateKey(new Date())
  );
  const [filterBySelectedDate, setFilterBySelectedDate] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [productsRes, ordersRes] = await Promise.all([
          api.get("/products", { params: { limit: 1000 } }),
          api.get("/orders", { params: { limit: 1000 } }),
        ]);

        const prodList = Array.isArray(productsRes.data)
          ? productsRes.data
          : productsRes.data?.products || [];
        const orderList = Array.isArray(ordersRes.data) ? ordersRes.data : [];

        setProducts(prodList);
        setOrders(orderList);
      } catch (error) {
        console.error("Dashboard fetch error", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const analytics = useMemo(() => {
    const now = new Date();
    const todayKey = toDateKey(now);
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const yesterdayKey = toDateKey(yesterdayDate);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const ordersByDate = {};
    let totalRevenue = 0;
    let todayRevenue = 0;
    let yesterdayRevenue = 0;
    let todayCount = 0;
    let yesterdayCount = 0;
    let thisMonthCount = 0;
    let lastMonthCount = 0;
    let thisMonthRevenue = 0;
    let lastMonthRevenue = 0;
    const customerSet = new Set();

    orders.forEach((order) => {
      const amount = Number(order.total_amount || 0);
      totalRevenue += amount;
      if (order.customer_phone) customerSet.add(order.customer_phone);

      const key = toDateKey(order.created_at);
      if (key) {
        if (!ordersByDate[key]) ordersByDate[key] = [];
        ordersByDate[key].push(order);
      }

      if (key === todayKey) {
        todayRevenue += amount;
        todayCount += 1;
      } else if (key === yesterdayKey) {
        yesterdayRevenue += amount;
        yesterdayCount += 1;
      }

      const createdDate = new Date(order.created_at);
      if (createdDate >= startOfMonth) {
        thisMonthCount += 1;
        thisMonthRevenue += amount;
      } else if (
        createdDate >= startOfLastMonth &&
        createdDate <= endOfLastMonth
      ) {
        lastMonthCount += 1;
        lastMonthRevenue += amount;
      }
    });

    const totalStockQty = products.reduce(
      (sum, p) => sum + Number(p.total_stock || 0),
      0
    );
    const lowStockItems = products.filter(
      (p) => Number(p.total_stock || 0) > 0 && Number(p.total_stock || 0) <= 10
    );
    const outOfStockItems = products.filter(
      (p) => Number(p.total_stock || 0) <= 0
    );
    const inStockCount = products.length - outOfStockItems.length;

    const categoryMap = {};
    products.forEach((p) => {
      const cat = p.category || "Uncategorized";
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });
    const categoryData = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const last6Months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = SHORT_MONTHS[d.getMonth()];
      const monthOrders = orders.filter((o) => {
        const od = new Date(o.created_at);
        return (
          od.getMonth() === d.getMonth() &&
          od.getFullYear() === d.getFullYear()
        );
      });
      last6Months.push({
        name: monthName,
        revenue: monthOrders.reduce(
          (sum, o) => sum + Number(o.total_amount || 0),
          0
        ),
        bills: monthOrders.length,
      });
    }

    const avgBill = orders.length > 0 ? totalRevenue / orders.length : 0;

    const kpiCards = [
      {
        title: "Total Revenue",
        value: formatINR(totalRevenue),
        icon: IndianRupee,
        accent: "from-rose-500 to-orange-500",
        iconBg: "bg-rose-500/10 text-rose-600",
        trend: computeTrend(
          thisMonthRevenue,
          lastMonthRevenue,
          `Avg ${formatINR(avgBill)} / bill`
        ),
        subLabel: "vs last month",
        route: "/reports",
      },
      {
        title: "Today's Revenue",
        value: formatINR(todayRevenue),
        icon: TrendingUp,
        accent: "from-emerald-500 to-teal-500",
        iconBg: "bg-emerald-500/10 text-emerald-600",
        trend: computeTrend(
          todayRevenue,
          yesterdayRevenue,
          `${todayCount} bills today`
        ),
        subLabel: "vs yesterday",
        route: "/billing",
      },
      {
        title: "Today's Bills",
        value: todayCount,
        icon: ShoppingBag,
        accent: "from-blue-500 to-indigo-500",
        iconBg: "bg-blue-500/10 text-blue-600",
        trend: computeTrend(
          todayCount,
          yesterdayCount,
          `${yesterdayCount} yesterday`
        ),
        subLabel: "vs yesterday",
        route: "/billing",
      },
      {
        title: "This Month Bills",
        value: thisMonthCount,
        icon: BarChart3,
        accent: "from-violet-500 to-purple-500",
        iconBg: "bg-violet-500/10 text-violet-600",
        trend: computeTrend(
          thisMonthCount,
          lastMonthCount,
          `${orders.length} total bills`
        ),
        subLabel: "vs last month",
        route: "/billing",
      },
      {
        title: "Total Products",
        value: products.length,
        icon: Package,
        accent: "from-amber-500 to-orange-500",
        iconBg: "bg-amber-500/10 text-amber-600",
        trend: {
          text: `${Object.keys(categoryMap).length} categories`,
          isUp: true,
          hasDelta: false,
        },
        subLabel: "catalog items",
        route: "/products/all",
      },
      {
        title: "Total Stock Units",
        value: totalStockQty.toLocaleString("en-IN"),
        icon: Layers,
        accent: "from-cyan-500 to-sky-500",
        iconBg: "bg-cyan-500/10 text-cyan-600",
        trend: {
          text: `${inStockCount} in stock`,
          isUp: outOfStockItems.length === 0,
          hasDelta: false,
        },
        subLabel: `${lowStockItems.length} low stock`,
        route: "/products/stock",
      },
      {
        title: "Total Customers",
        value: customerSet.size,
        icon: Users,
        accent: "from-fuchsia-500 to-pink-500",
        iconBg: "bg-fuchsia-500/10 text-fuchsia-600",
        trend: {
          text: "Unique contacts",
          isUp: true,
          hasDelta: false,
        },
        subLabel: "billed customers",
        route: "/users/all",
      },
      {
        title: "All-Time Bills",
        value: orders.length,
        icon: FileText,
        accent: "from-slate-700 to-slate-900",
        iconBg: "bg-slate-800/10 text-slate-700",
        trend: {
          text: `Avg ${formatINR(avgBill)}`,
          isUp: true,
          hasDelta: false,
        },
        subLabel: "per invoice",
        route: "/billing",
      },
    ];

    const stockSummary = [
      {
        title: "Total Items",
        value: products.length,
        badgeClass: "bg-slate-500/10 text-slate-700",
        dotClass: "bg-slate-500",
      },
      {
        title: "In Stock",
        value: inStockCount,
        badgeClass: "bg-emerald-500/10 text-emerald-600",
        dotClass: "bg-emerald-500",
      },
      {
        title: "Low Stock",
        value: lowStockItems.length,
        badgeClass: "bg-amber-500/10 text-amber-600",
        dotClass: "bg-amber-500",
      },
      {
        title: "Out of Stock",
        value: outOfStockItems.length,
        badgeClass: "bg-rose-500/10 text-rose-600",
        dotClass: "bg-rose-500",
      },
    ];

    const alertProducts = [...outOfStockItems, ...lowStockItems].slice(0, 4);

    return {
      kpiCards,
      stockSummary,
      alertProducts,
      inStockCount,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      categoryData,
      last6Months,
      ordersByDate,
    };
  }, [products, orders]);

  const displayedBills = useMemo(() => {
    if (filterBySelectedDate) {
      return (analytics.ordersByDate[selectedDateKey] || []).slice(0, 8);
    }
    return orders.slice(0, 6);
  }, [filterBySelectedDate, analytics.ordersByDate, selectedDateKey, orders]);

  const totalCategoryProducts = analytics.categoryData.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const stockHealthPct =
    products.length > 0
      ? Math.round((analytics.inStockCount / products.length) * 100)
      : 0;

  if (loading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center gap-4 relative">
        <div className="glass-panel rounded-3xl p-8 flex flex-col items-center gap-4">
          <div className="w-11 h-11 border-4 border-rose-200 border-t-[#D1225B] rounded-full animate-spin" />
          <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">
            Loading Glass Dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        {/* TOP GLASS HERO + QUICK ACTIONS */}
        <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/70 border border-white text-[10px] font-black uppercase tracking-widest text-rose-600 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Store Overview
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Billing & Inventory Pulse
            </h1>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/billing/create")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Bill
            </button>
            <button
              type="button"
              onClick={() => navigate("/products/all")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl glass-tile text-slate-700 text-xs font-bold hover:bg-white/90 active:scale-95 transition cursor-pointer"
            >
              <Package className="w-4 h-4 text-rose-500" />
              Inventory
            </button>
            <button
              type="button"
              onClick={() => navigate("/products/stock")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl glass-tile text-slate-700 text-xs font-bold hover:bg-white/90 active:scale-95 transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-sky-500" />
              Stock
            </button>
            <button
              type="button"
              onClick={() => navigate("/reports")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl glass-tile text-slate-700 text-xs font-bold hover:bg-white/90 active:scale-95 transition cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-emerald-500" />
              Reports
            </button>
          </div>
        </div>

        {/* KPI GLASS CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {analytics.kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                onClick={() => navigate(card.route)}
                className="glass-panel rounded-3xl p-5 relative overflow-hidden group hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
              >
                <div
                  className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${card.accent} opacity-10 group-hover:opacity-20 blur-xl transition-opacity`}
                />

                <div className="flex items-start justify-between gap-3 mb-3 relative z-10">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      {card.title}
                    </p>
                    <p className="text-2xl font-black text-slate-900 tracking-tight tabular-nums mt-1">
                      {card.value}
                    </p>
                  </div>

                  <div
                    className={`w-11 h-11 rounded-2xl ${card.iconBg} backdrop-blur-md flex items-center justify-center border border-white/80 shadow-xs shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] relative z-10 pt-2 border-t border-white/60">
                  <span
                    className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full ${
                      card.trend.hasDelta
                        ? card.trend.isUp
                          ? "bg-emerald-500/10 text-emerald-700"
                          : "bg-rose-500/10 text-rose-700"
                        : "bg-white/70 text-slate-600"
                    }`}
                  >
                    {card.trend.hasDelta &&
                      (card.trend.isUp ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      ))}
                    {card.trend.text}
                  </span>
                  <span className="text-slate-400 font-semibold flex items-center gap-0.5 group-hover:text-slate-600 transition-colors">
                    {card.subLabel}
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ANALYTICS CHART + GLASS CALENDAR */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Revenue & Bills Analytics */}
          <div className="xl:col-span-8 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  6-Month Sales Performance
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Monthly {chartMode === "revenue" ? "revenue collected" : "bills generated"} across the last 6 months
                </p>
              </div>

              <div className="inline-flex p-1 rounded-2xl glass-tile self-start">
                <button
                  type="button"
                  onClick={() => setChartMode("revenue")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    chartMode === "revenue"
                      ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Revenue (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode("bills")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    chartMode === "bills"
                      ? "bg-gradient-to-r from-[#D1225B] to-[#F25C27] text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Bills Count
                </button>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === "revenue" ? (
                  <AreaChart
                    data={analytics.last6Months}
                    margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="glassRevenueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D1225B" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#F25C27" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="4 4"
                      vertical={false}
                      stroke="rgba(148,163,184,0.28)"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 12, fontWeight: 700 }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
                      tickFormatter={(v) =>
                        v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                      }
                    />
                    <Tooltip content={<GlassChartTooltip mode="revenue" />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#D1225B"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#glassRevenueFill)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={analytics.last6Months}
                    barSize={26}
                    margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="4 4"
                      vertical={false}
                      stroke="rgba(148,163,184,0.28)"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 12, fontWeight: 700 }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
                    />
                    <Tooltip content={<GlassChartTooltip mode="bills" />} />
                    <Bar
                      dataKey="bills"
                      fill="#D1225B"
                      radius={[10, 10, 4, 4]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interactive Glass Calendar */}
          <div className="xl:col-span-4">
            <GlassCalendar
              selectedDateKey={selectedDateKey}
              onSelectDate={(key) => setSelectedDateKey(key)}
              ordersByDate={analytics.ordersByDate}
              filterBySelectedDate={filterBySelectedDate}
              onToggleFilterByDate={() =>
                setFilterBySelectedDate((prev) => !prev)
              }
            />
          </div>
        </div>

        {/* STOCK OVERVIEW + CATEGORY DISTRIBUTION */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Stock Overview */}
          <div className="lg:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Stock Health & Alerts
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {stockHealthPct}% of catalog items currently available
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/products/stock")}
                className="px-3 py-1.5 rounded-xl glass-tile text-[11px] font-black text-rose-600 hover:bg-white/90 transition cursor-pointer"
              >
                Manage Stock
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2.5 rounded-full bg-white/70 border border-white overflow-hidden flex">
              {products.length > 0 && (
                <>
                  <div
                    style={{
                      width: `${
                        ((analytics.inStockCount - analytics.lowStockCount) /
                          products.length) *
                        100
                      }%`,
                    }}
                    className="bg-emerald-500 transition-all"
                  />
                  <div
                    style={{
                      width: `${
                        (analytics.lowStockCount / products.length) * 100
                      }%`,
                    }}
                    className="bg-amber-400 transition-all"
                  />
                  <div
                    style={{
                      width: `${
                        (analytics.outOfStockCount / products.length) * 100
                      }%`,
                    }}
                    className="bg-rose-500 transition-all"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {analytics.stockSummary.map((item) => (
                <div
                  key={item.title}
                  onClick={() => navigate("/products/stock")}
                  className="glass-tile rounded-2xl p-3.5 hover:bg-white/85 transition cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className={`w-2 h-2 rounded-full ${item.dotClass}`} />
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xl font-black text-slate-900 tabular-nums">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Urgent Stock Watch */}
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Attention Needed
              </p>
              {analytics.alertProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {analytics.alertProducts.map((item) => {
                    const qty = Number(item.total_stock || 0);
                    const isOut = qty <= 0;
                    return (
                      <div
                        key={item.id}
                        onClick={() => navigate("/products/stock")}
                        className="glass-tile rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-white/90 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {item.name}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400 truncate">
                            {item.category || "General"}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 flex items-center gap-1 ${
                            isOut
                              ? "bg-rose-500/15 text-rose-700"
                              : "bg-amber-500/15 text-amber-700"
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {isOut ? "Out" : `${qty} left`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="glass-tile rounded-2xl p-4 text-center text-xs font-bold text-emerald-600">
                  All products are well stocked.
                </div>
              )}
            </div>
          </div>

          {/* Category Distribution */}
          <div className="lg:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Category Distribution
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Top product categories in inventory
                </p>
              </div>
              <span className="px-3 py-1 rounded-full glass-tile text-[10px] font-black uppercase tracking-widest text-slate-500">
                Top {analytics.categoryData.length}
              </span>
            </div>

            {analytics.categoryData.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 my-auto">
                <div className="sm:col-span-6 h-60 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={88}
                        paddingAngle={6}
                        dataKey="value"
                      >
                        {analytics.categoryData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            stroke="rgba(255,255,255,0.8)"
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "rgba(255,255,255,0.88)",
                          backdropFilter: "blur(12px)",
                          borderRadius: "1rem",
                          border: "1px solid rgba(255,255,255,0.9)",
                          boxShadow: "0 10px 25px -5px rgba(15,23,42,0.12)",
                        }}
                        itemStyle={{ fontSize: "12px", fontWeight: 800 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Items
                    </span>
                    <span className="text-2xl font-black text-slate-900 tabular-nums">
                      {totalCategoryProducts}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-6 space-y-2.5">
                  {analytics.categoryData.map((cat, idx) => {
                    const pct =
                      totalCategoryProducts > 0
                        ? Math.round((cat.value / totalCategoryProducts) * 100)
                        : 0;
                    return (
                      <div
                        key={cat.name}
                        className="glass-tile rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                CHART_COLORS[idx % CHART_COLORS.length],
                            }}
                          />
                          <span className="text-xs font-bold text-slate-700 truncate">
                            {cat.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-black text-slate-900 tabular-nums">
                            {cat.value}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 tabular-nums w-8 text-right">
                            {pct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-xs font-bold text-slate-400">
                No product categories available yet.
              </div>
            )}
          </div>
        </div>

        {/* RECENT BILLS GLASS TABLE */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-black text-slate-900">
                {filterBySelectedDate
                  ? `Bills on ${selectedDateKey}`
                  : "Recent Bills"}
              </h2>
              {filterBySelectedDate && (
                <button
                  type="button"
                  onClick={() => setFilterBySelectedDate(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 text-[10px] font-black uppercase tracking-wider hover:bg-rose-500/20 transition cursor-pointer"
                >
                  Clear Date Filter
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate("/billing")}
              className="text-xs font-black text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              View All Bills
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {displayedBills.length > 0 ? (
            <div className="space-y-2.5">
              {displayedBills.map((bill) => (
                <div
                  key={bill.id}
                  onClick={() => navigate(`/orders/${bill.id}`)}
                  className="glass-tile rounded-2xl px-4 py-3 flex items-center justify-between gap-4 hover:bg-white/90 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/80 border border-white flex items-center justify-center text-slate-400 group-hover:text-rose-600 transition-colors shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-slate-900 uppercase tracking-tight">
                          #ORD-0{bill.id}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-700">
                          {bill.status || "Paid"}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-500 truncate">
                        {bill.customer_name || "Guest User"}
                        {bill.customer_phone ? ` • ${bill.customer_phone}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-slate-900 tabular-nums">
                      {formatINR(bill.total_amount)}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-400">
                      {new Date(bill.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-tile rounded-2xl py-10 text-center text-xs font-bold uppercase tracking-widest text-slate-400">
              {filterBySelectedDate
                ? "No bills recorded on this date"
                : "No sales found"}
            </div>
          )}
        </div>
    </div>
  );
};

export default Dashboard;
