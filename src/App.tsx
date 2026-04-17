/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { DashboardHome } from "./components/tabs/DashboardHome";
import { Comments } from "./components/tabs/Comments";
import { Blueprint } from "./components/tabs/Blueprint";
import { Settings } from "./components/tabs/Settings";
import { Channels } from "./components/tabs/Channels";
import { LandingPage } from "./components/LandingPage";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { auth, db } from "./lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  Timestamp,
  updateDoc,
  increment 
} from "firebase/firestore";
import { UserProfile, YouTubeChannel, YouTubeComment } from "./types";
import { motion, AnimatePresence } from "motion/react";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [comments, setComments] = useState<YouTubeComment[]>([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isAuthReady, setIsAuthReady] = useState(false);

  const handleFirestoreError = (error: any, operation: OperationType, path: string) => {
    const errInfo = {
      error: error.message,
      operationType: operation,
      path,
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
      }
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Initialize or fetch profile
        const profileRef = doc(db, 'profiles', user.uid);
        try {
          const profileSnap = await getDoc(profileRef);
          if (!profileSnap.exists()) {
            const newProfile = {
              email: user.email || '',
              subscription_tier: 'STARTER',
              max_channels: 1,
              total_tokens: 20,
              used_tokens: 0,
              billing_cycle_start: Timestamp.now(),
            };
            await setDoc(profileRef, newProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `profiles/${user.uid}`);
        }
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!currentUser || !isAuthReady) return;

    // Listen to Profile
    const unsubProfile = onSnapshot(doc(db, 'profiles', currentUser.uid), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUserProfile({
          id: currentUser.uid,
          email: data.email,
          subscription: {
            tier: data.subscription_tier,
            maxChannels: data.max_channels,
            totalTokens: data.total_tokens,
            usedTokens: data.used_tokens,
            renewalDate: data.billing_cycle_start?.toDate?.() ? data.billing_cycle_start.toDate().toISOString() : new Date().toISOString(),
          },
          persona: data.persona
        });
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `profiles/${currentUser.uid}`));

    // Listen to Channels
    const qChannels = query(collection(db, 'channels'), where('userId', '==', currentUser.uid));
    const unsubChannels = onSnapshot(qChannels, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as YouTubeChannel));
      setChannels(docs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'channels'));

    // Listen to Comment Logs
    const qComments = query(
      collection(db, 'comment_logs'), 
      where('userId', '==', currentUser.uid)
    );
    const unsubComments = onSnapshot(qComments, (snapshot) => {
      const docs = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          channelId: data.channelId,
          videoId: data.videoId,
          videoTitle: data.videoTitle || 'Unknown Video',
          videoDescription: data.videoDescription || '',
          videoTranscript: data.videoTranscript || '',
          authorDisplayName: data.authorDisplayName || 'Anonymous',
          authorProfileImageUrl: data.authorProfileImageUrl || `https://picsum.photos/seed/${d.id}/40/40`,
          textDisplay: data.originalComment || '',
          publishedAt: data.timestamp?.toDate().toISOString() || new Date().toISOString(),
          replyStatus: data.status.toUpperCase(),
          generatedReply: data.aiReply,
          sentiment: data.sentiment,
          category: data.category
        } as YouTubeComment;
      });
      setComments(docs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'comment_logs'));

    return () => {
      unsubProfile();
      unsubChannels();
      unsubComments();
    };
  }, [currentUser, isAuthReady]);

  const handleUpdateTokens = async (consumed: number) => {
    if (!currentUser) return;
    const profileRef = doc(db, 'profiles', currentUser.uid);
    try {
      await updateDoc(profileRef, {
        used_tokens: increment(consumed)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${currentUser.uid}`);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }} 
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="w-12 h-12 border-4 border-white border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!currentUser) {
    return <LandingPage />;
  }

  const renderContent = () => {
    if (!userProfile) return null;
    
    switch (activeTab) {
      case "dashboard":
        return <DashboardHome channels={channels} comments={comments} />;
      case "comments":
        return <Comments initialComments={comments} onUpdateTokens={handleUpdateTokens} persona={userProfile.persona} />;
      case "blueprint":
        return <Blueprint />;
      case "channels":
        return <Channels channels={channels} />;
      case "settings":
        return <Settings user={userProfile} />;
      default:
        return (
          <div className="flex items-center justify-center h-[60vh] text-gray-400 font-mono italic">
            Module coming soon: {activeTab.toUpperCase()}
          </div>
        );
    }
  };

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-bg-dark text-white overflow-hidden selection:bg-brand-purple selection:text-white">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {userProfile && <Header user={userProfile} />}
          
          <main className="flex-1 overflow-y-auto p-8 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="max-w-6xl mx-auto pb-20"
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}


