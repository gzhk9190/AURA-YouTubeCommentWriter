/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile } from "../types";
import { Coins, Zap, Flame } from "lucide-react";

interface HeaderProps {
  user: UserProfile;
}

export function Header({ user }: HeaderProps) {
  return (
    <header className="h-20 bg-bg-dark border-b border-white/5 flex items-center justify-between px-8">
      <div className="flex items-center space-x-4">
        <h2 className="text-xs font-mono font-medium text-gray-500 uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full">
          {user.subscription.tier} OPERATOR
        </h2>
        <div className="flex items-center space-x-2 border border-white/10 px-3 py-1.5 rounded-full">
          <Zap size={14} className="text-brand-pink fill-brand-pink/20" />
          <span className="text-[10px] font-mono font-medium text-gray-300 uppercase tracking-tight">
            SYNC: {user.subscription.usedTokens} / {user.subscription.totalTokens} CREDITS
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2 border border-brand-purple/20 px-4 py-1.5 rounded-full bg-brand-purple/5 shadow-lg shadow-brand-purple/5">
           <Flame size={14} className="text-brand-purple fill-brand-purple/20 animate-pulse" />
           <span className="text-[10px] text-brand-purple font-black uppercase tracking-[0.2em]">{user.streak} DAY STREAK</span>
        </div>
      </div>
    </header>
  );
}
