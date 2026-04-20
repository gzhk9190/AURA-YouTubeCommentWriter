/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion } from "motion/react";
import { YouTubeChannel, YouTubeComment } from "../../types";
import { AlertCircle, CheckCircle2, Clock, PlayCircle, Activity, Heart, ThumbsDown, MessageSquare, Zap, Loader2 } from "lucide-react";
import { auth } from "../../lib/firebase";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DashboardHomeProps {
  channels: YouTubeChannel[];
  comments: YouTubeComment[];
}

export function DashboardHome({ channels, comments }: DashboardHomeProps) {
  const [syncing, setSyncing] = useState(false);
  const pendingCount = comments.filter(c => c.replyStatus === 'PENDING').length;
  const postedCount = comments.filter(c => c.replyStatus === 'POSTED' || c.replyStatus === 'APPROVED').length;

  const sentimentData = [
    { name: 'Positive', value: comments.filter(c => c.sentiment === 'positive').length, color: '#22c55e' },
    { name: 'Neutral', value: comments.filter(c => c.sentiment === 'neutral').length, color: '#94a3b8' },
    { name: 'Negative', value: comments.filter(c => c.sentiment === 'negative').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const categories = ['question', 'praise', 'criticism', 'spam', 'other'];
  const categoryStats = categories.map(cat => ({
    name: cat,
    count: comments.filter(c => c.category === cat).length
  })).sort((a, b) => b.count - a.count);

  const handleSync = async () => {
    if (!auth.currentUser || syncing) return;
    setSyncing(true);
    try {
      await fetch('/api/sync/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: auth.currentUser.uid })
      });
    } catch (e) {
      console.error(e);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tight">Node Overview</h2>
          <p className="text-gray-500 font-mono text-xs mt-1 uppercase tracking-widest">Active Neural Streams Across the Grid</p>
        </div>
        <button 
          onClick={handleSync}
          disabled={syncing}
          className="px-8 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-brand-purple hover:text-white transition-all shadow-xl disabled:opacity-50 flex items-center space-x-2"
        >
          {syncing && <Loader2 size={14} className="animate-spin" />}
          <span>{syncing ? "Syncing Grid..." : "Neural Sync"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard label="Connected Nodes" value={channels.length} icon={PlayCircle} subtext="Across the AURA grid" />
        <StatsCard label="Active Intercepts" value={pendingCount} icon={Clock} subtext="Awaiting AI synthesis" />
        <StatsCard label="Successful Syncs" value={postedCount} icon={CheckCircle2} subtext="Last 30 days" highlight />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 bg-card-dark border border-white/5 rounded-[32px] p-8 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-black tracking-tight uppercase italic">Community Pulse</h3>
              <p className="text-gray-600 font-mono text-[10px] uppercase tracking-widest">Sentiment architecture of the last {comments.length} intercepts</p>
            </div>
            <Activity size={20} className="text-gray-800" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="h-[240px] relative">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart>
                  <Pie
                    data={sentimentData.length > 0 ? sentimentData : [{ name: 'Empty', value: 1, color: '#1a1a1a' }]}
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {sentimentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#141414', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-black">{Math.round((sentimentData.find(d => d.name === 'Positive')?.value || 0) / (comments.length || 1) * 100)}%</span>
                <span className="text-[10px] text-gray-600 font-mono uppercase font-bold tracking-widest">LOYALTY</span>
              </div>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                {sentimentData.map(stat => (
                  <div key={stat.name} className="p-4 rounded-2xl bg-white/5 border border-white/5 text-center">
                    <div className="text-xs font-mono uppercase tracking-widest text-gray-500 mb-1">{stat.name}</div>
                    <div className="text-xl font-black" style={{ color: stat.color }}>{stat.value}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 font-black block">Top Categories</label>
                <div className="flex flex-wrap gap-2">
                  {categoryStats.filter(c => c.count > 0).map(cat => (
                    <div key={cat.name} className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl flex items-center space-x-2">
                      <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">{cat.name}</span>
                      <span className="text-[11px] font-mono text-brand-purple font-black">{cat.count}</span>
                    </div>
                  ))}
                  {categoryStats.every(c => c.count === 0) && <span className="text-xs text-gray-700 italic">No patterns detected...</span>}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-brand-gradient p-8 rounded-[32px] shadow-2xl flex flex-col justify-between text-white relative overflow-hidden group">
          <div className="absolute inset-0 bg-black/10 mix-blend-overlay opacity-50 transition-opacity group-hover:opacity-30" />
          <div className="relative z-10">
            <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/60 font-black mb-8 block">Neural Status</label>
            <div className="text-3xl font-black italic uppercase leading-tight mb-4 tracking-tighter">Engagement Velocity Critical</div>
            <p className="text-xs text-white/80 font-medium leading-relaxed">System architecture optimized for 24/7 relationship maintenance. Neural sync required for fresh data packet collection.</p>
          </div>
          <div className="flex items-center space-x-3 mt-8 relative z-10">
            <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Zap size={16} fill="white" />
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest font-black">Core Locked</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xl font-black tracking-tight uppercase italic">Live Architectural Feed</h3>
            <span className="text-[10px] text-brand-pink font-mono animate-pulse tracking-widest font-bold">● LIVE STREAM</span>
          </div>
          <div className="space-y-3 rounded-3xl overflow-hidden bg-card-dark border border-white/5 shadow-2xl">
            {comments.slice(0, 8).map((comment, i) => (
              <div key={comment.id} className={`p-5 flex items-start space-x-5 border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors group`}>
                <img src={comment.authorProfileImageUrl} className="w-12 h-12 rounded-xl border border-white/10 group-hover:scale-105 transition-transform" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-bold text-white truncate">{comment.authorDisplayName}</h4>
                    <span className="text-[10px] text-gray-600 font-mono tracking-widest">{new Date(comment.publishedAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-1 mb-2 font-light italic">"{comment.textDisplay}"</p>
                  <div className="flex items-center space-x-3">
                    <StatusBadge status={comment.replyStatus} />
                    <span className="text-[9px] text-gray-700 font-mono uppercase tracking-widest truncate max-w-[200px]">{comment.videoTitle}</span>
                  </div>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <div className="p-12 text-center text-gray-600 font-mono uppercase tracking-widest text-xs">
                Zero data points detected in sector.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-black tracking-tight uppercase italic mb-2">Authenticated Channels</h3>
          <div className="space-y-4">
            {channels.map(channel => (
              <div key={channel.id} className="p-5 border border-white/5 rounded-2xl bg-card-dark hover:border-brand-purple/20 transition-all flex items-center space-x-4 shadow-lg">
                <img src={channel.thumbnail} className="w-12 h-12 rounded-xl object-cover ring-1 ring-white/10" />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white truncate w-40">{channel.title}</h4>
                  <p className="text-[10px] text-gray-500 font-mono">{channel.subscriberCount.toLocaleString()} SUBS</p>
                </div>
              </div>
            ))}
            <button className="w-full py-6 border border-dashed border-white/10 rounded-2xl text-gray-600 text-[10px] font-black uppercase tracking-[0.2em] hover:border-brand-purple hover:text-brand-purple transition-all flex items-center justify-center space-x-3 bg-white/[0.01]">
              <AlertCircle size={16} />
              <span>Link New Source</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatsCard({ label, value, icon: Icon, subtext, highlight }: any) {
  return (
    <div className="p-8 bg-card-dark border border-white/5 rounded-[32px] shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/5 rounded-full blur-[60px] -mr-16 -mt-16 group-hover:bg-brand-pink/10 transition-colors" />
      <div className="flex items-center justify-between mb-8 relative z-10">
        <label className="text-[10px] font-mono uppercase tracking-[0.3em] text-gray-600 font-black">{label}</label>
        <Icon size={20} className="text-gray-800" />
      </div>
      <div className={`text-5xl font-black tracking-tight relative z-10 ${highlight ? "text-gradient" : "text-white"}`}>{value}</div>
      <p className="text-[10px] text-gray-500 mt-4 uppercase tracking-widest font-mono opacity-60 font-medium relative z-10">{subtext}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    PENDING: "bg-white/5 text-gray-600 border-white/5",
    GENERATED: "bg-brand-purple/10 text-brand-purple border-brand-purple/20",
    APPROVED: "bg-brand-pink/10 text-brand-pink border-brand-pink/20",
    POSTED: "bg-green-500/10 text-green-500 border-green-500/20",
  };
  return (
    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-[0.15em] border ${styles[status]}`}>
      {status}
    </span>
  );
}
