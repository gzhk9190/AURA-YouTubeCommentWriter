/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { Terminal, Database, Workflow, ShieldAlert } from "lucide-react";

export function Blueprint() {
  const sqlCommands = `
-- 1. Profiles Table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE,
  email TEXT UNIQUE,
  subscription_tier TEXT DEFAULT 'STARTER' CHECK (subscription_tier IN ('STARTER', 'PRO', 'ULTIMATE')),
  max_channels INT DEFAULT 1,
  total_tokens INT DEFAULT 20,
  used_tokens INT DEFAULT 0,
  renewal_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP + INTERVAL '30 days',
  PRIMARY KEY (id)
);

-- 2. YouTube Channels Table
CREATE TABLE youtube_channels (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  youtube_external_id TEXT UNIQUE NOT NULL,
  title TEXT,
  thumbnail_url TEXT,
  access_token TEXT,
  refresh_token TEXT,
  connected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Comments & Automation Logs
CREATE TABLE automation_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id),
  channel_id UUID REFERENCES youtube_channels(id),
  video_id TEXT,
  comment_id TEXT,
  tokens_consumed INT DEFAULT 1,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
  `;

  const activepiecesWorkflow = [
    {
      title: "Triggers: New YouTube Comment",
      desc: "Polls YouTube API / Webhook for new comments every 5 mins.",
      icon: Workflow,
    },
    {
      title: "Logic: Token Guard",
      desc: "Supabase Query: SELECT used_tokens, total_tokens FROM profiles WHERE id = user_id. If used_tokens >= total_tokens -> STOP + Notify User.",
      icon: ShieldAlert,
    },
    {
      title: "Action: Gemini AI Contextual Gen",
      desc: "Fetch Video Transcript + Title. Prompt Gemini with 'Real-Human' WITTY tone rules.",
      icon: Terminal,
    },
    {
      title: "Human-in-the-loop: Telegram",
      desc: "Send reply draft to user's Telegram. Wait for 'Approve' or 'Edit' button click.",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <section>
        <div className="flex items-center space-x-2 mb-4">
          <Database size={20} className="text-gray-400" />
          <h3 className="text-lg font-bold tracking-tight">Supabase SQL Schema</h3>
        </div>
        <div className="bg-[#1a1a1a] rounded-xl p-6 font-mono text-sm text-gray-300 overflow-x-auto border border-[#2a2a2a]">
          <pre>{sqlCommands.trim()}</pre>
        </div>
      </section>

      <section>
        <div className="flex items-center space-x-2 mb-6">
          <Workflow size={20} className="text-gray-400" />
          <h3 className="text-lg font-bold tracking-tight">Activepieces Logic Flows</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activepiecesWorkflow.map((step, i) => (
            <div key={i} className="p-5 border border-gray-100 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow">
              <step.icon size={24} className="text-black mb-3" />
              <h4 className="font-bold mb-1">{step.title}</h4>
              <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="p-6 bg-yellow-50 border border-yellow-100 rounded-xl">
        <h3 className="font-bold flex items-center space-x-2 text-yellow-800 mb-2">
          <ShieldAlert size={18} />
          <span>YouTube API Quota Strategy</span>
        </h3>
        <p className="text-sm text-yellow-800 leading-relaxed">
          To handle 10k units/day quota: Implement a "Leaky Bucket" scheduler. Prioritize PRO and ULTIMATE users. 
          Buffer comment fetching and reply posting using a Redis-backed queue. 
          Use multiple OAuth Client IDs rotated based on usage if scaling exceeds single project limits.
        </p>
      </section>
    </div>
  );
}

import { MessageSquare } from "lucide-react";
