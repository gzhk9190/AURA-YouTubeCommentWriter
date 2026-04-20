/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { YouTubeComment, YouTubeChannel } from "../../types";
import { auth, db } from "../../lib/firebase";
import { GoogleGenAI } from "@google/genai";
import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  Timestamp, 
  serverTimestamp 
} from "firebase/firestore";
import { Sparkles, Send, CheckCircle2, RotateCcw, Zap, Edit2, XCircle, Save, Trash2 } from "lucide-react";

interface CommentsProps {
  initialComments: YouTubeComment[];
  channels: YouTubeChannel[];
  onUpdateTokens: (consumed: number) => void;
  persona?: {
    tone: string;
    signature: string;
    customInstructions: string;
  };
}

export function Comments({ initialComments: comments, channels, onUpdateTokens, persona }: CommentsProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [purging, setPurging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempReply, setTempReply] = useState("");

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const handlePurge = async () => {
    if (!auth.currentUser || !window.confirm("This will permanently remove all intercepted comments. Continue?")) return;
    setPurging(true);
    try {
      const response = await fetch('/api/comments/purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: auth.currentUser.uid })
      });
      if (response.ok) {
        alert("Neural archive successfully purged.");
      } else {
        throw new Error("Grid purge failed.");
      }
    } catch (error) {
      console.error('Failed to purge:', error);
    } finally {
      setPurging(false);
    }
  };

  const handleSync = async () => {
    if (!auth.currentUser) return;
    setSyncing(true);
    try {
      const response = await fetch('/api/sync/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: auth.currentUser.uid })
      });
      if (!response.ok) throw new Error('Sync failed');
      const data = await response.json();
      console.log('Sync result:', data);
    } catch (error) {
      console.error('Failed to sync:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleGenerate = async (comment: YouTubeComment) => {
    if (!auth.currentUser) return;
    setLoadingId(comment.id);
    
    try {
      const systemInstruction = `
        You are AUTH, an advanced YouTube Relationship Assistant.
        Your goal is to write a human-like, contextual, and witty reply to a YouTube comment.
        
        IDENTITY:
        - TONE: ${persona?.tone || "Witty, Supportive, Strategic"}
        - CUSTOM: ${persona?.customInstructions || "None"}
        - SIGNATURE: ${persona?.signature || ""}
        
        GUIDELINES:
        - Be concise but engaging.
        - Sound like a real person.
        - Return ONLY the reply text.
      `;

      const prompt = `
        CONTEXT:
        - Video: "${comment.videoTitle}"
        - Author: "${comment.authorDisplayName}"
        - Comment: "${comment.textDisplay}"
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
        }
      });

      const reply = response.text || "I'm sorry, I couldn't generate a reply right now.";
      
      const logRef = doc(db, 'comment_logs', comment.id);
      await updateDoc(logRef, {
        aiReply: reply,
        status: 'generated',
        timestamp: serverTimestamp()
      });

      onUpdateTokens(1);
    } catch (error) {
      console.error("Failed to generate/save reply:", error);
    } finally {
      setLoadingId(null);
    }
  };

  const handlePost = async (id: string) => {
    if (!auth.currentUser) return;
    setLoadingId(id);
    try {
      // First, ensure status is 'approved' or just let the server handle it
      // The server currently checks for state but let's be safe
      const logRef = doc(db, 'comment_logs', id);
      await updateDoc(logRef, { status: 'approved' });

      const response = await fetch('/api/post/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: auth.currentUser.uid, logId: id })
      });
      if (!response.ok) throw new Error('Posting failed');
    } catch (error) {
      console.error("Failed to post reply:", error);
    } finally {
      setLoadingId(null);
    }
  };

  const handleUpdateReply = async (id: string) => {
    const logRef = doc(db, 'comment_logs', id);
    try {
      await updateDoc(logRef, {
        aiReply: tempReply,
        status: 'generated'
      });
      setEditingId(null);
    } catch (error) {
      console.error("Failed to update reply:", error);
    }
  };

  const handleDiscard = async (id: string) => {
    if (!window.confirm("Are you sure you want to discard this draft?")) return;
    const logRef = doc(db, 'comment_logs', id);
    try {
      await updateDoc(logRef, { status: 'rejected' });
    } catch (error) {
      console.error("Failed to discard reply:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h2 className="text-3xl font-black tracking-tight">Intercept Feed</h2>
          <p className="text-sm text-gray-500 font-mono uppercase tracking-widest mt-1">Live Architectural Stream</p>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={handlePurge}
            disabled={purging}
            className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-xl text-[10px] font-bold text-red-400 hover:bg-red-500/20 transition-colors uppercase tracking-widest disabled:opacity-50"
          >
            <Trash2 size={14} />
            <span>{purging ? "Purging..." : "Purge Feed"}</span>
          </button>

          <button 
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center space-x-2 bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-[10px] font-bold text-gray-400 hover:bg-white/10 transition-colors uppercase tracking-widest disabled:opacity-50"
          >
            {syncing ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                <RotateCcw size={14} />
              </motion.div>
            ) : (
              <RotateCcw size={14} />
            )}
            <span>{syncing ? "Synching..." : "Inbound Sync"}</span>
          </button>
          
          <div className="flex items-center space-x-2 border-brand-gradient px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-brand-purple/10">
            <Sparkles size={16} className="text-brand-pink fill-brand-pink/20" />
            <span className="text-gradient">AUTOPILOT: ARMED</span>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {channels.length === 0 ? (
          <div className="py-32 text-center border-2 border-dashed border-white/5 bg-white/[0.01] rounded-[40px] text-gray-500">
            <p className="text-lg font-bold mb-1">Grid Unlinked</p>
            <p className="text-xs font-mono uppercase tracking-[0.2em] opacity-40">Connect at least one YouTube channel node to enable transmissions.</p>
          </div>
        ) : comments.length === 0 ? (
          <div className="py-32 text-center border-2 border-dashed border-white/5 bg-white/[0.01] rounded-[40px] text-gray-500">
            <p className="text-lg font-bold mb-1">Waiting for transmission...</p>
            <p className="text-xs font-mono uppercase tracking-[0.2em] opacity-40">Zero intercepts recorded. Trigger an Inbound Sync or Portal manual import.</p>
            <button 
              onClick={handleSync}
              className="mt-6 px-6 py-3 bg-brand-gradient text-white text-[10px] font-black uppercase tracking-widest rounded-xl"
            >
              Initial Neural Sync
            </button>
          </div>
        ) : null}
        {comments.map((comment) => (
          <div key={comment.id} className="p-8 bg-card-dark border border-white/5 rounded-[32px] shadow-2xl hover:border-brand-purple/20 transition-all group">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-6">
                <img src={comment.authorProfileImageUrl} className="w-14 h-14 rounded-2xl object-cover ring-2 ring-white/5 shadow-xl group-hover:scale-110 transition-transform duration-500" />
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="font-bold text-lg">{comment.authorDisplayName}</h4>
                    <span className="text-[10px] text-gray-600 font-mono tracking-widest uppercase">/ {new Date(comment.publishedAt).toLocaleDateString()}</span>
                    {comment.sentiment && <SentimentBadge sentiment={comment.sentiment} />}
                    {comment.category && <CategoryBadge category={comment.category} />}
                  </div>
                  <p className="text-gray-400 leading-relaxed mb-6 italic text-sm">"{comment.textDisplay}"</p>
                  <div className="flex items-center space-x-2">
                     <span className="text-[9px] uppercase font-mono tracking-[0.2em] text-gray-500 bg-white/5 border border-white/5 px-2 py-1 rounded-md">
                      PORTAL: {comment.videoTitle.slice(0, 30)}...
                    </span>
                  </div>
                </div>
              </div>
              <StatusIndicator status={comment.replyStatus} />
            </div>

            <AnimatePresence>
              {comment.generatedReply && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-8 pt-8 border-t border-white/5"
                >
                  <div className="bg-white/[0.02] border border-white/5 p-6 rounded-2xl relative shadow-inner overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/5 rounded-full blur-3xl -mr-16 -mt-16" />
                    <label className="text-[9px] font-mono uppercase tracking-[0.3em] text-brand-pink mb-4 block flex items-center justify-between font-black">
                      <div className="flex items-center space-x-2">
                        <Sparkles size={12} className="fill-brand-pink/20" />
                        <span>AUTH AI SYNTHESIS</span>
                      </div>
                      {comment.replyStatus !== 'POSTED' && editingId !== comment.id && (
                        <button 
                          onClick={() => {
                            setEditingId(comment.id);
                            setTempReply(comment.generatedReply || "");
                          }}
                          className="hover:text-white transition-colors flex items-center space-x-1"
                        >
                          <Edit2 size={10} />
                          <span>Edit</span>
                        </button>
                      )}
                    </label>

                    {editingId === comment.id ? (
                      <div className="space-y-4">
                        <textarea
                          value={tempReply}
                          onChange={(e) => setTempReply(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-gray-200 focus:outline-none focus:border-brand-purple/50 min-h-[120px] resize-none font-sans"
                        />
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleUpdateReply(comment.id)}
                            className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all"
                          >
                            <Save size={14} />
                            <span>Save Changes</span>
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-[10px] text-gray-500 hover:text-gray-300 font-bold uppercase tracking-widest"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-300 italic leading-relaxed relative z-10">
                        {comment.generatedReply}
                      </p>
                    )}
                    
                    {comment.replyStatus !== 'POSTED' && editingId !== comment.id && (
                      <div className="mt-8 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handlePost(comment.id)}
                            disabled={loadingId === comment.id}
                            className="px-6 py-2.5 bg-brand-gradient text-white text-[11px] font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-all shadow-lg shadow-brand-purple/20 disabled:opacity-50"
                          >
                            {loadingId === comment.id ? "Deploying..." : "Approve & Post"}
                          </button>
                          <button
                            onClick={() => handleGenerate(comment)}
                            disabled={loadingId === comment.id}
                            className="px-6 py-2.5 border border-white/10 text-gray-400 text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-white/5 transition-all disabled:opacity-50"
                          >
                            Re-Synthesize
                          </button>
                        </div>
                        <button
                          onClick={() => handleDiscard(comment.id)}
                          className="flex items-center space-x-2 text-gray-600 hover:text-red-400 transition-colors text-[10px] uppercase font-bold tracking-widest"
                        >
                          <Trash2 size={14} />
                          <span>Discard Draft</span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {comment.replyStatus === 'PENDING' && (
              <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center space-x-2 text-[10px] text-gray-600 font-mono uppercase tracking-widest">
                  <Zap size={12} className="text-gray-600" />
                  <span>Cost: 1 Unit</span>
                </div>
                <button
                  disabled={loadingId === comment.id}
                  onClick={() => handleGenerate(comment)}
                  className="px-8 py-3 bg-white text-black text-xs font-black uppercase tracking-widest rounded-xl flex items-center space-x-2 hover:bg-brand-purple hover:text-white transition-all disabled:opacity-50"
                >
                  {loadingId === comment.id ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                      <RotateCcw size={14} />
                    </motion.div>
                  ) : (
                    <Sparkles size={14} />
                  )}
                  <span>{loadingId === comment.id ? "Synthesizing..." : "Initiate AI Reply"}</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusIndicator({ status }: { status: string }) {
  if (status === 'POSTED') {
    return (
      <div className="flex items-center space-x-1 text-green-500 font-bold text-[10px] font-mono tracking-widest uppercase py-1 px-3 bg-green-500/10 border border-green-500/20 rounded-full">
        <CheckCircle2 size={12} />
        <span>Deployed</span>
      </div>
    );
  }
  if (status === 'GENERATED') {
    return (
       <div className="flex items-center space-x-2 text-brand-pink font-bold text-[10px] font-mono tracking-widest uppercase py-1 px-3 bg-brand-pink/10 border border-brand-pink/20 rounded-full">
        <Sparkles size={12} className="fill-brand-pink/20" />
        <span>Draft Ready</span>
      </div>
    );
  }
  return null;
}

function SentimentBadge({ sentiment }: { sentiment: 'positive' | 'neutral' | 'negative' }) {
  const styles = {
    positive: "text-green-500 bg-green-500/10 border-green-500/20",
    neutral: "text-gray-400 bg-white/5 border-white/5",
    negative: "text-red-500 bg-red-500/10 border-red-500/20",
  };
  return (
    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest ${styles[sentiment]}`}>
      {sentiment}
    </span>
  );
}

function CategoryBadge({ category }: { category: 'question' | 'praise' | 'criticism' | 'spam' | 'other' }) {
  const styles = {
    question: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    praise: "text-brand-pink bg-brand-pink/10 border-brand-pink/20",
    criticism: "text-orange-400 bg-orange-400/10 border-orange-400/20",
    spam: "text-red-600 bg-red-600/10 border-red-600/20",
    other: "text-gray-500 bg-white/5 border-white/5",
  };
  return (
    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest ${styles[category]}`}>
      {category}
    </span>
  );
}

