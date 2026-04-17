/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Home, MessageSquare, PlusCircle, Settings, LogOut, Database } from "lucide-react";
import { motion } from "motion/react";
import { logout } from "../lib/firebase";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", icon: Home, label: "Dashboard" },
    { id: "comments", icon: MessageSquare, label: "Comments" },
    { id: "channels", icon: PlusCircle, label: "Channels" },
    { id: "settings", icon: Settings, label: "Settings" },
  ];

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

      <div className="p-6 border-t border-white/5 bg-white/[0.01]">
        <button 
          onClick={() => logout()}
          className="flex items-center space-x-3 text-gray-600 hover:text-red-400 transition-colors w-full group"
        >
          <LogOut size={16} className="group-hover:rotate-12 transition-transform" />
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold">Terminate Session</span>
        </button>
      </div>
    </div>
  );
}

