/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { YouTubeChannel } from "../../types";
import { PlusCircle, Youtube, Users, Calendar, Trash2, ExternalLink, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { auth, db } from "../../lib/firebase";
import { collection, deleteDoc, doc } from "firebase/firestore";

interface ChannelsProps {
  channels: YouTubeChannel[];
}

export function Channels({ channels }: ChannelsProps) {
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Validate origin
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setConnecting(false);
        // UI will update automatically via Firestore snapshot in App.tsx
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleConnect = async () => {
    if (!auth.currentUser) return;
    setConnecting(true);

    try {
      // 1. Fetch the OAuth URL from our server
      const response = await fetch(`/api/auth/google/url?userId=${auth.currentUser.uid}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get auth URL');
      }
      const { url } = await response.json();

      // 2. Open the Google OAuth URL directly in a popup
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      
      const authWindow = window.open(
        url,
        'youtube_oauth_popup',
        `width=${width},height=${height},top=${top},left=${left}`
      );

      if (!authWindow) {
        alert('Please allow popups to connect your YouTube channel.');
        setConnecting(false);
      }
    } catch (error) {
      console.error('OAuth error:', error);
      alert(error instanceof Error ? error.message : 'Unknown error');
      setConnecting(false);
    }
  };

  const handleDisconnect = async (id: string) => {
    try {
      await deleteDoc(doc(db, "channels", id));
    } catch (error) {
      console.error("Failed to delete channel:", error);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-black tracking-tight italic uppercase">Linked Nodes</h2>
          <p className="text-gray-500 font-mono text-xs mt-1 uppercase tracking-widest">Authenticated Sources & Data Streams</p>
        </div>
        <button 
          onClick={handleConnect}
          disabled={connecting}
          className="flex items-center space-x-3 px-8 py-4 bg-brand-gradient text-white rounded-[20px] font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-xl shadow-brand-purple/20 disabled:opacity-50"
        >
          {connecting ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
              <PlusCircle size={18} />
            </motion.div>
          ) : (
            <PlusCircle size={18} />
          )}
          <span>{connecting ? "Handshaking..." : "Authorize Portal"}</span>
        </button>
      </div>

      {channels.length === 0 ? (
        <div className="py-32 text-center border-2 border-dashed border-white/5 rounded-[40px] bg-card-dark relative overflow-hidden group">
          <div className="absolute inset-0 bg-brand-purple/[0.02] blur-3xl rounded-full" />
          <div className="w-24 h-24 bg-white/[0.03] border border-white/5 rounded-[32px] flex items-center justify-center mx-auto mb-8 group-hover:rotate-12 transition-transform duration-500 relative z-10">
            <Youtube className="text-brand-pink" size={44} />
          </div>
          <h3 className="text-2xl font-black text-white mb-3 uppercase italic relative z-10 tracking-tight">Zero Network Presence</h3>
          <p className="text-gray-500 max-w-sm mx-auto mb-10 font-sans font-light relative z-10 text-sm leading-relaxed">
            Link your YouTube nodes to activate spectral commentary and automated audience relationship management.
          </p>
          <button 
            onClick={handleConnect}
            className="text-brand-pink font-bold hover:tracking-widest transition-all flex items-center space-x-2 mx-auto uppercase text-[10px] tracking-widest relative z-10"
          >
            <span>Initiate OAuth Connection</span>
            <ExternalLink size={14} />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence>
            {channels.map((channel) => (
              <motion.div
                key={channel.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card-dark p-8 rounded-[40px] border border-white/5 shadow-2xl transition-all group relative overflow-hidden flex flex-col h-full"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
                
                <div className="flex items-start justify-between mb-8 relative">
                  <div className="flex items-center space-x-5">
                    <div className="relative">
                      <img src={channel.thumbnail} className="w-16 h-16 rounded-2xl object-cover ring-2 ring-white/10 shadow-2xl group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute -bottom-1 -right-1 bg-green-500 p-1 rounded-lg">
                        <ShieldCheck size={12} className="text-white" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-lg text-white truncate w-40 leading-tight">{channel.title}</h4>
                      <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest font-black mt-1">NODE: {channel.externalId.slice(0, 8)}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8 flex-1">
                  <div className="bg-white/[0.02] border border-white/5 p-5 rounded-3xl text-center flex flex-col justify-center">
                    <p className="text-[9px] font-mono text-gray-600 uppercase tracking-[0.2em] mb-2 font-black">Audience</p>
                    <span className="font-black text-lg text-white">{(channel.subscriberCount / 1000).toFixed(1)}k</span>
                  </div>
                  <div className="bg-white/[0.02] border border-white/5 p-5 rounded-3xl text-center flex flex-col justify-center">
                    <p className="text-[9px] font-mono text-gray-600 uppercase tracking-[0.2em] mb-2 font-black">Active Since</p>
                    <span className="font-black text-sm text-white">{new Date(channel.connectedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5">
                  <button 
                    onClick={() => handleDisconnect(channel.id)}
                    className="w-full flex items-center justify-center space-x-3 py-4 text-gray-700 font-black uppercase tracking-[0.25em] text-[9px] border border-white/5 rounded-2xl hover:bg-red-500/[0.05] hover:text-red-500 hover:border-red-500/20 transition-all"
                  >
                    <Trash2 size={16} />
                    <span>Terminate Link</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
