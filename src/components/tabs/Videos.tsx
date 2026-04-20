/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion } from "motion/react";
import { YouTubeVideo, YouTubeChannel } from "../../types";
import { auth } from "../../lib/firebase";
import { PlayCircle, RotateCcw, Calendar, MessageSquare, ExternalLink } from "lucide-react";

interface VideosProps {
  videos: YouTubeVideo[];
  channels: YouTubeChannel[];
}

export function Videos({ videos, channels }: VideosProps) {
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const handleSyncVideo = async (video: YouTubeVideo) => {
    if (!auth.currentUser) return;
    setSyncingId(video.externalId);
    try {
      const response = await fetch('/api/sync/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: auth.currentUser.uid, 
          channelId: video.channelId,
          videoId: video.externalId 
        })
      });
      if (!response.ok) throw new Error('Video sync failed');
      const data = await response.json();
      console.log('Video sync complete:', data);
    } catch (error) {
      console.error('Failed to sync video:', error);
    } finally {
      setSyncingId(null);
    }
  };

  const getChannelName = (channelId: string) => {
    return channels.find(c => c.externalId === channelId)?.title || "Unknown Channel";
  };

  return (
    <div className="space-y-6">
      <div className="mb-12">
        <h2 className="text-3xl font-black tracking-tight">Active Portals</h2>
        <p className="text-sm text-gray-500 font-mono uppercase tracking-widest mt-1">Operational Media Streams</p>
      </div>

      {videos.length === 0 ? (
        <div className="py-32 text-center border-2 border-dashed border-white/5 bg-white/[0.01] rounded-[40px] text-gray-500">
          <p className="text-lg font-bold mb-1">No video transmissions detected.</p>
          <p className="text-xs font-mono uppercase tracking-[0.2em] opacity-40">Link a channel and perform an Inbound Sync to populate this node.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <motion.div 
              key={video.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card-dark border border-white/5 rounded-[32px] overflow-hidden group hover:border-brand-purple/30 transition-all flex flex-col"
            >
              <div className="relative aspect-video overflow-hidden">
                <img 
                  src={video.thumbnail} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                   <div className="flex items-center space-x-2 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                    <Calendar size={10} className="text-brand-pink" />
                    <span className="text-[10px] font-mono text-gray-300">{new Date(video.publishedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <div className="mb-4">
                  <p className="text-[9px] font-mono text-brand-purple uppercase tracking-[0.2em] font-black mb-1">
                    {getChannelName(video.channelId)}
                  </p>
                  <h3 className="font-bold text-lg leading-tight group-hover:text-brand-pink transition-colors line-clamp-2">
                    {video.title}
                  </h3>
                </div>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/5">
                  <button
                    onClick={() => handleSyncVideo(video)}
                    disabled={syncingId === video.externalId}
                    className="flex items-center space-x-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl transition-all"
                  >
                    {syncingId === video.externalId ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                        <RotateCcw size={12} />
                      </motion.div>
                    ) : (
                      <RotateCcw size={12} />
                    )}
                    <span>{syncingId === video.externalId ? "Intercepting..." : "Sync Comments"}</span>
                  </button>

                  <a 
                    href={`https://www.youtube.com/watch?v=${video.externalId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-500 hover:text-white transition-colors"
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
