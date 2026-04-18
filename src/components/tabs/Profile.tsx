/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { UserProfile, SubscriptionTier } from "../../types";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { User, Mail, Camera, Save, CheckCircle2, ShieldCheck, Zap, Star, Shield, CreditCard } from "lucide-react";
import { motion } from "motion/react";

interface ProfileProps {
  user: UserProfile;
}

const TIER_CONFIG: Record<SubscriptionTier, { 
  maxChannels: number; 
  totalTokens: number; 
  description: string;
  monthlyPrice: number;
  originalMonthlyPrice?: number;
  yearlyPrice: number;
  originalYearlyPrice?: number;
}> = {
  STARTER: { 
    maxChannels: 1, 
    totalTokens: 20, 
    description: "Basic interception node for solo operators.",
    monthlyPrice: 0,
    yearlyPrice: 0
  },
  PRO: { 
    maxChannels: 5, 
    totalTokens: 500, 
    description: "Enhanced neural capacity for growing networks.",
    monthlyPrice: 24,
    originalMonthlyPrice: 49,
    yearlyPrice: 240,
    originalYearlyPrice: 490
  },
  ULTIMATE: { 
    maxChannels: 20, 
    totalTokens: 2000, 
    description: "Unlimited grid access for master architects.",
    monthlyPrice: 59,
    originalMonthlyPrice: 129,
    yearlyPrice: 590,
    originalYearlyPrice: 1290
  }
};

