import React from "react";
import { useNavigate } from "react-router-dom";
import { Printer, Settings, Database, ArrowUpRight, Sliders } from "lucide-react";

const More = () => {
  const navigate = useNavigate();

  const cards = [
    {
      title: "Printer Configuration",
      desc: "Setup and manage thermal & billing printers",
      badge: "Hardware",
      icon: Printer,
      path: "/printer",
      accent: "from-[#D1225B] to-[#F25C27]",
      tint: "from-rose-500/[0.09] via-white/70 to-orange-400/[0.08]",
      iconShadow: "shadow-rose-500/30",
    },
    {
      title: "Printer Settings",
      desc: "Customize invoice print layout & paper behavior",
      badge: "Layout",
      icon: Settings,
      path: "/printer-settings",
      accent: "from-blue-600 to-indigo-600",
      tint: "from-blue-500/[0.09] via-white/70 to-indigo-400/[0.08]",
      iconShadow: "shadow-blue-500/30",
    },
    {
      title: "GST Settings",
      desc: "Configure GST slabs, tax rates & billing rules",
      badge: "Taxation",
      icon: Database,
      path: "/gst-settings",
      accent: "from-emerald-500 to-teal-500",
      tint: "from-emerald-500/[0.09] via-white/70 to-teal-400/[0.08]",
      iconShadow: "shadow-emerald-500/30",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 min-h-screen pb-20">
      {/* HEADER */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] text-[#D1225B] font-black uppercase tracking-[0.2em]">
            Advanced Configuration Panel
          </p>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            More Settings
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl glass-tile text-xs font-bold text-slate-700 self-start sm:self-auto">
          <Sliders className="w-4 h-4 text-[#D1225B]" />
          <span>{cards.length} Modules</span>
        </div>
      </div>

      {/* CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.path}
              onClick={() => navigate(card.path)}
              className={`
                relative overflow-hidden rounded-3xl p-6
                bg-gradient-to-br ${card.tint} backdrop-blur-2xl
                border border-white/90
                shadow-[0_10px_30px_-10px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)]
                hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-14px_rgba(15,23,42,0.16)]
                transition-all duration-300 cursor-pointer group flex flex-col justify-between gap-6
              `}
            >
              <div
                className={`pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-gradient-to-br ${card.accent} opacity-20 group-hover:opacity-30 blur-2xl transition-opacity`}
              />

              {/* TOP: ICON & BADGE */}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div
                  className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-lg ${card.iconShadow} ring-2 ring-white/70 group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <span className="px-3 py-1 rounded-full glass-tile text-[10px] font-black uppercase tracking-widest text-slate-600">
                  {card.badge}
                </span>
              </div>

              {/* BODY */}
              <div className="relative z-10 space-y-1.5">
                <div className={`w-7 h-1 rounded-full bg-gradient-to-r ${card.accent}`} />
                <h2 className="text-lg font-black text-slate-900 leading-tight pt-1">
                  {card.title}
                </h2>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  {card.desc}
                </p>
              </div>

              {/* FROSTED FOOTER */}
              <div className="relative z-10 flex items-center justify-between bg-white/65 backdrop-blur-md border border-white/90 rounded-2xl px-4 py-2.5 text-xs">
                <span className="font-black uppercase tracking-wider text-slate-700 group-hover:text-[#D1225B] transition-colors">
                  Open Panel
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#D1225B] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default More;
