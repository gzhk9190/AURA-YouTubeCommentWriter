/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";
import cookieParser from "cookie-parser";
import { initializeApp, getApp, getApps, App } from "firebase-admin/app";
import { getFirestore, FieldValue, Firestore } from "firebase-admin/firestore";
import fs from 'fs';
import { GoogleGenAI } from "@google/genai";
import Stripe from "stripe";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin for server-side use
let adminApp: App | null = null;
let adminDb: Firestore | null = null;

async function getAdminDb() {
  if (adminDb && adminApp) return adminDb;

  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error("Firebase configuration file missing (firebase-applet-config.json).");
  }
  
  const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const projectId = firebaseConfig.projectId;
  const databaseId = firebaseConfig.firestoreDatabaseId;

  // Set project ID for the environment if missing
  if (!process.env.GOOGLE_CLOUD_PROJECT) {
    process.env.GOOGLE_CLOUD_PROJECT = projectId;
  }

  console.log(`[Firebase Admin] Initializing for Project: ${projectId}, Database: ${databaseId}`);

  if (getApps().length === 0) {
    adminApp = initializeApp({
      projectId: projectId
    });
  } else {
    adminApp = getApp();
  }

  // Explicitly target the correct database
  adminDb = getFirestore(adminApp!, databaseId === "(default)" ? undefined : databaseId);
  
  return adminDb;
}

