/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { UserProfile } from "../../types";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { User, Shield, Zap, Sparkles, Save, CheckCircle2, Coins, LogOut } from "lucide-react";
import { motion } from "motion/react";
import { logout } from "../../lib/firebase";

interface SettingsProps {
  user: UserProfile;
}

export function Settings({ user }: SettingsProps) {
  const [tone, setTone] = useState(user.persona?.tone || "Witty & Supportive");
  const [signature, setSignature] = useState(user.persona?.signature || "");
  const [customInstructions, setCustomInstructions] = useState(user.persona?.customInstructions || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSavePersona = async () => {
    setSaving(true);
    try {
      const profileRef = doc(db, 'profiles', user.id);
      await updateDoc(profileRef, {
        persona: {
          tone,
          signature,
          customInstructions
        }
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Failed to save persona:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-12 pb-20">
      <div>
        <h2 className="text-4xl font-black tracking-tight italic uppercase">System Control</h2>
        <p className="text-gray-500 font-mono text-xs mt-1 uppercase tracking-widest">Architectural Parameters & Identity</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-card-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-brand-pink/10 transition-colors" />
            
            <div className="flex items-center space-x-5 mb-10 relative z-10">
              <div className="w-16 h-16 bg-brand-gradient rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-brand-purple/20 transition-transform group-hover:rotate-6">
                {user.email[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-white truncate text-lg">{user.email}</h4>
                <p className="text-[10px] text-gray-600 font-mono tracking-widest uppercase font-bold">NODE ID: {user.id.slice(0, 8)}</p>
              </div>
            </div>
            
            <div className="space-y-3 relative z-10">
              <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                <div className="flex items-center space-x-2 text-[10px] text-gray-600 uppercase font-mono tracking-widest font-black">
                  <Shield size={14} className="text-brand-purple" />
                  <span>Security Tier</span>
                </div>
                <span className="text-sm font-black text-white">{user.subscription.tier}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                <div className="flex items-center space-x-2 text-[10px] text-gray-600 uppercase font-mono tracking-widest font-black">
                  <Zap size={14} className="text-brand-pink" />
                  <span>Linked Sockets</span>
                </div>
                <span className="text-sm font-black text-white">{user.subscription.maxChannels} MAX</span>
              </div>
            </div>
            
            <button className="w-full mt-10 py-4 bg-white text-black text-xs font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-brand-purple hover:text-white transition-all shadow-xl">
              Elevate Permissions
            </button>
          </div>

          <div className="bg-card-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group">
             <div className="absolute bottom-0 left-0 w-32 h-32 bg-brand-pink/5 rounded-full blur-3xl -ml-16 -mb-16" />
            <h4 className="font-black text-sm mb-6 flex items-center space-x-3 uppercase tracking-widest italic group-hover:text-brand-pink transition-colors relative z-10">
              <Coins size={20} className="text-brand-pink fill-brand-pink/10" />
              <span>Token Economy</span>
            </h4>
            <div className="flex justify-between items-end mb-4 relative z-10">
              <p className="text-4xl font-black text-white">{user.subscription.totalTokens - user.subscription.usedTokens}</p>
              <p className="text-[10px] text-gray-600 font-mono uppercase tracking-widest mb-1 font-bold">Credits Available</p>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden relative z-10">
               <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(user.subscription.usedTokens / user.subscription.totalTokens) * 100}%` }}
                className="h-full bg-brand-gradient"
               />
            </div>
          </div>
        </div>

        {/* Persona Config */}
        <div className="lg:col-span-2">
          <div className="bg-card-dark p-10 rounded-[32px] border border-white/5 shadow-2xl space-y-10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-purple/[0.03] rounded-full blur-[100px] -mr-32 -mt-32" />
            
            <h4 className="text-2xl font-black mb-8 flex items-center space-x-3 uppercase italic tracking-tight">
              <Sparkles size={24} className="text-brand-pink fill-brand-pink/20" />
              <span className="text-gradient">AI Neural Persona</span>
            </h4>
            
            <div className="space-y-8 relative z-10">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black">Cognitive Tone</label>
                <input 
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  placeholder="e.g. Professional, Witty, Relatable"
                  className="w-full px-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all text-sm font-medium text-white placeholder:text-gray-800"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black">Transmission Signature</label>
                <input 
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="e.g. - Team AUTH"
                  className="w-full px-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all text-sm font-medium text-white placeholder:text-gray-800"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black">Heuristic Directives</label>
                <textarea 
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  rows={6}
                  placeholder="Tell AUTH how to behave. Example: Always mention the next video is coming out on Friday. Never use emojis."
                  className="w-full px-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all resize-none text-sm font-medium text-white placeholder:text-gray-800 leading-relaxed"
                />
                <p className="text-[9px] text-gray-700 mt-4 italic font-mono uppercase tracking-widest">Injection logic: Active architectural context</p>
              </div>
            </div>

            <div className="pt-10 flex items-center justify-between border-t border-white/5">
              <div className="flex items-center space-x-3">
                {saved && (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center space-x-2 text-green-500 text-[10px] font-black uppercase tracking-widest bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20"
                  >
                    <CheckCircle2 size={14} />
                    <span>Sync Complete</span>
                  </motion.div>
                )}
              </div>
              <button 
                onClick={handleSavePersona}
                disabled={saving}
                className="flex items-center space-x-3 px-10 py-4 bg-brand-gradient text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-xl shadow-brand-purple/20 disabled:opacity-50"
              >
                {saving ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                    <Save size={18} />
                  </motion.div>
                ) : (
                  <Save size={18} />
                )}
                <span>Write to Memory</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-12 border-t border-white/5 flex justify-center">
        <button 
          onClick={() => logout()}
          className="flex items-center space-x-3 px-8 py-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-500/20 transition-all group"
        >
          <LogOut size={16} className="group-hover:rotate-12 transition-transform" />
          <span>Terminate Operator Session</span>
        </button>
      </div>
    </div>
  );
}
