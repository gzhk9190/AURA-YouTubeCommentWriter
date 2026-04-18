/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile, YouTubeChannel, YouTubeComment } from "./types";

export const MOCK_USER: UserProfile = {
  id: "user_123",
  email: "azamsuxbatillayev@gmail.com",
  subscription: {
    tier: "PRO",
    maxChannels: 3,
    totalTokens: 500,
    usedTokens: 142,
    renewalDate: "2026-05-10T10:00:00Z",
    billingInterval: "MONTHLY",
  },
  streak: 7,
  lastActiveDate: "2026-04-17",
};

export const MOCK_CHANNELS: YouTubeChannel[] = [
  {
    id: "chan_1",
    externalId: "UC_example_1",
    title: "Tech with Azam",
    thumbnail: "https://picsum.photos/seed/tech/100/100",
    subscriberCount: 15400,
    connectedAt: "2026-03-15T08:30:00Z",
  },
  {
    id: "chan_2",
    externalId: "UC_example_2",
    title: "Lifestyle Vlogs",
    thumbnail: "https://picsum.photos/seed/vlogs/100/100",
    subscriberCount: 2100,
    connectedAt: "2026-04-01T12:00:00Z",
  },
];

export const MOCK_COMMENTS: YouTubeComment[] = [
  {
    id: "comm_1",
    channelId: "chan_1",
    videoId: "vid_1",
    videoTitle: "How to build a SaaS in 2026",
    authorDisplayName: "John Doe",
    authorProfileImageUrl: "https://picsum.photos/seed/user1/40/40",
    textDisplay: "This is exactly what I needed! Do you think Supabase is better than Firebase for this?",
    publishedAt: "2026-04-16T09:15:00Z",
    replyStatus: "PENDING",
  },
  {
    id: "comm_2",
    channelId: "chan_1",
    videoId: "vid_1",
    videoTitle: "How to build a SaaS in 2026",
    authorDisplayName: "Sarah Smith",
    authorProfileImageUrl: "https://picsum.photos/seed/user2/40/40",
    textDisplay: "Love the energy in this video! Keep it up.",
    publishedAt: "2026-04-16T08:45:00Z",
    replyStatus: "GENERATED",
    generatedReply: "Thanks Sarah! So glad you liked the vibe. What was your favorite part of the build?",
  },
  {
    id: "comm_3",
    channelId: "chan_2",
    videoId: "vid_2",
    videoTitle: "Cleaning my desk for 1 hour",
    authorDisplayName: "Alex G.",
    authorProfileImageUrl: "https://picsum.photos/seed/user3/40/40",
    textDisplay: "Very relaxing. Can you share the link to that lamp?",
    publishedAt: "2026-04-15T22:30:00Z",
    replyStatus: "PENDING",
  },
];
