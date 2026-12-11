import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const AdminLayout = () => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isLargeScreen, setIsLargeScreen] = useState(
        window.innerWidth >= 1024
    );

    useEffect(() => {
        const handleResize = () => {
            const isLg = window.innerWidth >= 1024;
            setIsLargeScreen(isLg);
            if (isLg) setSidebarOpen(false);
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return (
        <div className="admin-root relative flex min-h-screen bg-gradient-to-br from-rose-100/70 via-slate-100 to-sky-100/85 text-slate-900 overflow-x-hidden">
            {/* Shared Ambient Glass Backdrop */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
                <div className="absolute -top-28 -left-24 w-[30rem] h-[30rem] rounded-full bg-rose-300/35 blur-3xl" />
                <div className="absolute top-1/4 -right-24 w-[28rem] h-[28rem] rounded-full bg-sky-300/35 blur-3xl" />
                <div className="absolute top-1/2 left-1/3 w-[24rem] h-[24rem] rounded-full bg-violet-300/25 blur-3xl" />
                <div className="absolute -bottom-28 left-1/4 w-[28rem] h-[28rem] rounded-full bg-amber-200/35 blur-3xl" />
            </div>

            {/* Sidebar */}
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                collapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            />

            {/* Main Content */}
            <div
                className={`
          relative z-10 flex flex-col flex-1 min-w-0 min-h-screen
          transition-all duration-300 ease-in-out
          ${isLargeScreen ? (sidebarCollapsed ? "lg:ml-20" : "lg:ml-72") : ""}
        `}
            >
                {/* Header */}
                <div className="h-20 shrink-0">
                    <Header
                        onMenuClick={() => setSidebarOpen(true)}
                        isLargeScreen={isLargeScreen}
                        sidebarCollapsed={sidebarCollapsed}
                    />
                </div>

                {/* Page Content */}
                <main className="flex-1 p-4 sm:p-5 lg:p-6 overflow-y-auto">
                    <div className="glass-container">
                        <Outlet />
                    </div>
                </main>

                {/* Footer */}
                <footer className="glass-footer text-center py-4 mt-10 text-sm text-slate-400">
                    © {new Date().getFullYear()} Q-Techx Solutions. All rights reserved.
                </footer>

            </div>
        </div>
    );
};

export default AdminLayout;
