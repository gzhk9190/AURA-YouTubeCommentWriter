/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { Sparkles, Zap, Shield, Globe, ArrowRight, Play } from "lucide-react";
import { loginWithGoogle } from "../lib/firebase";

export function LandingPage() {
  const tiers = [
    {
      name: "Starter",
      price: "$0",
      description: "For hobbyists and explorers",
      features: ["1 YouTube Channel", "20 Tokens/month", "Basic Witty AI", "Comment History"],
      tokens: 20
    },
    {
      name: "Pro",
      price: "$50",
      description: "For growing creators",
      features: ["3 YouTube Channels", "500 Tokens/month", "Premium AI Persona", "Thumbnail Tool", "Priority Quota"],
      tokens: 500,
      featured: true
    },
    {
      name: "Ultimate",
      price: "$250",
      description: "For media powerhouses",
      features: ["10 YouTube Channels", "3000 Tokens/month", "Advanced Relationship AI", "API Access", "Dedicated Success Manager"],
      tokens: 3000
    }
  ];

  return (
    <div className="bg-bg-dark text-white min-h-screen font-sans selection:bg-brand-purple selection:text-white">
      {/* Hero Section */}
      <nav className="flex justify-between items-center px-8 py-6 border-b border-white/5 bg-bg-dark/80 backdrop-blur-md sticky top-0 z-50">
        <h1 className="text-2xl font-bold italic tracking-tighter">AURA</h1>
        <button 
          onClick={() => loginWithGoogle()}
          className="text-sm font-medium border border-white/10 px-6 py-2 rounded-full hover:bg-white/5 transition-colors"
        >
          Sign In
        </button>
      </nav>

      <main>
        <div className="max-w-7xl mx-auto px-8 py-32 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-flex items-center space-x-2 border border-brand-purple/20 bg-brand-purple/5 text-brand-purple px-4 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase mb-10">
              <Sparkles size={14} className="fill-brand-purple/20" />
              <span>AI-Powered YouTube Engagement</span>
            </span>
            <h1 className="text-6xl md:text-8xl font-bold tracking-tight leading-[1.05] mb-8">
              Turn Comments Into <br /> <span className="text-gradient">Relationships.</span>
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-14 leading-relaxed font-light">
              AURA writes witty, human-like replies to your YouTube comments — saving you 25+ hours a week while building real audience loyalty.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <button 
                onClick={() => loginWithGoogle()}
                className="px-10 py-5 bg-brand-gradient text-white font-bold rounded-2xl hover:scale-105 transition-transform flex items-center space-x-3 shadow-2xl shadow-brand-purple/20"
              >
                <span>Start Free — 20 Replies/Month</span>
                <ArrowRight size={20} />
              </button>
              <button 
                className="px-10 py-5 bg-transparent text-white font-bold rounded-2xl border border-white/10 hover:bg-white/5 transition-all text-sm"
              >
                See It In Action
              </button>
            </div>
          </motion.div>
        </div>

        {/* Bento Grid Features */}
        <div id="features" className="max-w-7xl mx-auto px-8 py-24 border-t border-white/5">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4 text-gradient">Master Your Direct Reality.</h2>
            <p className="text-gray-400 font-light max-w-xl mx-auto">Neural tools designed for creators who value depth and efficiency over robotic automation.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 auto-rows-[240px]">
            <div className="md:col-span-8 bg-card-dark rounded-[32px] border border-white/5 p-8 flex flex-col justify-end group hover:border-brand-purple/20 transition-all">
              <div className="mb-auto">
                <Zap className="text-brand-purple mb-4" size={32} />
              </div>
              <h3 className="text-2xl font-bold mb-2">Neural Persona Mapping</h3>
              <p className="text-sm text-gray-400 leading-relaxed max-w-md">Our AI doesn't just reply — it inherits your specific sarcasm, empathy, and tone. It's your digital twin in the comment section.</p>
            </div>
            
            <div className="md:col-span-4 bg-brand-gradient rounded-[32px] p-8 flex flex-col justify-between">
              <Globe className="text-white" size={32} />
              <div>
                <h3 className="text-2xl font-bold mb-2">Global Scale</h3>
                <p className="text-sm text-white/80">Manage 10+ channels from a single neural interface. Synchronization at the speed of thought.</p>
              </div>
            </div>

            <div className="md:col-span-4 bg-card-dark rounded-[32px] border border-white/5 p-8 flex flex-col justify-between hover:border-brand-pink/20 transition-all">
              <div className="w-12 h-12 bg-brand-pink/10 rounded-2xl flex items-center justify-center text-brand-pink mb-4">
                <Shield size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-1">Vault Security</h3>
                <p className="text-xs text-gray-500">Enterprise-grade OAuth 2.0. Your access remains strictly yours.</p>
              </div>
            </div>

            <div className="md:col-span-8 bg-card-dark rounded-[32px] border border-white/5 p-8 flex items-center space-x-10 hover:border-brand-purple/20 transition-all">
              <div className="flex-1">
                <h3 className="text-2xl font-bold mb-2">In-Browser Synthesis</h3>
                <p className="text-sm text-gray-400">Low-latency generation directly in your dashboard. Inspect, approve, and deploy with one click.</p>
              </div>
              <div className="hidden md:block w-48 h-32 bg-bg-dark rounded-2xl border border-white/5 overflow-hidden">
                <div className="w-full h-2 bg-white/5 mb-2" />
                <div className="space-y-1 p-3">
                  <div className="w-1/2 h-1 bg-brand-purple/40 rounded-full" />
                  <div className="w-3/4 h-1 bg-white/10 rounded-full" />
                  <div className="w-2/3 h-1 bg-white/10 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Workflow Section */}
        <div className="py-24 bg-white text-black">
          <div className="max-w-7xl mx-auto px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] mb-4 block">How AURA Works</span>
                <h2 className="text-4xl md:text-6xl font-bold tracking-tighter leading-[0.95] mb-8">Synchronize. <br />Synthesize. <br />Deploy.</h2>
                <div className="space-y-8">
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">1</div>
                    <div>
                      <h4 className="font-bold mb-1">Connect Channels</h4>
                      <p className="text-sm text-gray-600">Securely link your YouTube nodes via encrypted OAuth handshake.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">2</div>
                    <div>
                      <h4 className="font-bold mb-1">Fetch Transmissions</h4>
                      <p className="text-sm text-gray-600">Our engine indexes your latest videos and pulls incoming engagement streams.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">3</div>
                    <div>
                      <h4 className="font-bold mb-1">AI Amplification</h4>
                      <p className="text-sm text-gray-600">Review AI-generated replies, customize them, and blast them back to YouTube.</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute -inset-4 bg-brand-gradient opacity-10 blur-3xl group-hover:opacity-20 transition-opacity" />
                <div className="relative bg-white rounded-[40px] border-8 border-gray-100 overflow-hidden shadow-2xl skew-y-3 hover:skew-y-0 transition-transform duration-700">
                   <div className="aspect-video bg-gray-50 flex items-center justify-center">
                      <Play className="text-brand-purple fill-brand-purple" size={64} />
                   </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div id="pricing" className="max-w-7xl mx-auto px-8 py-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {tiers.map((tier, i) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`flex flex-col p-8 rounded-[32px] border transition-all duration-300 ${
                  tier.featured 
                    ? "bg-white text-black border-white shadow-2xl scale-105" 
                    : "bg-card-dark text-white border-white/5 hover:border-brand-purple/20"
                }`}
              >
                <div className="mb-8">
                  <h3 className="text-xl font-bold">{tier.name}</h3>
                  <p className={`text-sm mt-2 ${tier.featured ? "text-gray-600" : "text-gray-500"}`}>{tier.description}</p>
                </div>
                <div className="text-5xl font-bold mb-8">
                  {tier.price}<span className="text-base font-normal opacity-40 ml-2">/mo</span>
                </div>
                <ul className="space-y-4 mb-12 flex-1">
                  {tier.features.map(feature => (
                    <li key={feature} className="flex items-start space-x-3">
                      <CheckCircle size={16} className={tier.featured ? "text-brand-purple" : "text-brand-purple"} />
                      <span className="text-sm font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => loginWithGoogle()}
                  className={`w-full py-4 rounded-xl font-bold transition-all ${
                    tier.featured 
                      ? "bg-black text-white hover:bg-gray-900" 
                      : "bg-white text-black hover:bg-gray-100"
                  }`}
                >
                  Acquire License
                </button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Stats Section */}
        <div className="border-y border-white/5 bg-card-dark/50 py-20">
          <div className="max-w-7xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-12 text-center font-mono">
            <div>
              <p className="text-white text-3xl font-bold mb-1">14M+</p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">Comments Synthesized</p>
            </div>
            <div>
              <p className="text-white text-3xl font-bold mb-1">32K</p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">Creators Active</p>
            </div>
            <div>
              <p className="text-white text-3xl font-bold mb-1">98%</p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">Contextual Accuracy</p>
            </div>
            <div>
              <p className="text-white text-3xl font-bold mb-1">2.4s</p>
              <p className="text-[10px] text-gray-600 uppercase tracking-widest font-bold">Processing Latency</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="px-8 py-16 border-t border-white/5 text-gray-600 text-xs">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <p>© 2026 AURA. Built for the Infinite Horizon.</p>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Twitter</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function CheckCircle({ size, className }: { size: number, className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