async function initFirebase() {
  try {
    console.log("[Firebase Admin] Starting Connectivity Check...");
    await getAdminDb();
    console.log("[Firebase Admin] Infrastructure Verified.");
  } catch (error: any) {
    console.error("[Firebase Admin] Initialization Failure:", error.message);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());

  console.log("Starting AURA Server Initialization...");
  
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`AURA Infrastructure active at http://localhost:${PORT}`);
    // Non-blocking Firebase init
    initFirebase().catch(err => console.error("Firebase init background error:", err));
  });

  try {
    app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      time: new Date().toISOString(),
      env: process.env.NODE_ENV
    });
  });

  // Google OAuth Config
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
  const APP_URL = process.env.APP_URL?.replace(/\/$/, "");

  const oauth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    APP_URL ? `${APP_URL}/auth/google/callback` : undefined
  );

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  // Lazy initialize Stripe
  let stripeClient: Stripe | null = null;
  function getStripe() {
    if (!stripeClient) {
      const key = process.env.STRIPE_SECRET_KEY;
      if (!key) throw new Error("STRIPE_SECRET_KEY missing from system env.");
      stripeClient = new Stripe(key);
    }
    return stripeClient;
  }

  // API Route: Create Stripe Checkout Session
  app.post("/api/stripe/create-checkout-session", async (req, res) => {
    const { userId, tier, interval } = req.body;
    
    if (!userId || !tier || !interval) {
      return res.status(400).json({ error: "Missing required fields: userId, tier, interval" });
    }

    try {
      const stripe = getStripe();
      
      // Map tiers to prices (Mocking for testing - in production use Stripe Price IDs)
      // For demo/testing, we'll create a simple one-time payment or flexible session
      const priceMap: any = {
        PRO: {
          MONTHLY: { amount: 2400, name: "AURA Pro Node (Monthly)" },
          YEARLY: { amount: 24000, name: "AURA Pro Node (Yearly)" }
        },
        ULTIMATE: {
          MONTHLY: { amount: 5900, name: "AURA Ultimate Node (Monthly)" },
          YEARLY: { amount: 59000, name: "AURA Ultimate Node (Yearly)" }
        }
      };

      const selected = priceMap[tier]?.[interval];
      if (!selected) return res.status(400).json({ error: "Invalid tier or interval." });

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: selected.name,
              description: `Neural upgrade for operator ${userId}`,
            },
            unit_amount: selected.amount,
          },
          quantity: 1,
        }],
        mode: 'payment', // Mode should be 'subscription' for real recurring, but 'payment' is easier for testing session flow
        success_url: `${APP_URL}/?stripe_status=success&tier=${tier}&interval=${interval}`,
        cancel_url: `${APP_URL}/?stripe_status=cancel`,
        client_reference_id: userId,
        metadata: {
          userId,
          tier,
          interval
        }
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe Session Error:", error);
      res.status(500).json({ error: error.message || "Failed to initiate grid transaction." });
    }
  });

  // API Route: Check Stripe Status
  app.get("/api/stripe/status", (req, res) => {
    res.json({ online: !!process.env.STRIPE_SECRET_KEY });
  });

  const YOUTUBE_SCOPES = [
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/youtube.force-ssl'
  ];

  // API Route: Get OAuth URL
  app.get("/api/auth/google/url", (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "User ID required" });

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ 
        error: "Google OAuth credentials not configured." 
      });
    }

    const redirectUri = `${APP_URL}/auth/google/callback`;
    
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: YOUTUBE_SCOPES,
      state: userId,
      redirect_uri: redirectUri
    });

    res.json({ url, redirectUri });
  });

  // Helper to get authenticated YouTube client
  async function getYouTubeClient(userId: string, externalId: string) {
    const db = await getAdminDb();
    const tokenSnap = await db.collection("tokens")
      .where("userId", "==", userId)
      .where("externalId", "==", externalId)
      .get();

    if (tokenSnap.empty) throw new Error("No tokens found for this channel.");
    const tokenDoc = tokenSnap.docs[0];
    const tokenData = tokenDoc.data();

    const client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );

    client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      expiry_date: tokenData.expiryDate
    });

    // Check for expiration and refresh if needed
    if (tokenData.expiryDate && Date.now() >= tokenData.expiryDate - (5 * 60 * 1000)) {
      console.log("Refreshing tokens for user:", userId);
      const { credentials } = await client.refreshAccessToken();
      
      // Update tokens in Firestore
      const updateData: any = {
        accessToken: credentials.access_token,
        expiryDate: credentials.expiry_date,
        updatedAt: FieldValue.serverTimestamp()
      };
      if (credentials.refresh_token) updateData.refreshToken = credentials.refresh_token;

      await tokenDoc.ref.update(updateData);
      client.setCredentials(credentials);
    }

    return google.youtube({ version: 'v3', auth: client });
  }

  // Helper to generate AI reply (Server-side to protect API key)
  async function generateAIAnalysis(commentText: string) {
    const analysisPrompt = `
      Analyze the following YouTube comment and categorize it.
      Comment: "${commentText}"
      
      Return JSON with fields:
      - sentiment: "positive" | "neutral" | "negative"
      - category: "question" | "praise" | "criticism" | "spam" | "other"
    `;
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: analysisPrompt,
      config: {
         responseMimeType: "application/json"
      }
    });
    return JSON.parse(response.text);
  }

  // API Route: Generate AI Reply
  app.post("/api/generate/reply", async (req, res) => {
    const { commentText, authorName, videoTitle, videoDescription, videoTranscript, persona } = req.body;
    
    const systemInstruction = `
      You are AUTH, an advanced YouTube Relationship Assistant.
      Your goal is to write a human-like, contextual, and witty reply to a YouTube comment.
      
      IDENTITY DIRECTIVES:
      - TONE: ${persona?.tone || "Witty, Supportive, Strategic"}
      - CUSTOM INSTRUCTIONS: ${persona?.customInstructions || "None"}
      - SIGNATURE: ${persona?.signature || ""}
      
      TONE GUIDELINES:
      - Sound like a real person, not a generic robot.
      - Be concise but engaging.
      - Encourage further conversation or community feeling.
      
      RESPONSE FORMAT:
      - Return ONLY the reply text. Do not include quotes or labels.
      ${persona?.signature ? `- End the reply with this exact signature: ${persona.signature}` : ""}
    `;

    const contextPrompt = `
      CONTEXT:
      - Video Title: "${videoTitle}"
      - Video Description: "${videoDescription || 'N/A'}"
      - Video Transcript (Excerpt): "${videoTranscript || 'N/A'}"
      - Commenter: "${authorName}"
      - Comment: "${commentText}"
      
      Please synthesize a reply based on the video context and the user's personality traits.
    `;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contextPrompt,
        config: {
          systemInstruction: systemInstruction,
        }
      });

      res.json({ reply: response.text || "I'm sorry, I couldn't generate a reply right now." });
    } catch (error) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Error generating reply." });
    }
  });

  // Helper: Sync comments for a specific channel
  async function syncCommentsForChannel(userId: string, channelData: any) {
    console.log(`[syncCommentsForChannel] Starting for channel ${channelData.externalId}`);
    const db = await getAdminDb();
    
    // Get tokens for this channel
    console.log(`[syncCommentsForChannel] Fetching tokens for channel ${channelData.externalId}`);
    const tokenSnap = await db.collection("tokens")
      .where("userId", "==", userId)
      .where("externalId", "==", channelData.externalId)
      .get();

    if (tokenSnap.empty) {
      console.log(`[syncCommentsForChannel] No tokens found for channel ${channelData.externalId}`);
      return 0;
    }
    const tokenData = tokenSnap.docs[0].data();
    
    // Setup OAuth client
    const client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      expiry_date: tokenData.expiryDate
    });

    const youtube = google.youtube({ version: 'v3', auth: client });

    // Fetch recent comments
    console.log(`[syncCommentsForChannel] Fetching YouTube comments for ${channelData.externalId}`);
    const commentsResponse = await youtube.commentThreads.list({
      part: ['snippet'],
      allThreadsRelatedToChannelId: channelData.externalId,
      maxResults: 40, // High capacity for real data
      order: 'time'
    });

    const threads = commentsResponse.data.items || [];
    console.log(`[syncCommentsForChannel] Found ${threads.length} threads on YouTube.`);
    
    const videoIds = Array.from(new Set(threads.map(t => t.snippet?.videoId).filter(Boolean)));
    const videoMetadata: Record<string, { title: string, description: string }> = {};

    if (videoIds.length > 0) {
      console.log(`[syncCommentsForChannel] Fetching metadata for ${videoIds.length} videos.`);
      const videoResponse = await youtube.videos.list({
        part: ['snippet'],
        id: videoIds as string[]
      });
      videoResponse.data.items?.forEach(v => {
        videoMetadata[v.id!] = {
          title: v.snippet?.title || "Unknown Video",
          description: v.snippet?.description || ""
        };
      });
    }

    let newlySynced = 0;
    for (const thread of threads) {
      const comment = thread.snippet?.topLevelComment?.snippet;
      const videoId = thread.snippet?.videoId || "";
      if (!comment) continue;

      const logSnap = await db.collection("comment_logs")
        .where("commentThreadId", "==", thread.id)
        .get();
      
      if (logSnap.empty) {
        console.log(`[syncCommentsForChannel] Syncing new comment: ${thread.id}`);
        let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
        let category: 'question' | 'praise' | 'criticism' | 'spam' | 'other' = 'other';

        try {
          const analysis = await generateAIAnalysis(comment.textDisplay);
          sentiment = analysis.sentiment;
          category = analysis.category;
        } catch (err) {
          console.error("Analysis failed:", err);
        }

        await db.collection("comment_logs").add({
          userId,
          channelId: channelData.externalId,
          videoId: videoId,
          commentThreadId: thread.id,
          videoTitle: videoMetadata[videoId]?.title || "Unknown Video",
          videoDescription: videoMetadata[videoId]?.description || "",
          videoTranscript: "",
          authorDisplayName: comment.authorDisplayName,
          authorProfileImageUrl: comment.authorProfileImageUrl,
          originalComment: comment.textDisplay,
          aiReply: "",
          status: "pending",
          sentiment,
          category,
          tokensUsed: 0,
          timestamp: FieldValue.serverTimestamp()
        });
        newlySynced++;
      }
    }
    return newlySynced;
  }

  // API Route: Post Comment Reply
  app.post("/api/post/comment", async (req, res) => {
    const { userId, logId } = req.body;
    if (!userId || !logId) return res.status(400).json({ error: "Missing required fields" });

    try {
      const db = await getAdminDb();
      const logDoc = await db.collection("comment_logs").doc(logId).get();
      if (!logDoc.exists) return res.status(404).json({ error: "Comment log not found" });
      
      const logData = logDoc.data();
      if (!logData || logData.userId !== userId) return res.status(403).json({ error: "Unauthorized" });
      if (!logData.aiReply) return res.status(400).json({ error: "No AI reply generated" });

      const youtube = await getYouTubeClient(userId, logData.channelId);

      // We need the parent ID of the comment thread
      // Usually commentsResponse.data.items[i].id is the parentId (topLevelComment)
      // For a real reply, we use comment.insert
      await youtube.comments.insert({
        part: ['snippet'],
        requestBody: {
          snippet: {
            parentId: logData.commentThreadId || logData.videoId, 
            textOriginal: logData.aiReply
          }
        }
      });

      await db.collection("comment_logs").doc(logId).update({ status: 'posted' });
      res.json({ success: true });
    } catch (error) {
      console.error("Posting Error:", error);
      res.status(500).json({ error: "Failed to post comment." });
    }
  });

  // API Route: Purge Comments
  app.post("/api/comments/purge", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "User ID required" });

    try {
      const db = await getAdminDb();
      const logsSnap = await db.collection("comment_logs").where("userId", "==", userId).get();
      
      const batch = db.batch();
      logsSnap.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      res.json({ success: true, count: logsSnap.size });
    } catch (error) {
      console.error("Purge Error:", error);
      res.status(500).json({ error: "Failed to purge comments." });
    }
  });

  // API Route: Sync Comments
  app.post("/api/sync/comments", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "User ID required" });

    try {
      console.log(`[Sync] Starting sync for user: ${userId}`);
      const db = await getAdminDb();
      
      console.log(`[Sync] Fetching channels for user: ${userId}`);
      const channelsSnap = await db.collection("channels").where("userId", "==", userId).get();
      
      if (channelsSnap.empty) {
        console.log(`[Sync] No channels found for user: ${userId}`);
        return res.json({ message: "No connected channels found.", count: 0 });
      }

      console.log(`[Sync] Found ${channelsSnap.size} channels. Starting iteration...`);
      let totalSynced = 0;
      for (const channelDoc of channelsSnap.docs) {
        const channelData = channelDoc.data();
        console.log(`[Sync] Processing channel: ${channelData.title} (${channelData.externalId})`);
        const synced = await syncCommentsForChannel(userId, channelData);
        totalSynced += synced;
        console.log(`[Sync] Synced ${synced} comments for channel ${channelData.externalId}`);
      }

      res.json({ message: "Sync complete", count: totalSynced });
    } catch (error) {
      console.error("Sync Error Details:", error);
      if (error instanceof Error) {
        console.error("Sync Error Stack:", error.stack);
      }
      res.status(500).json({ error: "Failed to sync comments." });
    }
  });

  // OAuth Callback Handler
  app.get(["/auth/google/callback", "/auth/google/callback/"], async (req, res) => {
    const { code, state: userId } = req.query;

    if (!code || !userId) {
      return res.status(400).send("Authorization failed: Missing data.");
    }

    try {
      const redirectUri = `${APP_URL}/auth/google/callback`;
      const { tokens } = await oauth2Client.getToken({
        code: code as string,
        redirect_uri: redirectUri
      });

      oauth2Client.setCredentials(tokens);

      // 1. Fetch Channel Info from YouTube API
      const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
      const channelResponse = await youtube.channels.list({
        part: ['snippet', 'statistics'],
        mine: true
      });

      const channel = channelResponse.data.items?.[0];
      if (!channel) throw new Error("No YouTube channel found for this account.");

      // 2. Persist Channel and Tokens to Firestore
      console.log(`OAuth: Beginning persistence for channel ${channel.id}...`);
      const db = await getAdminDb();
      
      const channelRef = db.collection("channels").doc(channel.id!);
      
      const channelData = {
        userId: userId as string,
        externalId: channel.id!,
        title: channel.snippet?.title || "Untitled Channel",
        thumbnail: channel.snippet?.thumbnails?.default?.url || "",
        subscriberCount: parseInt(channel.statistics?.subscriberCount || "0"),
        connectedAt: FieldValue.serverTimestamp(),
      };

      try {
        await channelRef.set(channelData, { merge: true });
        console.log(`OAuth: Channel document ${channel.id} persisted.`);
      } catch (err: any) {
        console.error("Firestore Error (Write Channel):", err);
        throw new Error(`Failed to write channel data to Firestore: ${err.message}`);
      }

      // Store tokens
      console.log("OAuth: Persisting security tokens...");
      const tokenDocId = `${userId}_${channel.id}`;
      const tokenRef = db.collection("tokens").doc(tokenDocId);
      
      const tokenData: any = {
        userId: userId as string,
        externalId: channel.id!,
        accessToken: tokens.access_token || null,
        expiryDate: tokens.expiry_date || null,
        updatedAt: FieldValue.serverTimestamp(),
      };

      // Only set refreshToken if we got a new one
      if (tokens.refresh_token) {
        tokenData.refreshToken = tokens.refresh_token;
      }

      try {
        await tokenRef.set(tokenData, { merge: true });
        console.log(`OAuth: Tokens document ${tokenDocId} persisted.`);
        
        // Initial Sync Trigger
        console.log("OAuth: Triggering initial neural sync...");
        syncCommentsForChannel(userId as string, channelData).catch(err => {
          console.error("Background initial sync failed:", err);
        });
      } catch (err: any) {
        console.error("Firestore Error (Write Tokens):", err);
        throw new Error(`Failed to write security tokens to Firestore: ${err.message}`);
      }

      // 3. Return success page that signals the parent window
      res.send(`
        <html>
          <body style="background: #0a0a0b; color: white; display: flex; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif;">
            <div style="text-align: center;">
              <h1 style="color: #a855f7;">Connection Successful</h1>
              <p>Authenticating your YouTube Node...</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                  window.close();
                } else {
                  window.location.href = '/';
                }
              </script>
            </div>
          </body>
        </html>
      `);

    } catch (error) {
      console.error("OAuth Exchange Error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const errorDetails = (error as any).response?.data || "";
      res.status(500).send(`
        <html>
          <body style="background: #0a0a0b; color: white; padding: 40px; font-family: sans-serif;">
            <h1 style="color: #ef4444;">Exchange Failed</h1>
            <p>Google rejected the token request. Please share this error with the AI:</p>
            <pre style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 10px; border: 1px border-white/10; color: #9ca3af;">
Error: ${errorMessage}
Details: ${JSON.stringify(errorDetails, null, 2)}
            </pre>
            <button onclick="window.close()" style="margin-top: 20px; background: white; color: black; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: bold;">Close Window</button>
          </body>
        </html>
      `);
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    console.log("Initializing Vite Development Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite Middleware Connected.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  } catch (err) {
    console.error("CRITICAL FATAL: Server failed during start sequence:", err);
    throw err;
  }
}

startServer().catch(err => {
  console.error("CRITICAL FATAL: Server failed to start:", err);
  process.exit(1);
});
