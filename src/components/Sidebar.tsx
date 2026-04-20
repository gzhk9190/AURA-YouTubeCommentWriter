/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Home, MessageSquare, PlusCircle, Settings, PlayCircle, LogOut } from "lucide-react";
import { motion } from "motion/react";
import { auth } from "../lib/firebase";
import { UserProfile } from "../types";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserProfile | null;
}

export function Sidebar({ activeTab, setActiveTab, user }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", icon: Home, label: "Dashboard" },
    { id: "videos", icon: PlayCircle, label: "Videos" },
    { id: "comments", icon: MessageSquare, label: "Comments" },
    { id: "channels", icon: PlusCircle, label: "Channels" },
    { id: "settings", icon: Settings, label: "Settings" },
  ];

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  return (
    <div className="w-64 bg-bg-dark text-white h-screen flex flex-col border-r border-white/5">
      <div className="p-8">
        <h1 className="text-2xl font-black tracking-tighter italic text-gradient leading-none">AURA</h1>
        <p className="text-[10px] text-gray-600 font-mono mt-2 uppercase tracking-[0.2em] font-bold">Architect Layer</p>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 relative group ${
                isActive
                  ? "bg-white/5 text-white"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/[0.02]"
              }`}
            >
              <Icon size={18} className={isActive ? "text-brand-pink" : "group-hover:text-brand-purple transition-colors"} />
              <span className="text-xs font-medium tracking-tight uppercase">{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="active-pill-glow"
                  className="absolute left-0 w-1 h-6 bg-brand-gradient rounded-full blur-[2px]"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 space-y-2 border-t border-white/5 bg-white/[0.01]">
        {user && (
          <>
            <button 
              onClick={() => setActiveTab("profile")}
              className={`w-full flex items-center space-x-4 p-3 rounded-2xl transition-all duration-300 border ${
                activeTab === "profile" 
                  ? "bg-white/10 border-brand-purple shadow-lg shadow-brand-purple/10" 
                  : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
              }`}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} className="w-10 h-10 rounded-full object-cover shadow-lg shrink-0" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-black shadow-lg shadow-brand-purple/20 shrink-0">
                  {user.displayName ? user.displayName[0].toUpperCase() : user.email.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 text-left">
                <p className="text-[11px] font-bold tracking-tight truncate">{user.displayName || user.email}</p>
                <p className="text-[8px] text-gray-500 font-mono uppercase tracking-widest mt-0.5">
                  {user.subscription.tier} OPERATOR
                </p>
              </div>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 py-2 text-[10px] text-gray-600 hover:text-gray-400 font-mono uppercase tracking-[0.2em] transition-colors"
            >
              <LogOut size={12} />
              <span>Terminate Session</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

