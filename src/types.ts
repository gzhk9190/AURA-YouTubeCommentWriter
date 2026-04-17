/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SubscriptionTier = 'STARTER' | 'PRO' | 'ULTIMATE';

export interface UserSubscription {
  tier: SubscriptionTier;
  maxChannels: number;
  totalTokens: number;
  usedTokens: number;
  renewalDate: string; // ISO string
}

export interface UserProfile {
  id: string;
  email: string;
  subscription: UserSubscription;
  persona?: {
    tone: string;
    signature: string;
    customInstructions: string;
  };
}

export interface YouTubeChannel {
  id: string;
  externalId: string;
  title: string;
  thumbnail: string;
  subscriberCount: number;
  connectedAt: string;
}

export interface YouTubeComment {
  id: string;
  channelId: string;
  videoId: string;
  videoTitle: string;
  videoDescription?: string;
  videoTranscript?: string;
  authorDisplayName: string;
  authorProfileImageUrl: string;
  textDisplay: string;
  publishedAt: string;
  replyStatus: 'PENDING' | 'GENERATED' | 'APPROVED' | 'POSTED';
  generatedReply?: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  category?: 'question' | 'praise' | 'criticism' | 'spam' | 'other';
}

export interface TokenLog {
  id: string;
  userId: string;
  channelId: string;
  videoId: string;
  commentId: string;
  tokensConsumed: number;
  timestamp: string;
}
