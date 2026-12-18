import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LuLayoutDashboard, LuShoppingCart, LuWallet, LuBanknote, LuLogOut, LuMenu, LuX, LuPanelLeftClose, LuPanelLeftOpen, LuUserRound, LuUsers, LuCalendarCheck } from "react-icons/lu";
import useLogout from "../Hook/useLogout";
import useMyShowroom from "../Hook/useMyShowroom";

const links = [
  { to: "/", label: "Sales", icon: LuLayoutDashboard, end: true },
  { to: "/pos", label: "New sale (POS)", icon: LuShoppingCart },
  { to: "/team", label: "My team", icon: LuUsers },
  { to: "/attendance", label: "Attendance", icon: LuCalendarCheck },
  { to: "/account", label: "Account", icon: LuWallet },
  { to: "/closing-cash", label: "Closing cash", icon: LuBanknote },
  { to: "/profile", label: "Profile", icon: LuUserRound },
];

export default function AppShell() {
  const { logout } = useLogout();
  const mine = useMyShowroom();
  const location = useLocation();
  const [open, setOpen] = useState(false); // mobile drawer
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebarCollapsed") === "1");

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => { localStorage.setItem("sidebarCollapsed", collapsed ? "1" : "0"); }, [collapsed]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const width = collapsed ? "lg:w-[72px]" : "lg:w-60";
  const pad = collapsed ? "lg:pl-[72px]" : "lg:pl-60";

  return (
    <div className="min-h-screen bg-base-200">
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 bg-neutral text-neutral-content px-3 h-14 print:hidden">
        <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer">
          <LuMenu className="text-xl" />
        </button>
        <span className="font-semibold">Estarch <span className="text-green-400">Showroom</span></span>
      </header>

      {/* Backdrop (mobile) */}
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/50" onClick={() => setOpen(false)} aria-hidden="true" />}

      {/* Sidebar */}
      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-neutral text-neutral-content transition-transform duration-200 print:hidden ${width} ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-white/10 shrink-0">
          {!collapsed || open ? (
            <span className="font-semibold tracking-wide whitespace-nowrap">Estarch <span className="text-green-400">Showroom</span></span>
          ) : (
            <span className="font-bold text-green-400 mx-auto hidden lg:block">E</span>
          )}
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer">
            <LuX className="text-lg" />
          </button>
        </div>

        {mine?.showroom && (!collapsed || open) && (
          <div className="px-4 py-3 border-b border-white/10 text-xs">
            <div className="uppercase tracking-wide text-slate-400">Showroom</div>
            <div className="font-medium text-white truncate">{mine.showroom.name}</div>
          </div>
        )}
        <nav className="flex-1 overflow-y-auto p-2 space-y-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 h-10 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  isActive ? "bg-white/15 text-white shadow-[inset_3px_0_0_#22c55e]" : "text-slate-300 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "lg:justify-center lg:px-0" : ""}`
              }
            >
              <Icon className="text-lg shrink-0" aria-hidden="true" />
              <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-2 border-t border-white/10 space-y-1 shrink-0">
          {mine?.me && (
            <NavLink
              to="/profile"
              title={collapsed ? mine.me.fullName : undefined}
              className={`flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/10 ${collapsed ? "lg:justify-center" : ""}`}
            >
              <span className="h-8 w-8 shrink-0 rounded-full bg-white/15 grid place-items-center text-xs font-semibold" aria-hidden="true">
                {(mine.me.fullName || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}
              </span>
              <span className={`min-w-0 ${collapsed ? "lg:sr-only" : ""}`}>
                <span className="block text-sm text-white truncate">{mine.me.fullName}</span>
                <span className="block text-xs text-slate-400 truncate">{mine.me.mobile}</span>
              </span>
            </NavLink>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`hidden lg:flex w-full items-center gap-3 rounded-lg px-3 h-10 text-sm text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer ${collapsed ? "justify-center px-0" : ""}`}
          >
            {collapsed ? <LuPanelLeftOpen className="text-lg" /> : <LuPanelLeftClose className="text-lg" />}
            {!collapsed && <span>Collapse</span>}
          </button>
          <button
            type="button"
            onClick={() => logout()}
            title={collapsed ? "Log out" : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-3 h-10 text-sm text-slate-300 hover:bg-red-500/20 hover:text-red-200 cursor-pointer ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
          >
            <LuLogOut className="text-lg shrink-0" aria-hidden="true" />
            <span className={collapsed ? "lg:sr-only" : ""}>Log out</span>
          </button>
        </div>
      </aside>

      <main className={`p-4 transition-[padding] duration-200 print:p-0 print:pl-0 ${pad}`}>
        <div className="max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