export function Profile({ user }: ProfileProps) {
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [tier, setTier] = useState<SubscriptionTier>(user.subscription.tier);
  const [billingInterval, setBillingInterval] = useState<'MONTHLY' | 'YEARLY'>(user.subscription.billingInterval || 'MONTHLY');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stripeOnline, setStripeOnline] = useState<boolean | null>(null);

  useState(() => {
    // Check Stripe availability on mount
    fetch("/api/stripe/status")
      .then(res => res.json())
      .then(data => setStripeOnline(data.online))
      .catch(() => setStripeOnline(false));
  });

  const handleUpgrade = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          tier,
          interval: billingInterval
        })
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Failed to initiate grid transaction.");
      }
    } catch (error: any) {
      console.error("Stripe Checkout Error:", error);
      setError(error.message);
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const config = TIER_CONFIG[tier];
      const profileRef = doc(db, 'profiles', user.id);
      await updateDoc(profileRef, {
        displayName,
        avatarUrl,
        subscription_tier: tier,
        max_channels: config.maxChannels,
        total_tokens: config.totalTokens,
        billing_interval: billingInterval
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-12 pb-20">
      <div>
        <h2 className="text-4xl font-black tracking-tight italic uppercase">Operator Profile</h2>
        <p className="text-gray-500 font-mono text-xs mt-1 uppercase tracking-widest">Network Identity & Grid Credentials</p>
      </div>

      <div className="max-w-3xl mx-auto">
        <div className="bg-card-dark rounded-[40px] border border-white/5 shadow-2xl overflow-hidden relative group">
          <div className="absolute top-0 right-0 w-80 h-80 bg-brand-purple/5 rounded-full blur-[100px] -mr-40 -mt-40 transition-colors group-hover:bg-brand-pink/10" />
          
          <div className="p-12 space-y-10 relative z-10">
            {/* Avatar Section */}
            <div className="flex flex-col items-center space-y-6">
              <div className="relative group/avatar">
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt="Profile" 
                    referrerPolicy="no-referrer"
                    className="w-32 h-32 rounded-[32px] object-cover ring-4 ring-white/5 shadow-2xl group-hover/avatar:scale-105 transition-transform duration-500" 
                  />
                ) : (
                  <div className="w-32 h-32 bg-brand-gradient rounded-[32px] flex items-center justify-center text-white text-4xl font-black shadow-2xl group-hover/avatar:scale-105 transition-transform duration-500">
                    {displayName ? displayName[0].toUpperCase() : user.email[0].toUpperCase()}
                  </div>
                )}
                <div className="absolute bottom-0 right-0 p-2 bg-white text-black rounded-xl shadow-lg translate-x-1/4 translate-y-1/4">
                  <Camera size={16} />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-black tracking-tight uppercase italic">{displayName || "Anonymous Operator"}</h3>
                <p className="text-[10px] text-gray-500 font-mono tracking-widest uppercase mt-1">{user.subscription.tier} AUTHENTICATED</p>
              </div>
            </div>

            {/* Form Section */}
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black flex items-center space-x-2">
                    <User size={12} />
                    <span>Display Name</span>
                  </label>
                  <input 
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all text-sm font-medium text-white placeholder:text-gray-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black flex items-center space-x-2">
                    <Mail size={12} />
                    <span>System Email</span>
                  </label>
                  <input 
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-6 py-4 bg-white/[0.01] border border-white/5 rounded-2xl text-sm font-medium text-gray-600 cursor-not-allowed italic"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 mb-3 block font-black flex items-center space-x-2">
                  <Camera size={12} />
                  <span>Avatar Grid URL</span>
                </label>
                <input 
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-6 py-4 bg-white/[0.02] border border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all text-sm font-medium text-white placeholder:text-gray-800 font-mono"
                />
                <p className="text-[9px] text-gray-700 mt-4 italic font-mono uppercase tracking-widest">External image node required for custom rendering</p>
              </div>

              {/* Plan Selection */}
              <div className="pt-8 space-y-8">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 block font-black flex items-center space-x-2">
                    <Shield size={12} />
                    <span>Subscription Node Level</span>
                  </label>
                  
                  <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10">
                    <button 
                      onClick={() => setBillingInterval('MONTHLY')}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                        billingInterval === 'MONTHLY' ? "bg-white text-black shadow-lg" : "text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      Monthly
                    </button>
                    <button 
                      onClick={() => setBillingInterval('YEARLY')}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all relative ${
                        billingInterval === 'YEARLY' ? "bg-white text-black shadow-lg" : "text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      Yearly
                      <span className="absolute -top-2 -right-2 bg-brand-pink text-white text-[7px] px-1.5 py-0.5 rounded-full ring-2 ring-bg-dark font-black">
                        -20%
                      </span>
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(Object.keys(TIER_CONFIG) as SubscriptionTier[]).map((t) => {
                    const isActive = tier === t;
                    const config = TIER_CONFIG[t];
                    const Icon = t === 'STARTER' ? Zap : t === 'PRO' ? Star : Shield;
                    const price = billingInterval === 'MONTHLY' ? config.monthlyPrice : config.yearlyPrice;
                    const originalPrice = billingInterval === 'MONTHLY' ? config.originalMonthlyPrice : config.originalYearlyPrice;
                    
                    return (
                      <button
                        key={t}
                        onClick={() => setTier(t)}
                        className={`p-6 rounded-3xl border text-left transition-all duration-300 relative overflow-hidden group/plan flex flex-col h-full ${
                          isActive 
                            ? "bg-white/[0.05] border-brand-purple shadow-xl shadow-brand-purple/10" 
                            : "bg-white/[0.02] border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-4 ${
                          isActive ? "bg-brand-gradient text-white" : "bg-white/5 text-gray-500"
                        }`}>
                          <Icon size={16} />
                        </div>
                        <h4 className={`text-sm font-black tracking-tight mb-2 uppercase ${isActive ? "text-white" : "text-gray-400"}`}>
                          {t}
                        </h4>
                        
                        <div className="mb-4 flex flex-col">
                          {originalPrice && (
                            <span className="text-[10px] text-gray-700 line-through font-mono decoration-brand-pink/50 tracking-widest mb-0.5">
                              ${originalPrice}
                            </span>
                          )}
                          <div className="flex items-baseline">
                            <span className={`text-2xl font-black ${isActive ? "text-white" : "text-gray-400"}`}>${price}</span>
                            <span className="text-[10px] text-gray-600 font-mono ml-1 uppercase">/{billingInterval === 'MONTHLY' ? 'mo' : 'yr'}</span>
                          </div>
                        </div>

                        <p className="text-[10px] text-gray-600 leading-relaxed font-medium mb-6">
                          {config.description}
                        </p>
                        
                        <div className="flex items-center space-x-3 mt-auto pt-4 border-t border-white/5 w-full">
                          <div className="flex flex-col">
                            <span className={`text-[9px] font-black italic ${isActive ? "text-brand-pink" : "text-gray-700"}`}>
                              {config.maxChannels} SLOTS
                            </span>
                          </div>
                          <div className="w-1 h-1 bg-white/10 rounded-full" />
                          <div className="flex flex-col">
                            <span className={`text-[9px] font-black italic ${isActive ? "text-brand-purple" : "text-gray-700"}`}>
                              {config.totalTokens} CREDITS
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-10 flex items-center justify-between border-t border-white/5">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2 bg-brand-purple/10 px-4 py-2 rounded-xl border border-brand-purple/20">
                  <ShieldCheck size={14} className="text-brand-purple" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-brand-purple">Identity Verified</span>
                </div>
                {saved && (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center space-x-2 text-green-500 text-[10px] font-black uppercase tracking-widest bg-green-500/10 px-4 py-2 rounded-xl border border-green-500/20"
                  >
                    <CheckCircle2 size={14} />
                    <span>Database Synced</span>
                  </motion.div>
                )}
                {error && (
                  <div className="text-red-500 text-[9px] font-mono italic uppercase max-w-[200px] truncate">
                    ERR: {error}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-6">
                <div className="flex flex-col items-end">
                  <span className="text-[8px] text-gray-700 font-mono uppercase tracking-widest mb-1">Grid Transaction Node</span>
                  <div className="flex items-center space-x-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${stripeOnline === true ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : stripeOnline === false ? 'bg-red-500' : 'bg-gray-700'}`} />
                    <span className={`text-[9px] font-black uppercase tracking-widest ${stripeOnline === true ? 'text-green-500' : stripeOnline === false ? 'text-red-500' : 'text-gray-700'}`}>
                      {stripeOnline === true ? 'Online' : stripeOnline === false ? 'Offline' : 'Syncing...'}
                    </span>
                  </div>
                </div>
              </div>
                
              {tier === 'STARTER' ? (
                <button 
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="flex items-center space-x-3 px-12 py-4 bg-brand-gradient text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-xl shadow-brand-purple/20 disabled:opacity-50"
                >
                  {saving ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                      <Save size={18} />
                    </motion.div>
                  ) : (
                    <Save size={18} />
                  )}
                  <span>Update Neural ID</span>
                </button>
              ) : (
                <button 
                  onClick={handleUpgrade}
                  disabled={saving}
                  className="flex items-center space-x-3 px-12 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-xl shadow-white/10 disabled:opacity-50"
                >
                  {saving ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                      <CreditCard size={18} />
                    </motion.div>
                  ) : (
                    <CreditCard size={18} />
                  )}
                  <span>Initiate Upgrade</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
