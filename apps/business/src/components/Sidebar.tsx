import React from "react";

export interface MenuItem {
  label: string;
  icon: string;
  value: string;
}

interface SidebarProps {
  brandText: string;
  menuItems: MenuItem[];
  activeTab: string;
  onTabChange: (value: any) => void;
  user: {
    name: string;
    username?: string;
    email: string;
    role: string;
    image?: string;
  } | null;
  onLogout: () => void;
}

export function Sidebar({
  brandText,
  menuItems,
  activeTab,
  onTabChange,
  user,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="w-64 bg-surface-container-low border-r border-outline-variant flex-shrink-0 hidden md:flex flex-col h-full z-10 relative shadow-[4px_0_24px_-8px_rgba(49,103,97,0.08)]">
      <div className="p-container-margin h-20 flex items-center shrink-0">
        <span className="text-title-md font-bold text-primary tracking-tight">{brandText}</span>
      </div>

      <nav className="flex-1 px-container-margin py-base overflow-y-auto space-y-2">
        {menuItems.map((item) => {
          const isActive = activeTab === item.value;
          return (
            <button
              key={item.value}
              onClick={() => onTabChange(item.value)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${
                isActive
                  ? "bg-teal-muted text-primary font-bold"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="text-body-md">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-8 pb-2">
          <span className="text-label-caps text-outline px-3 uppercase text-[10px] tracking-wider font-semibold">Account</span>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors text-left"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="text-body-md">Log out</span>
        </button>
      </nav>

      {user && (
        <div className="p-container-margin border-t border-outline-variant shrink-0">
          <div className="flex items-center gap-3 bg-surface-container rounded-xl p-3 shadow-sm border border-outline-variant/30">
            <div className="w-10 h-10 rounded-full bg-surface-tint overflow-hidden flex-shrink-0 relative flex items-center justify-center text-white font-bold text-sm">
              {user.image ? (
                <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-tertiary-fixed-dim border-2 border-surface-container rounded-full"></div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-body-md font-semibold text-on-surface truncate leading-tight">{user.name}</p>
              <p className="text-label-caps text-outline truncate text-[10px] uppercase mt-0.5">{user.role}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
