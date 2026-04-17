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
import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import fs from 'fs';
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin for server-side use
let _db: admin.firestore.Firestore | null = null;

async function getDb(): Promise<admin.firestore.Firestore> {
  if (_db) return _db;
  
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error("Firebase configuration file missing.");
  }
  const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  if (admin.apps.length === 0) {
    console.log("Initializing Firebase Admin with Google Application Default Credentials...");
    admin.initializeApp({
      projectId: firebaseConfig.projectId
    });
  }

  const databaseId = firebaseConfig.firestoreDatabaseId;
  console.log(`Accessing Firestore instances: ${databaseId || '(default)'}`);
  _db = databaseId ? getFirestore(databaseId) : getFirestore();
  return _db;
}

async function initFirebase() {
  try {
    console.log("Starting Firebase synchronization...");
    await getDb();
    console.log("Firebase Infrastructure Verified.");
  } catch (error) {
    console.error("Firebase Handshake Warning:", error);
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
  });

  // Await Firebase init now that port is bound
  await initFirebase();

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
    const db = await getDb();
    const tokensRef = db.collection("tokens");
    const tokenSnap = await tokensRef
      .where("userId", "==", userId)
      .where("externalId", "==", externalId)
      .get();

    if (tokenSnap.empty) throw new Error("No tokens found for this channel.");
    const tokenData = tokenSnap.docs[0].data();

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
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      if (credentials.refresh_token) updateData.refreshToken = credentials.refresh_token;

      await tokensRef.doc(tokenSnap.docs[0].id).update(updateData);
      client.setCredentials(credentials);
    }

    return google.youtube({ version: 'v3', auth: client });
  }

  // API Route: Post Comment Reply
  app.post("/api/post/comment", async (req, res) => {
    const { userId, logId } = req.body;
    if (!userId || !logId) return res.status(400).json({ error: "Missing required fields" });

    try {
      const db = await getDb();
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

      await logDoc.ref.update({ status: 'posted' });
      res.json({ success: true });
    } catch (error) {
      console.error("Posting Error:", error);
      res.status(500).json({ error: "Failed to post comment." });
    }
  });

  // API Route: Sync Comments
  app.post("/api/sync/comments", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "User ID required" });

    try {
      // 1. Get all connected channels for this user
      const db = await getDb();
      const channelsRef = db.collection("channels");
      const channelsSnap = await channelsRef.where("userId", "==", userId).get();
      
      if (channelsSnap.empty) {
        return res.json({ message: "No connected channels found.", count: 0 });
      }

      let totalSynced = 0;

      for (const channelDoc of channelsSnap.docs) {
        const channelData = channelDoc.data();
        
        // 2. Get tokens for this channel
        const db = await getDb();
        const tokensRef = db.collection("tokens");
        const tokenSnap = await tokensRef
          .where("userId", "==", userId)
          .where("externalId", "==", channelData.externalId)
          .get();

        if (tokenSnap.empty) continue;

        const tokenData = tokenSnap.docs[0].data();
        
        // Setup OAuth client with these credentials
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

        // 3. Fetch recent comments
        // Note: In a real app, you'd fetch video list first, then comments. 
        // For MVP, we'll use commentThreads.list with allThreadsRelatedToChannelId
        const commentsResponse = await youtube.commentThreads.list({
          part: ['snippet'],
          allThreadsRelatedToChannelId: channelData.externalId,
          maxResults: 5, // Limit for MVP
          order: 'time'
        });

        const threads = commentsResponse.data.items || [];
        
        // 4. Batch fetch video details for context
        const videoIds = Array.from(new Set(threads.map(t => t.snippet?.videoId).filter(Boolean)));
        const videoMetadata: Record<string, { title: string, description: string }> = {};

        if (videoIds.length > 0) {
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
        
        for (const thread of threads) {
          const comment = thread.snippet?.topLevelComment?.snippet;
          const videoId = thread.snippet?.videoId || "";
          if (!comment) continue;

          // Check if we already have this comment
          const db = await getDb();
          const logRef = db.collection("comment_logs");
          const existing = await logRef.where("commentThreadId", "==", thread.id).get();
          
          if (existing.empty) {
            // 5. Intelligent Analysis
            let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
            let category: 'question' | 'praise' | 'criticism' | 'spam' | 'other' = 'other';

            try {
              const analysisPrompt = `
                Analyze the following YouTube comment and categorize it.
                Comment: "${comment.textDisplay}"
                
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
              const analysis = JSON.parse(response.text);
              sentiment = analysis.sentiment;
              category = analysis.category;
            } catch (err) {
              console.error("Analysis failed for comment:", thread.id, err);
            }

            await logRef.add({
              userId,
              channelId: channelData.externalId,
              videoId: videoId,
              commentThreadId: thread.id,
              videoTitle: videoMetadata[videoId]?.title || "Unknown Video",
              videoDescription: videoMetadata[videoId]?.description || "",
              videoTranscript: "", // Standard YouTube API doesn't provide easy transcript access
              authorDisplayName: comment.authorDisplayName,
              authorProfileImageUrl: comment.authorProfileImageUrl,
              originalComment: comment.textDisplay,
              aiReply: "",
              status: "pending",
              sentiment,
              category,
              tokensUsed: 0,
              timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
            totalSynced++;
          }
        }
      }

      res.json({ message: "Sync complete", count: totalSynced });
    } catch (error) {
      console.error("Sync Error:", error);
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
      // Check if channel already connected
      const db = await getDb();
      const channelsRef = db.collection("channels");
      const existing = await channelsRef.where("externalId", "==", channel.id).get();

      const channelData = {
        userId: userId as string,
        externalId: channel.id!,
        title: channel.snippet?.title || "Untitled Channel",
        thumbnail: channel.snippet?.thumbnails?.default?.url || "",
        subscriberCount: parseInt(channel.statistics?.subscriberCount || "0"),
        connectedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      if (!existing.empty) {
        await channelsRef.doc(existing.docs[0].id).update(channelData);
      } else {
        await channelsRef.add(channelData);
      }

      // Store tokens
      const dbInstance = await getDb();
      const tokensRef = dbInstance.collection("tokens");
      const existingTokens = await tokensRef
        .where("userId", "==", userId as string)
        .where("externalId", "==", channel.id!)
        .get();

      const tokenData = {
        userId: userId as string,
        externalId: channel.id!,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiryDate: tokens.expiry_date,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      if (!existingTokens.empty) {
        await tokensRef.doc(existingTokens.docs[0].id).update(tokenData);
      } else {
        await tokensRef.add(tokenData);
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
