/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile } from "../types";
import { Coins, Zap } from "lucide-react";

interface HeaderProps {
  user: UserProfile;
}

export function Header({ user }: HeaderProps) {
  const daysToRenewal = Math.ceil((new Date(user.subscription.renewalDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));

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
        <div className="text-right">
          <p className="text-xs font-bold tracking-tight">{user.email}</p>
          <p className="text-[9px] text-gray-500 font-mono uppercase tracking-widest">RENEWAL: {daysToRenewal}D</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-black shadow-lg shadow-brand-purple/20">
          {user.email.slice(0, 2).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
