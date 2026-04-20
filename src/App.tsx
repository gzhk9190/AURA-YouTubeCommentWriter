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
import { Profile } from "./components/tabs/Profile";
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
import { UserProfile, YouTubeChannel, YouTubeComment, YouTubeVideo } from "./types";
import { motion, AnimatePresence } from "motion/react";
import { Videos } from "./components/tabs/Videos";

import { 
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";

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
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [comments, setComments] = useState<YouTubeComment[]>([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState<{ status: 'success' | 'cancel' | 'error', message: string } | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) return;
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        // Redirect to Dashboard Node Overview to show the initial channel status
        setActiveTab("dashboard");
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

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
              billing_interval: 'MONTHLY',
              streak: 1,
              last_active_date: new Date().toISOString().split('T')[0]
            };
            await setDoc(profileRef, newProfile);
          }
        } catch (error) {
          console.error("Profile Fetch Error:", error);
          // Don't throw here, just log so we can still provide some level of service
        }
      }
      setIsAuthReady(true);
    });

    // Safety timeout: If Firebase auth doesn't respond in 5 seconds, proceed as anonymous
    const timeout = setTimeout(() => {
      if (!isAuthReady) {
        console.warn("Auth timeout: Proceeding with default state.");
        setIsAuthReady(true);
      }
    }, 5000);

    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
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
          displayName: data.displayName,
          avatarUrl: data.avatarUrl,
          subscription: {
            tier: data.subscription_tier,
            maxChannels: data.max_channels,
            totalTokens: data.total_tokens,
            usedTokens: data.used_tokens,
            renewalDate: data.billing_cycle_start?.toDate?.() ? data.billing_cycle_start.toDate().toISOString() : new Date().toISOString(),
            billingInterval: data.billing_interval || 'MONTHLY'
          },
          streak: data.streak || 0,
          lastActiveDate: data.last_active_date || '',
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

    // Listen to Videos
    const qVideos = query(collection(db, 'videos'), where('userId', '==', currentUser.uid));
    const unsubVideos = onSnapshot(qVideos, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as YouTubeVideo));
      setVideos(docs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'videos'));

    // Listen to Comment Logs
    const qComments = query(
      collection(db, 'comment_logs'), 
      where('userId', '==', currentUser.uid)
    );
    const unsubComments = onSnapshot(qComments, (snapshot) => {
      const docs = snapshot.docs
        .map(d => {
          const data = d.data();
          if (!data.channelId) return null; // Filter out malformed/old demo data
          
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
        })
        .filter((c): c is YouTubeComment => c !== null);
      setComments(docs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'comment_logs'));

    return () => {
      unsubProfile();
      unsubChannels();
      unsubVideos();
      unsubComments();
    };
  }, [currentUser, isAuthReady]);

  useEffect(() => {
    if (!currentUser || !userProfile || !userProfile.lastActiveDate) return;

    const today = new Date().toISOString().split('T')[0];
    const lastActive = userProfile.lastActiveDate;

    if (lastActive !== today) {
      const lastDate = new Date(lastActive);
      const currentDate = new Date(today);
      const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      let newStreak = userProfile.streak;
      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      } else if (!lastActive) {
        newStreak = 1;
      }

      const profileRef = doc(db, 'profiles', currentUser.uid);
      updateDoc(profileRef, {
        streak: newStreak,
        last_active_date: today
      }).catch(err => console.error("Streak sync failed", err));
    }
  }, [currentUser?.uid, userProfile?.lastActiveDate]);

  useEffect(() => {
    if (!currentUser || !userProfile || !isAuthReady) return;

    const urlParams = new URLSearchParams(window.location.search);
    const stripeStatus = urlParams.get('stripe_status');
    const tier = urlParams.get('tier') as any;
    const interval = urlParams.get('interval') as any;

    if (stripeStatus === 'success' && tier && interval) {
      const upgrade = async () => {
        const config: any = {
          PRO: { maxChannels: 5, totalTokens: 500 },
          ULTIMATE: { maxChannels: 20, totalTokens: 2000 }
        };
        const limits = config[tier];
        if (!limits) return;

        const profileRef = doc(db, 'profiles', currentUser.uid);
        try {
          await updateDoc(profileRef, {
            subscription_tier: tier,
            billing_interval: interval,
            max_channels: limits.maxChannels,
            total_tokens: limits.totalTokens,
            billing_cycle_start: Timestamp.now()
          });
          // Remove params from URL to prevent re-execution
          window.history.replaceState({}, '', '/');
          console.log("Subscription upgrade verified and persisted.");
          setPaymentFeedback({ 
            status: 'success', 
            message: `Neural Link Optimized: ${tier} Node Active.` 
          });
        } catch (error) {
          console.error("Failed to verify subscription on client:", error);
          setPaymentFeedback({ 
            status: 'error', 
            message: "Grid Sync Failed: Manual verification required." 
          });
        }
      };
      upgrade();
    } else if (stripeStatus === 'cancel') {
      setPaymentFeedback({ 
        status: 'cancel', 
        message: "Grid Transaction Aborted: Session Terminated." 
      });
      window.history.replaceState({}, '', '/');
    }
  }, [currentUser?.uid, userProfile?.id, isAuthReady]);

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
      case "videos":
        return <Videos videos={videos} channels={channels} />;
      case "comments":
        return <Comments initialComments={comments} channels={channels} onUpdateTokens={handleUpdateTokens} persona={userProfile.persona} />;
      case "blueprint":
        return <Blueprint />;
      case "channels":
        return <Channels channels={channels} />;
      case "settings":
        return <Settings user={userProfile} />;
      case "profile":
        return <Profile user={userProfile} />;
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
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} user={userProfile} />
        
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {userProfile && <Header user={userProfile} />}
          
          <main className="flex-1 overflow-y-auto p-8 relative">
            {/* Payment Feedback Toast */}
            <AnimatePresence>
              {paymentFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: -20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.9 }}
                  className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
                >
                  <div className={`px-6 py-3 rounded-2xl border flex items-center space-x-4 shadow-2xl backdrop-blur-xl ${
                    paymentFeedback.status === 'success' 
                      ? 'bg-green-500/10 border-green-500/20 text-green-400' 
                      : paymentFeedback.status === 'cancel'
                      ? 'bg-white/5 border-white/10 text-gray-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    {paymentFeedback.status === 'success' ? <CheckCircle size={18} /> : 
                     paymentFeedback.status === 'cancel' ? <AlertCircle size={18} /> : <XCircle size={18} />}
                    <span className="text-xs font-black uppercase tracking-widest">{paymentFeedback.message}</span>
                    <button 
                      onClick={() => setPaymentFeedback(null)}
                      className="ml-4 p-1 hover:bg-white/10 rounded-lg pointer-events-auto transition-colors"
                    >
                      <XCircle size={14} className="opacity-50" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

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


