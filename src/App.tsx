import React, { useState, useEffect, startTransition, useTransition } from 'react';
import { UserProfile, EcoStats, CalculatorInput, EmissionBreakdown, DailyTask, EcoChallenge, ForumPost, Quiz, ActivityLog } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Calculator from './components/Calculator';
import EcoBot from './components/EcoBot';
import Gamification from './components/Gamification';
import Community from './components/Community';
import LearningHub from './components/LearningHub';
import RealTimeSection from './components/RealTimeSection';
import AdminPanel from './components/AdminPanel';
import Marketplace from './components/Marketplace';
import Analytics from './components/Analytics';
import Settings from './components/Settings';

import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithRedirect, 
  getRedirectResult, 
  browserLocalPersistence, 
  setPersistence, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  getDocs, 
  onSnapshot,
  increment,
  arrayUnion,
  getDocFromServer
} from 'firebase/firestore';

import { Leaf, Shield, User, ArrowRight, Activity, Sparkles, Check, Flame, X, Lock, AlertCircle } from 'lucide-react';
import firebaseConfig from '../firebase-applet-config.json';

const QUIZ_TEMPLATES = [
  {
    id: 'q1',
    title: 'Compost & Waste Academy',
    description: 'Learn the true art of reducing methane landfill emissions through proper composting and separation cycles.',
    completed: false,
    questions: [
      {
        id: 1,
        question: 'What is the standard harmful gas released by organic food waste rotting in oxygen-depleted landfill environments?',
        options: ['Carbon Monoxide', 'Methane (CH4)', 'Nitrous Oxide', 'Sulfur Dioxide'],
        correctIndex: 1,
        explanation: 'When organic waste decomposing inside compressed landfills is blocked from oxygen, anaerobic bacteria generate Methane (CH4), a greenhouse gas upwards of 28x more potent than CO2.'
      },
      {
        id: 2,
        question: 'Which of these items is typically NOT compostable in regular home-based thermal soil boxes?',
        options: ['Fruit peels and onion skins', 'Coffee grounds and papers', 'Beef slices or dairy leftovers', 'Dry foliage and garden leaves'],
        correctIndex: 2,
        explanation: 'Meats, dairy and oily items often attract scavengers and rot with high odor before proper breakdown occurs, making them unsuitable for small domestic backyard composting setups.'
      }
    ]
  },
  {
    id: 'q2',
    title: 'Active Mobility Transition',
    description: 'Assess how low-carbon active transportation choices (bicyles, trains, and electric buses) protect our shared ambient air.',
    completed: true,
    score: 100,
    questions: [
      {
        id: 1,
        question: 'Which major transportation choice emits the lowest levels of carbon per passenger-kilometer?',
        options: ['Gasoline SUV single driver', 'Electric train / urban subway', 'Commercial diesel bus tracker', 'Domestic hybrid sedan vehicle'],
        correctIndex: 1,
        explanation: 'Electric mass transit systems utilize energy highly efficiently per individual, especially in areas with renewable utility grids.'
      }
    ]
  },
  {
    id: 'q3',
    title: 'Residential Energy Awareness',
    description: 'Test your understanding of phantom standby power and appliance rating efficiencies.',
    completed: false,
    questions: [
      {
        id: 1,
        question: 'What is the term for domestic electronics consuming power even when switched off but left plugged in?',
        options: ['Static flow', 'Vampire / Phantom power draw', 'Phantom resistance', 'Surge potential'],
        correctIndex: 1,
        explanation: 'Many devices use standby power (phantom load) to keep internal clocks, indicators, or remotes active, making up to 10% of standard home utility bills.'
      }
    ]
  }
];

// --- CORE CARBON CALCULATOR ALGORITHM DUPLICATION FOR CLIENT-SIDE SYNC ---
function evaluateEmissions(input: CalculatorInput): EmissionBreakdown {
  const carKmsYear = (input.carUsage || 0) * 52;
  let carFactor = 0.18;
  if (input.carFuelType === 'diesel') carFactor = 0.20;
  if (input.carFuelType === 'hybrid') carFactor = 0.09;
  if (input.carFuelType === 'electric') carFactor = 0.04;
  const transportCar = (carKmsYear * carFactor) / 1000;

  const transportPublic = (((input.publicTransport || 0) * 52 * 25) * 0.04) / 1000;
  const transportFlights = (((input.flightsShort || 0) * 180) + ((input.flightsLong || 0) * 900)) / 1000;
  const transportationTotal = transportCar + transportPublic + transportFlights;

  const yearlyElectricity = (input.electricityUsage || 0) * 12;
  const gridFactor = input.renewableEnergy ? 0.04 : 0.42;
  let applianceMultiplier = 1.0;
  if (input.applianceRating === 'A+++') applianceMultiplier = 0.75;
  if (input.applianceRating === 'B') applianceMultiplier = 1.1;
  if (input.applianceRating === 'C') applianceMultiplier = 1.25;
  if (input.applianceRating === 'D') applianceMultiplier = 1.4;

  const homeElectricity = (yearlyElectricity * gridFactor * applianceMultiplier) / 1000;
  const acYearlyKwh = (input.acUsage || 0) * 1.2 * 365;
  const homeAc = (acYearlyKwh * gridFactor) / 1000;
  const homeWater = ((input.waterConsumption || 0) * 365 * 0.0003) / 1000;
  const homeEnergyTotal = homeElectricity + homeAc + homeWater;

  let foodBase = 2.0;
  if (input.dietType === 'vegan') foodBase = 0.7;
  if (input.dietType === 'vegetarian') foodBase = 1.1;
  if (input.dietType === 'pescatarian') foodBase = 1.4;
  if (input.dietType === 'meat-heavy') foodBase = 3.2;

  let foodScale = 1.0;
  if (input.dairyConsumption === 'high') foodScale += 0.15;
  if (input.dairyConsumption === 'low') foodScale -= 0.05;
  if (input.dairyConsumption === 'none') foodScale -= 0.10;

  if (input.foodWaste === 'high') foodScale += 0.20;
  if (input.foodWaste === 'low') foodScale -= 0.05;
  if (input.foodWaste === 'none') foodScale -= 0.10;

  if (input.packagedFood === 'always') foodScale += 0.15;
  if (input.packagedFood === 'rarely') foodScale -= 0.05;
  if (input.packagedFood === 'never') foodScale -= 0.10;

  const foodTotal = foodBase * foodScale;

  const shoppingOnline = ((input.onlineShopping || 0) * 12 * 2.5) / 1000;
  const shoppingClothes = ((input.clothingPurchases || 0) * 12 * 16.0) / 1000;
  const shoppingElectronics = ((input.electronicDevices || 0) * 85.0) / 1000;
  
  let plasticFactor = 100;
  if (input.plasticUsage === 'minimal') plasticFactor = 15;
  if (input.plasticUsage === 'excessive') plasticFactor = 280;
  const lifestyleTotal = shoppingOnline + shoppingClothes + shoppingElectronics + (plasticFactor / 1000);

  let wasteBase = (input.garbageBags || 0) * 52 * 4.2;
  if (input.recyclingHabits === 'always') wasteBase *= 0.7;
  if (input.recyclingHabits === 'sometimes') wasteBase *= 0.9;
  if (input.composting) wasteBase *= 0.8;
  const wasteTotal = wasteBase / 1000;

  const total = transportationTotal + homeEnergyTotal + foodTotal + lifestyleTotal + wasteTotal;

  return {
    transportation: Number(transportationTotal.toFixed(2)),
    homeEnergy: Number(homeEnergyTotal.toFixed(2)),
    food: Number(foodTotal.toFixed(2)),
    lifestyle: Number(lifestyleTotal.toFixed(2)),
    waste: Number(wasteTotal.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
}

export default function App() {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');

  // Primary platform states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<EcoStats | null>(null);
  const [calculatorInput, setCalculatorInput] = useState<CalculatorInput | null>(null);
  const [breakdown, setBreakdown] = useState<EmissionBreakdown | null>(null);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [challenges, setChallenges] = useState<EcoChallenge[]>([]);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [purchases, setPurchases] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [redirectLoading, setRedirectLoading] = useState<boolean>(false);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const formatAuthError = (error: any): string => {
    switch (error?.code) {
      case 'auth/operation-not-allowed':
        return 'Registration/Login is currently disabled. You MUST enable "Email/Password" and "Google" as Sign-In Providers in your Firebase Console (Authentication > Sign-in Method).';
      case 'auth/email-already-in-use':
        return 'An account with this email address already exists. Please log in instead or use Google.';
      case 'auth/weak-password':
        return 'The password is too weak. It must be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email address or password. Please verify your credentials and try again.';
      case 'auth/network-request-failed':
        return 'A network latency or connectivity error occurred. Please check your internet connection.';
      case 'auth/redirect-cancelled-by-user':
        return 'The Google sign-in redirect was cancelled before completion.';
      default:
        return error?.message || 'An unexpected authentication exception transpired.';
    }
  };

  // Secure dynamic JWT bearer token generator
  const getFirebaseIdToken = async (): Promise<string | null> => {
    try {
      if (auth.currentUser) {
        return await auth.currentUser.getIdToken(true); // force refresh to keep temporal accuracy
      }
    } catch (e) {
      console.error("Error generating secure ID Token:", e);
    }
    return null;
  };

  // Layout UI states
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info'>('success');

  const [isPending, startTransitionHook] = useTransition();

  // Toast notifier trigger helper
  const triggerToast = (msg: string, type: 'success' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const logActivity = async (text: string, type: 'success' | 'info' | 'badge' | 'quest', co2Saved?: number) => {
    if (!auth.currentUser) return;
    try {
      const uid = auth.currentUser.uid;
      const activityId = `act_${Date.now()}`;
      const newActivity = {
        id: activityId,
        text,
        type,
        co2Saved: co2Saved || null,
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'users', uid, 'activities', activityId), newActivity);
    } catch (err) {
      console.error("Error logging activity:", err);
    }
  };

  const handleRegenerateTasks = async () => {
    if (!auth.currentUser || !breakdown) {
      triggerToast("Please evaluate your carbon footprint first!", "info");
      return;
    }
    setIsRegenerating(true);
    triggerToast("AI model analyzing carbon sectors...", "info");
    try {
      const uid = auth.currentUser.uid;
      const idToken = await getFirebaseIdToken();
      const res = await fetch('/api/gamification/tasks/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': idToken ? `Bearer ${idToken}` : ''
        },
        body: JSON.stringify({ breakdown })
      });
      const data = await res.json();
      if (data.tasks && data.tasks.length > 0) {
        // Clear old ones first to prevent leftovers
        const qSnap = await getDocs(collection(db, 'users', uid, 'tasks'));
        for (const d of qSnap.docs) {
          await setDoc(doc(db, 'users', uid, 'tasks', d.id), { completed: false }, { merge: true });
        }
        
        // Populate new ones
        for (const t of data.tasks) {
          await setDoc(doc(db, 'users', uid, 'tasks', t.id), t);
        }
        
        await logActivity("Regenerated custom daily sustainability tasks using AI analyzer.", "info");
        triggerToast("AI successfully generated 5 custom climate missions!", "success");
      } else {
        throw new Error("No tasks returned");
      }
    } catch (err) {
      console.error(err);
      triggerToast("AI offline. Generated fallback optimal tasks in-situ.", "info");
      
      // Fallback manual seeding with dynamic values
      const uid = auth.currentUser.uid;
      const fallbackTasks = [
        { id: 'f_t1', title: 'Completely avoid red meat today', rewardPoints: 50, completed: false, type: 'food' as const, difficulty: 'easy' as const, co2Saved: 2.1, description: 'Shifting your diet away from beef saves huge water levels.' },
        { id: 'f_t2', title: 'Log active biking miles under 8km', rewardPoints: 45, completed: false, type: 'transport' as const, difficulty: 'medium' as const, co2Saved: 3.2, description: 'Replaces solo motor travel, lowering transport exhaust.' },
        { id: 'f_t3', title: 'Keep AC turned off during morning peak', rewardPoints: 30, completed: false, type: 'energy' as const, difficulty: 'easy' as const, co2Saved: 1.4, description: 'Saves immediate grid burden during high intensity hours.' }
      ];
      for (const t of fallbackTasks) {
        await setDoc(doc(db, 'users', uid, 'tasks', t.id), t);
      }
    } finally {
      setIsRegenerating(false);
    }
  };

  // 1. Connection Validation as requested by strict skill instructions
  const testConnection = async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  };

  useEffect(() => {
    testConnection();
  }, []);

  // 1.5. Configure session persistence and process Google sign-in redirect results
  useEffect(() => {
    let active = true;
    const handleInitialAuth = async () => {
      setRedirectLoading(true);
      setAuthError(null);
      
      // Safety timeout: if persistence check or getRedirectResult takes more than 4 seconds,
      // release the loader so the user is not frozen on a blank loading screen, especially inside sandboxed frames.
      const safetyTimeout = setTimeout(() => {
        if (active) {
          console.warn("Google Auth redirection/persistence config timed out. Continuing to main application gateway.");
          setRedirectLoading(false);
        }
      }, 4000);

      try {
        // Enforce browserLocalPersistence for secure, production-ready persistent sessions
        try {
          await setPersistence(auth, browserLocalPersistence);
        } catch (pe) {
          console.warn("Persistence setting not fully supported in this context:", pe);
        }
        
        // Retrieve redirect result if coming back from Google authentication
        const result = await getRedirectResult(auth);
        if (result && result.user && active) {
          triggerToast('Google account linked and authenticated successfully!', 'success');
          // Route user directly to the core dashboard
          startTransition(() => {
            setActiveTab('dashboard');
          });
        }
      } catch (error: any) {
        console.error("Firebase Auth initialization/redirect error:", error);
        if (active) {
          // Handle cancelled flow and errors gracefully
          if (
            error.code === 'auth/cancelled-popup-request' ||
            error.code === 'auth/popup-closed-by-user' ||
            error.code === 'auth/redirect-cancelled-by-user'
          ) {
            triggerToast('Google sign-in was cancelled.', 'info');
          } else if (error.code === 'auth/credential-already-in-use') {
            const msg = 'This Google account is already linked to another custom email account.';
            triggerToast(msg, 'info');
            setAuthError(msg);
          } else {
            const msg = formatAuthError(error);
            triggerToast(msg, 'info');
            setAuthError(msg);
          }
        }
      } finally {
        clearTimeout(safetyTimeout);
        if (active) {
          setRedirectLoading(false);
        }
      }
    };

    handleInitialAuth();
    return () => {
      active = false;
    };
  }, []);

  // 2. Main Firebase Auth State Change Sync Listener
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setLoading(true);
        setAuthError(null);
        
        let timeoutFired = false;
        // Safety timeout of 5 seconds for fetching or initializing user datasets
        const datasetTimeout = setTimeout(() => {
          timeoutFired = true;
          console.warn("Firestore environmental profile load timed out.");
          if (active) {
            triggerToast("Profile loading timed out. Retrying or clearing setup...", "info");
            setLoading(false);
          }
        }, 5000);

        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          
          // Helper with timeout to fetch a document
          const fetchWithTimeout = async <T,>(promise: Promise<T>, description: string): Promise<T> => {
            return Promise.race([
              promise,
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error(`${description} request timed out`)), 4500)
              )
            ]);
          };

          const userDocSnap = await fetchWithTimeout(getDoc(userDocRef), "User profile");
          
          if (!userDocSnap.exists()) {
            if (timeoutFired) return;
            // Setup default user structures on first login
            const cleanEmail = currentUser.email || 'eco.guardian@ecotrack.ai';
            const cleanName = currentUser.displayName || authName || cleanEmail.split('@')[0];
            const cleanAvatar = currentUser.photoURL || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150';
            
            const initialProfile: UserProfile = {
              name: cleanName,
              email: cleanEmail,
              avatar: cleanAvatar,
              bio: 'Susty enthusiast and daily cycler. Join me on my quest for net zero!',
              ecoLevel: 3,
              badge: 'Green Guardian',
            };
            
            const initialStats: EcoStats = {
              points: 1250,
              level: 3,
              streak: 8,
              savedEmissions: 247.5,
              rank: 12,
              badges: ['Conscious Commuter', 'Water Saver', 'Recycling Hero'],
            };
            
            const initialInput: CalculatorInput = {
              carUsage: 80,
              carFuelType: 'gasoline',
              bikeUsage: 10,
              publicTransport: 3,
              flightsShort: 1,
              flightsLong: 0,
              electricityUsage: 250,
              acUsage: 4,
              renewableEnergy: false,
              waterConsumption: 180,
              applianceRating: 'A',
              dietType: 'omnivore',
              dairyConsumption: 'medium',
              foodWaste: 'medium',
              packagedFood: 'often',
              onlineShopping: 4,
              plasticUsage: 'moderate',
              clothingPurchases: 2,
              electronicDevices: 1,
              recyclingHabits: 'sometimes',
              composting: false,
              garbageBags: 3,
            };

            const initialBreakdown = evaluateEmissions(initialInput);
            
            // Set basic documents 
            await fetchWithTimeout(setDoc(userDocRef, initialProfile), "Set initial profile");
            await fetchWithTimeout(setDoc(doc(db, 'users', currentUser.uid, 'stats', 'current'), initialStats), "Set initial stats");
            await fetchWithTimeout(setDoc(doc(db, 'users', currentUser.uid, 'calculator', 'input'), initialInput), "Set initial calculator input");
            await fetchWithTimeout(setDoc(doc(db, 'users', currentUser.uid, 'calculator', 'breakdown'), initialBreakdown), "Set initial breakdown");
            
            // Populate default tasks
            const defaultTasksList = [
              { id: 't1', title: 'Cycle or walk to work (under 5km)', rewardPoints: 50, completed: true, type: 'transport' },
              { id: 't2', title: 'Unplug stand-by energy loads', rewardPoints: 30, completed: false, type: 'energy' },
              { id: 't3', title: 'Complete a meat-free day', rewardPoints: 40, completed: false, type: 'food' },
              { id: 't4', title: 'Avoid plastic packaging today', rewardPoints: 40, completed: true, type: 'waste' },
              { id: 't5', title: 'Hang dry clothes instead of heating dryer', rewardPoints: 30, completed: false, type: 'energy' }
            ];
            for (const t of defaultTasksList) {
              await fetchWithTimeout(setDoc(doc(db, 'users', currentUser.uid, 'tasks', t.id), t), `Set default task ${t.id}`);
            }
            
            // Populate default quizzes completions metadata
            const defaultQuizzesList = [
              { id: 'q1', title: 'Compost & Waste Academy', completed: false },
              { id: 'q2', title: 'Active Mobility Transition', completed: true, score: 100 },
              { id: 'q3', title: 'Residential Energy Awareness', completed: false }
            ];
            for (const q of defaultQuizzesList) {
              await fetchWithTimeout(setDoc(doc(db, 'users', currentUser.uid, 'quizzes', q.id), q), `Set default quiz ${q.id}`);
            }

            if (active && !timeoutFired) {
              setProfile(initialProfile);
              setStats(initialStats);
              setCalculatorInput(initialInput);
              setBreakdown(initialBreakdown);
              setIsAuthenticated(true);
            }
          } else {
            if (timeoutFired) return;
            // Already initialized, load initial snapshots
            const profileData = userDocSnap.data() as UserProfile;
            
            const statsSnap = await fetchWithTimeout(getDoc(doc(db, 'users', currentUser.uid, 'stats', 'current')), "Fetch current stats");
            const calcSnap = await fetchWithTimeout(getDoc(doc(db, 'users', currentUser.uid, 'calculator', 'input')), "Fetch calculator input");
            const breakSnap = await fetchWithTimeout(getDoc(doc(db, 'users', currentUser.uid, 'calculator', 'breakdown')), "Fetch database emissions breakdown");

            if (active && !timeoutFired) {
              setProfile(profileData);
              if (statsSnap.exists()) setStats(statsSnap.data() as EcoStats);
              if (calcSnap.exists()) setCalculatorInput(calcSnap.data() as CalculatorInput);
              if (breakSnap.exists()) setBreakdown(breakSnap.data() as EmissionBreakdown);
              
              setIsAuthenticated(true);
            }
          }
        } catch (err: any) {
          console.error("Error setting up Firebase user profile setup data:", err);
          if (active && !timeoutFired) {
            const errorMsg = formatAuthError(err);
            setAuthError(`Profile calibration failed: ${errorMsg}`);
            triggerToast(`Initialization failed: ${errorMsg}`, "info");
            
            // Set all data back to null
            setProfile(null);
            setStats(null);
            setIsAuthenticated(false);
            
            // Sign out the current user to prevent active invalid session state
            try {
              await signOut(auth);
            } catch (soErr) {
              console.error("Failed to sign out after profile error:", soErr);
            }
          }
        } finally {
          clearTimeout(datasetTimeout);
          if (active) {
            setLoading(false);
          }
        }
      } else {
        if (active) {
          setIsAuthenticated(false);
          setProfile(null);
          setStats(null);
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authName]);

  // 3. Realtime collection sync listeners (Profile, Stats, Calc, Breakdown, Tasks, Quizzes, Challenges, Forum)
  useEffect(() => {
    if (!isAuthenticated || !profile || !auth.currentUser) return;
    const uid = auth.currentUser.uid;

    const unSubProfile = onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) setProfile(snap.data() as UserProfile);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`));

    const unSubStats = onSnapshot(doc(db, 'users', uid, 'stats', 'current'), (snap) => {
      if (snap.exists()) setStats(snap.data() as EcoStats);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/stats/current`));

    const unSubInput = onSnapshot(doc(db, 'users', uid, 'calculator', 'input'), (snap) => {
      if (snap.exists()) setCalculatorInput(snap.data() as CalculatorInput);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/calculator/input`));

    const unSubBreakdown = onSnapshot(doc(db, 'users', uid, 'calculator', 'breakdown'), (snap) => {
      if (snap.exists()) setBreakdown(snap.data() as EmissionBreakdown);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/calculator/breakdown`));

    const unSubTasks = onSnapshot(collection(db, 'users', uid, 'tasks'), async (snap) => {
      const loaded: DailyTask[] = [];
      snap.forEach(d => loaded.push(d.data() as DailyTask));
      if (loaded.length === 0) {
        const defaultTasksList = [
          { id: 't1', title: 'Cycle or walk to work (under 5km)', rewardPoints: 50, completed: false, type: 'transport' as const, difficulty: 'easy' as const, co2Saved: 2.5, description: 'Bicycle or run to minimize carbon combustion.' },
          { id: 't2', title: 'Unplug stand-by energy loads', rewardPoints: 30, completed: false, type: 'energy' as const, difficulty: 'easy' as const, co2Saved: 1.2, description: 'Power down vampire appliances directly from powerboards.' },
          { id: 't3', title: 'Complete a meat-free day', rewardPoints: 40, completed: false, type: 'food' as const, difficulty: 'medium' as const, co2Saved: 1.8, description: 'Feast on plant foods instead of carbon-intensive beef or lamb.' },
          { id: 't4', title: 'Avoid plastic packaging today', rewardPoints: 40, completed: false, type: 'waste' as const, difficulty: 'medium' as const, co2Saved: 0.9, description: 'Decline single-use grocery packages and use a burlap bag.' },
          { id: 't5', title: 'Hang dry clothes instead of heating dryer', rewardPoints: 30, completed: false, type: 'energy' as const, difficulty: 'easy' as const, co2Saved: 1.5, description: 'Benefit from solar convection to dry laundry instead of using standard utility dryers.' }
        ];
        for (const t of defaultTasksList) {
          await setDoc(doc(db, 'users', uid, 'tasks', t.id), t);
        }
      } else {
        setTasks(loaded.sort((a, b) => a.id.localeCompare(b.id)));
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/tasks`));

    const unSubQuizzes = onSnapshot(collection(db, 'users', uid, 'quizzes'), async (snap) => {
      const completions: { [key: string]: { completed: boolean; score?: number } } = {};
      snap.forEach(d => {
        const item = d.data();
        completions[d.id] = { completed: item.completed || false, score: item.score };
      });
      if (Object.keys(completions).length === 0) {
        const defaultQuizzesList = [
          { id: 'q1', title: 'Compost & Waste Academy', completed: false },
          { id: 'q2', title: 'Active Mobility Transition', completed: true, score: 100 },
          { id: 'q3', title: 'Residential Energy Awareness', completed: false }
        ];
        for (const q of defaultQuizzesList) {
          await setDoc(doc(db, 'users', uid, 'quizzes', q.id), q);
        }
      } else {
        const enrichedQuizzes = QUIZ_TEMPLATES.map(q => ({
          ...q,
          completed: completions[q.id]?.completed || false,
          score: completions[q.id]?.score
        }));
        setQuizzes(enrichedQuizzes);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/quizzes`));

    const unSubChallenges = onSnapshot(collection(db, 'challenges'), (snap) => {
      const loaded: EcoChallenge[] = [];
      snap.forEach(d => loaded.push(d.data() as EcoChallenge));
      if (loaded.length > 0) {
        setChallenges(loaded.sort((a,b) => a.id.localeCompare(b.id)));
      } else {
        // Seed default challenges
        const seedChallenges = [
          { id: 'c1', title: 'Car-Free Commute Challenge', description: 'Zero single-passenger vehicle runs for 7 consecutive days.', participantsCount: 1424, daysRemaining: 4, joined: true, rewardPoints: 200, progress: 71, targetValue: 5000, currentValue: 3550, milestones: ['Registration Check ✅', 'First Ride Tracked ✅', 'Target Threshold Progress 70%'] },
          { id: 'c2', title: 'Zero Waste Week', description: 'Separate and compost all organic matter and reuse food containers.', participantsCount: 843, daysRemaining: 6, joined: false, rewardPoints: 350, progress: 44, targetValue: 10000, currentValue: 4400, milestones: ['Organic Bin Installed ✅', 'Reduction Logged'] },
          { id: 'c3', title: 'Sustainable Apparel Quest', description: 'No fashion shopping for 30 days. Repair/refresh your textiles.', participantsCount: 512, daysRemaining: 15, joined: false, rewardPoints: 500, progress: 20, targetValue: 1000, currentValue: 200, milestones: ['Pledge Signed ✅', 'Mend Tutorial Finished'] },
          { id: 'c4', title: 'Solar Gadgets Transition', description: 'Rely purely on solar charging for home auxiliary electronics.', participantsCount: 195, daysRemaining: 18, joined: false, rewardPoints: 400, progress: 12, targetValue: 500, currentValue: 60, milestones: ['Solar Grid Linked'] },
        ];
        seedChallenges.forEach(c => {
          setDoc(doc(db, 'challenges', c.id), c)
            .catch(err => console.error("Error seeding challenge:", err));
        });
        setChallenges(seedChallenges);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'challenges'));

    const unSubForum = onSnapshot(collection(db, 'forumPosts'), (snap) => {
      const loaded: ForumPost[] = [];
      snap.forEach(d => {
        const item = d.data();
        loaded.push({
          id: d.id,
          authorName: item.authorName,
          authorAvatar: item.authorAvatar,
          authorBadge: item.authorBadge || 'Eco Warrior',
          content: item.content,
          likes: item.likes || 0,
          commentsCount: item.commentsCount || 0,
          createdAt: item.createdAt,
          likedByUser: item.likedByUser || false
        });
      });
      setPosts(loaded.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'forumPosts'));

    const unSubLeaderboard = onSnapshot(collection(db, 'leaderboard'), (snap) => {
      const loaded: any[] = [];
      snap.forEach(d => {
        loaded.push({ id: d.id, ...d.data() });
      });
      if (loaded.length === 0) {
        const seedCompetitors = [
          { id: 's_1', name: 'Sarah Green', points: 1950, level: 5, streak: 12, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100' },
          { id: 's_2', name: 'R Rajat Banerjee', points: 1820, level: 4, streak: 8, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' },
          { id: 's_3', name: 'Aria Sharma', points: 1540, level: 4, streak: 6, avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100' },
          { id: 's_4', name: 'Lucas Pratt', points: 1040, level: 3, streak: 3, avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100' }
        ];
        seedCompetitors.forEach((c) => {
          setDoc(doc(db, 'leaderboard', c.id), c)
            .catch(err => console.error("Error seeding competitor:", err));
        });
      } else {
        setLeaderboardData(loaded.sort((a, b) => (b.points || 0) - (a.points || 0)));
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'leaderboard'));

    const unSubActivities = onSnapshot(collection(db, 'users', uid, 'activities'), (snap) => {
      const loaded: ActivityLog[] = [];
      snap.forEach(d => {
        const item = d.data();
        loaded.push({ id: d.id, ...item } as ActivityLog);
      });
      if (loaded.length === 0) {
        const firstLog = {
          id: 'welcome_log',
          text: 'Joined EcoTrack AI platform! Carbon offsets tracking enabled.',
          type: 'info' as const,
          createdAt: new Date().toISOString()
        };
        setDoc(doc(db, 'users', uid, 'activities', 'welcome_log'), firstLog)
          .catch(err => console.error(err));
        setActivities([firstLog]);
      } else {
        setActivities(loaded.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/activities`));

    // Populate static articles
    setArticles([
      {
        id: 'art1',
        title: 'Vampire Appliances: Unplugging the Phantom Energy Load',
        category: 'Home Energy',
        readTime: '3 min read',
        summary: 'Learn about domestic loads that silently drain power from wall outlets even when seemingly turned off.',
        content: 'Did you know that many consumer electronics continue consuming electric current even when fully shut down? This is known as vampire load or standby power draw. Things like gaming consoles, TV standby lights, and wall chargers convert energy to heat 24/7. Simply using smart power strips can reduce household emissions by 250kg of CO2 per year!'
      },
      {
        id: 'art2',
        title: 'Decarbonizing Your Diet: The Impact of Food Choice',
        category: 'Sustainable Food',
        readTime: '5 min read',
        summary: 'An exploration of local seasonal agriculture versus red meat emissions in our daily caloric intakes.',
        content: 'While buying regional food supports local growers, what we eat has a far larger emissions footprint than where it comes from. Produce flown across oceans has high delivery rates, but beef generation requires vast tracts of water and feed, releasing enteric fermentation emissions. Adopting a plant-rich diet just three days a week reduces private food footprints by over 40%!'
      }
    ]);

    return () => {
      unSubProfile();
      unSubStats();
      unSubInput();
      unSubBreakdown();
      unSubTasks();
      unSubQuizzes();
      unSubChallenges();
      unSubForum();
      unSubLeaderboard();
      unSubActivities();
    };
  }, [isAuthenticated]);

  // 3b. Sync current user points and stats back to public leaderboard whenever stats or profile change
  useEffect(() => {
    if (isAuthenticated && auth.currentUser && stats && profile) {
      const uid = auth.currentUser.uid;
      setDoc(doc(db, 'leaderboard', uid), {
        name: profile.name,
        avatar: profile.avatar,
        points: stats.points,
        level: stats.level,
        streak: stats.streak,
        savedEmissions: stats.savedEmissions
      }, { merge: true })
        .catch(err => console.error("Error updating user status in public leaderboard:", err));
    }
  }, [isAuthenticated, stats?.points, stats?.level, profile?.name, profile?.avatar]);

  const handleResetPassword = async () => {
    setAuthError(null);
    if (!authEmail.trim()) {
      const msg = 'Please enter your email address first so we can dispatch a reset link.';
      triggerToast(msg, 'info');
      setAuthError(msg);
      return;
    }
    try {
      await sendPasswordResetEmail(auth, authEmail);
      triggerToast('Password reset email dispatched! Please check your inbox.', 'success');
    } catch (err: any) {
      console.error("Reset error:", err);
      const msg = formatAuthError(err);
      triggerToast(msg, 'info');
      setAuthError(msg);
    }
  };

  const handleSendVerification = async () => {
    setAuthError(null);
    if (!auth.currentUser) {
      const msg = 'Action unauthorized. You must be authenticated first.';
      triggerToast(msg, 'info');
      setAuthError(msg);
      return;
    }
    try {
      await sendEmailVerification(auth.currentUser);
      triggerToast('Confirmation verification email sent! Check your spam folder.', 'success');
    } catch (err: any) {
      console.error("Verification error:", err);
      const msg = formatAuthError(err);
      triggerToast(msg, 'info');
      setAuthError(msg);
    }
  };

  // Auth Submit Action handler
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authEmail.trim() || !authPassword.trim()) {
      const msg = 'Password details and structural credentials are required.';
      triggerToast(msg, 'info');
      setAuthError(msg);
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'signup') {
        const userCred = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        if (userCred.user) {
          try {
            await sendEmailVerification(userCred.user);
          } catch (ve) {
            console.warn("Failed sending verification immediately:", ve);
          }
        }
        triggerToast('Eco Track account registered first-hand securely! verification email dispatched!', 'success');
      } else {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
        triggerToast('Welcome back, Eco Guardian!', 'success');
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      const msg = formatAuthError(error);
      triggerToast(msg, 'info');
      setAuthError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google Authentication redirect (no popups)
  const handleGoogleAuth = async () => {
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    setLoading(true);
    try {
      await signInWithRedirect(auth, provider);
    } catch (error: any) {
      console.error("Google redirect login failure:", error);
      const msg = formatAuthError(error);
      triggerToast(msg, 'info');
      setAuthError(msg);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setIsAuthenticated(false);
      setProfile(null);
      setStats(null);
      setCalculatorInput(null);
      setBreakdown(null);
      setTasks([]);
      setChallenges([]);
      setPosts([]);
      setQuizzes([]);
      triggerToast('Signed out of EcoTrack AI platform.', 'info');
    } catch (error) {
      console.error("Logout failure:", error);
    } finally {
      setLoading(false);
    }
  };

  // Trigger task completions in Firestore
  const handleToggleTask = async (id: string) => {
    if (!auth.currentUser || !stats) return;
    try {
      const taskRef = doc(db, 'users', auth.currentUser.uid, 'tasks', id);
      const matched = tasks.find(t => t.id === id);
      if (!matched) return;

      const nextCompleted = !matched.completed;
      let ptsDiff = 0;
      let emissionsDiff = 0;
      const factorValue = matched.co2Saved || (matched.type === 'transport' ? 2.5 : 1.2);

      if (nextCompleted) {
        ptsDiff = matched.rewardPoints;
        emissionsDiff = factorValue;
      } else {
        ptsDiff = -matched.rewardPoints;
        emissionsDiff = -factorValue;
      }

      const nextPoints = Math.max(0, stats.points + ptsDiff);
      const nextEmissions = Number(Math.max(0, stats.savedEmissions + emissionsDiff).toFixed(2));
      const nextLevel = Math.floor(nextPoints / 500) + 1;
      const nextStreak = nextCompleted ? Math.min(stats.streak + 1, 30) : stats.streak;

      // Firestore writes
      await setDoc(taskRef, { completed: nextCompleted }, { merge: true });
      await setDoc(doc(db, 'users', auth.currentUser.uid, 'stats', 'current'), {
        points: nextPoints,
        savedEmissions: nextEmissions,
        level: nextLevel,
        streak: nextStreak
      }, { merge: true });

      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        ecoLevel: nextLevel
      }, { merge: true });

      if (nextCompleted) {
        await logActivity(`Completed mission: "${matched.title}". Reduced footprint by ${factorValue} kg CO₂!`, 'success', factorValue);
        triggerToast(`Congratulations! Commited action. Winner of +${matched.rewardPoints} EcoPoints!`, 'success');
      } else {
        await logActivity(`Uncompleted task: "${matched.title}".`, 'info');
        triggerToast('Action status retrieved.', 'info');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}/tasks/${id}`);
    }
  };

  // Handle Joining Challenges in Firestore
  const handleJoinChallenge = async (id: string) => {
    try {
      const chalRef = doc(db, 'challenges', id);
      const matching = challenges.find(c => c.id === id);
      if (!matching) return;

      const nextJoined = !matching.joined;
      const nextCount = nextJoined ? matching.participantsCount + 1 : Math.max(0, matching.participantsCount - 1);

      await setDoc(chalRef, {
        joined: nextJoined,
        participantsCount: nextCount
      }, { merge: true });

      if (nextJoined) {
        await logActivity(`Registered for community Team Quest: "${matching.title}". Joining global offset team!`, 'quest');
        triggerToast(`Successfully registered to Quest team: "${matching.title}"!`, 'success');
      } else {
        await logActivity(`Left Team Quest: "${matching.title}".`, 'info');
        triggerToast('Left challenge quest registry.', 'info');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `challenges/${id}`);
    }
  };

  // Handle calculator evaluation submission
  const handleSaveInputs = async (inputs: Partial<CalculatorInput>) => {
    if (!auth.currentUser || !stats || !calculatorInput) return;
    try {
      const fullInput = { ...calculatorInput, ...inputs };
      const computedBreakdown = evaluateEmissions(fullInput);

      await setDoc(doc(db, 'users', auth.currentUser.uid, 'calculator', 'input'), fullInput);
      await setDoc(doc(db, 'users', auth.currentUser.uid, 'calculator', 'breakdown'), computedBreakdown);

      const nextPoints = stats.points + 100;
      const nextLevel = Math.floor(nextPoints / 500) + 1;

      await setDoc(doc(db, 'users', auth.currentUser.uid, 'stats', 'current'), {
        points: nextPoints,
        level: nextLevel
      }, { merge: true });

      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        ecoLevel: nextLevel
      }, { merge: true });

      await logActivity(`Re-calculated carbon metrics. Baseline emission footprint is ${computedBreakdown.total} Tons CO2e/year.`, 'info');
      triggerToast('Environmental calculations compiled completely! Carbon Shares updated!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}/calculator`);
    }
  };

  // Export CSV down of metrics
  const handleExportCSV = async () => {
    const idToken = await getFirebaseIdToken();
    window.open(`/api/calculator/export?token=${idToken || ''}`, '_blank');
    triggerToast('Carbon evaluation CSV report compiled successfully!', 'success');
  };

  // Forum share published actions in Firestore
  const handleAddPost = async (content: string) => {
    if (!auth.currentUser || !profile || !stats) return;
    try {
      const postId = `f_${Date.now()}`;
      const postRef = doc(db, 'forumPosts', postId);

      const payload = {
        id: postId,
        authorName: profile.name,
        authorAvatar: profile.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        authorBadge: profile.badge || 'Green Commuter',
        content: content,
        likes: 0,
        commentsCount: 0,
        createdAt: new Date().toISOString()
      };

      await setDoc(postRef, payload);

      const nextPoints = stats.points + 25;
      const nextLevel = Math.floor(nextPoints / 500) + 1;

      await setDoc(doc(db, 'users', auth.currentUser.uid, 'stats', 'current'), {
        points: nextPoints,
        level: nextLevel
      }, { merge: true });

      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        ecoLevel: nextLevel
      }, { merge: true });

      triggerToast('Tip published on Community Discussions forum! Earned +25 Pts!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `forumPosts`);
    }
  };

  const handleLikePost = async (id: string) => {
    try {
      const postRef = doc(db, 'forumPosts', id);
      await setDoc(postRef, {
        likes: increment(1)
      }, { merge: true });
      triggerToast('Supported eco discussion post!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `forumPosts/${id}`);
    }
  };

  // Buy marketplace rewards with points
  const handleBuyProduct = async (productId: string, pointsCost: number) => {
    if (!auth.currentUser || !stats) return;
    try {
      if (stats.points < pointsCost) {
        triggerToast('Insufficient EcoTrack points for this redemption item!', 'info');
        return;
      }

      const nextPoints = stats.points - pointsCost;
      const nextLevel = Math.floor(nextPoints / 500) + 1;

      await setDoc(doc(db, 'users', auth.currentUser.uid, 'stats', 'current'), {
        points: nextPoints,
        level: nextLevel
      }, { merge: true });

      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        ecoLevel: nextLevel
      }, { merge: true });

      setPurchases(prev => [...prev, productId]);
      triggerToast('Eco redemption certificate coupon claimed successfully! Codes stored below!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}/stats/current`);
    }
  };

  // Submit quiz answer logic in Firestore
  const handleSubmitQuiz = async (quizId: string, answers: number[]) => {
    if (!auth.currentUser || !stats || !quizzes) return;
    try {
      const targetQuiz = quizzes.find(q => q.id === quizId);
      if (!targetQuiz) return;

      let scoreCount = 0;
      targetQuiz.questions.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) {
          scoreCount++;
        }
      });

      const parsedScore = Math.round((scoreCount / targetQuiz.questions.length) * 100);
      const isCompletedSuccessful = parsedScore >= 75;

      await setDoc(doc(db, 'users', auth.currentUser.uid, 'quizzes', quizId), {
        id: quizId,
        title: targetQuiz.title,
        completed: isCompletedSuccessful,
        score: parsedScore
      });

      if (isCompletedSuccessful) {
        const nextPoints = stats.points + 150;
        const nextLevel = Math.floor(nextPoints / 500) + 1;

        await setDoc(doc(db, 'users', auth.currentUser.uid, 'stats', 'current'), {
          points: nextPoints,
          level: nextLevel,
          badges: arrayUnion('Climate Academy Graduate')
        }, { merge: true });

        await setDoc(doc(db, 'users', auth.currentUser.uid), {
          ecoLevel: nextLevel
        }, { merge: true });

        await logActivity(`Aced climate quiz: "${targetQuiz.title}" with a score of ${parsedScore}%. Earned "Climate Academy Graduate" badge!`, 'badge');
        triggerToast('Outstanding! 100% Score! Eco Graduate Badge & +150 Points uncoupled!', 'success');
      } else {
        await logActivity(`Submitted quiz: "${targetQuiz.title}" with score ${parsedScore}%.`, 'info');
        triggerToast(`Exam compiled: Scored ${parsedScore}%. Feel free to study and challenge again!`, 'info');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}/quizzes/${quizId}`);
    }
  };

  // Admin controls
  const handleAddChallenge = async (title: string, reward: number, desc: string) => {
    try {
      const customId = `c_${Date.now()}`;
      await setDoc(doc(db, 'challenges', customId), {
        id: customId,
        title,
        description: desc,
        participantsCount: 1,
        daysRemaining: 14,
        joined: false,
        rewardPoints: reward
      });
      triggerToast('Site quest card deployed successfully on all user panels.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `challenges`);
    }
  };

  const handleClearForum = () => {
    triggerToast('For security discussions, postings are persistent storage datasets.', 'info');
  };

  return (
    <div className="min-h-screen bg-artistic-bg font-sans antialiased text-artistic-text">
      
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 p-4 rounded-2xl bg-white border border-artistic-border shadow-2xl text-artistic-text max-w-sm flex items-start gap-3 transition-all duration-300 transform translate-y-0" id="toast-banner">
          <div className="p-1 px-1.5 bg-artistic-green rounded-lg text-white font-extrabold text-xs">
            {toastType === 'success' ? <Check className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
          </div>
          <div className="space-y-0.5">
            <p className="text-[11px] font-black uppercase text-artistic-green">EcoTrack Notification</p>
            <p className="text-xs text-artistic-muted leading-normal font-semibold">{toastMessage}</p>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-artistic-muted hover:text-artistic-green ml-auto cursor-pointer">
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {/* --- AUTH GATEWAY PANEL --- */}
      {redirectLoading ? (
        <main className="flex min-h-screen flex-col justify-center items-center p-4 bg-artistic-bg" id="redirect-loader">
          <div className="absolute left-1/4 top-1/4 w-72 h-72 bg-artistic-green/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute right-1/4 bottom-1/4 w-96 h-96 bg-artistic-darkgreen/5 rounded-full blur-2xl" />
          <div className="bg-white rounded-[40px] p-8 w-full max-w-md border border-artistic-border shadow-2xl text-center space-y-4 relative z-10 flex flex-col items-center">
            <div className="w-12 h-12 bg-artistic-green rounded-full flex items-center justify-center text-white shadow-md animate-bounce">
              <Leaf className="h-6 w-6" />
            </div>
            <div className="w-10 h-10 border-4 border-artistic-green border-t-transparent animate-spin rounded-full" />
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-artistic-darkgreen tracking-tight font-serif">Signing in with Google</h2>
              <p className="text-xs text-artistic-muted leading-relaxed font-semibold">
                Please wait while we calibrate your secure environmental matrices and establish your EcoTrack profile...
              </p>
            </div>
          </div>
        </main>
      ) : !isAuthenticated ? (
        <main className="flex min-h-screen justify-center items-center p-4 relative overflow-hidden bg-artistic-bg" id="auth-gate">
          <div className="absolute left-1/4 top-1/4 w-72 h-72 bg-artistic-green/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute right-1/4 bottom-1/4 w-96 h-96 bg-artistic-darkgreen/5 rounded-full blur-2xl" />

          <div className="bg-white rounded-[40px] p-8 w-full max-w-md border border-artistic-border shadow-2xl space-y-6 relative z-10">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-artistic-green rounded-full flex items-center justify-center text-white mx-auto shadow-md">
                <Leaf className="h-6 w-6" />
              </div>
              <h1 className="text-4xl font-black text-artistic-darkgreen tracking-tight font-serif mt-2">EcoTrack AI</h1>
              <p className="text-xs text-artistic-muted font-bold uppercase tracking-widest mt-1">Decarbonize your footprint</p>
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl text-xs space-y-2 relative" id="auth-error-banner">
                <div className="font-bold flex items-center gap-1.5 text-red-900">
                  <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  Authentication Notice
                </div>
                <p className="leading-relaxed font-semibold">{authError}</p>
                {(authError.includes('disabled') || authError.includes('Sign-In Providers') || authError.includes('operation-not-allowed')) && (
                  <div className="bg-white border border-red-100 rounded-xl p-3 mt-2 text-red-700 font-semibold space-y-1.5 text-left">
                    <p className="font-bold text-red-800">🛠️ Developer / Project Owner Action Required:</p>
                    <ol className="list-decimal pl-4 space-y-1">
                      <li>Go to the <a href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`} target="_blank" rel="noopener noreferrer" className="underline font-bold text-red-900 hover:text-red-950">Firebase Console (Providers tab)</a></li>
                      <li>Enable <strong>Email/Password</strong> and <strong>Google</strong> as providers</li>
                      <li>In <strong>Authorized Domains</strong> tab, make sure your Cloud Run hostname is added: <code>{typeof window !== 'undefined' ? window.location.hostname : 'Cloud Run Host'}</code></li>
                    </ol>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-artistic-muted" htmlFor="full-name-field">Full Name</label>
                  <input
                    type="text"
                    id="full-name-field"
                    placeholder="Enter your name..."
                    value={authName}
                    onChange={(e) => startTransition(() => setAuthName(e.target.value))}
                    className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-xl text-xs text-artistic-text focus:outline-none transition-all"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-artistic-muted" htmlFor="email-field">Email Address</label>
                <input
                  type="email"
                  id="email-field"
                  required
                  placeholder="name@company.com"
                  value={authEmail}
                  onChange={(e) => startTransition(() => setAuthEmail(e.target.value))}
                  className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-xl text-xs text-artistic-text focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-artistic-muted" htmlFor="password-field">Account Password</label>
                  {authMode === 'login' && (
                    <button type="button" onClick={handleResetPassword} className="text-[10px] text-artistic-green font-bold hover:underline cursor-pointer">
                      Forgot Password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  id="password-field"
                  required
                  placeholder="Minimum 6 characters"
                  value={authPassword}
                  onChange={(e) => startTransition(() => setAuthPassword(e.target.value))}
                  className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-xl text-xs text-artistic-text focus:outline-none transition-all"
                />
              </div>

              {authMode === 'login' && (
                <div className="text-right -mt-2">
                  <button 
                    type="button" 
                    onClick={async () => {
                      if (!auth.currentUser) {
                        triggerToast("Please sign in with your password first, and then click this to re-dispatch a verification email!", "info");
                        return;
                      }
                      await handleSendVerification();
                    }} 
                    className="text-[10px] text-artistic-muted font-bold hover:text-artistic-green transition-colors cursor-pointer"
                  >
                    Resend Email Verification?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-artistic-green hover:bg-artistic-darkgreen text-white rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Processing...' : authMode === 'login' ? 'Access Applet Platform' : 'Generate Profile Ledger'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-artistic-border" />
              <span className="flex-shrink mx-3 text-[10px] text-artistic-muted font-bold uppercase tracking-widest">Single Sign-On</span>
              <div className="flex-grow border-t border-artistic-border" />
            </div>

            {/* Google Authentication Simulation */}
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full py-3 bg-white hover:bg-artistic-cardbg border border-artistic-border rounded-full text-xs font-bold text-artistic-text transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <img src="https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=50" alt="Google logo" className="w-5 h-5 object-cover rounded-full" />
              Continue with Google Account
            </button>

            <div className="text-center">
              {authMode === 'login' ? (
                <p className="text-xs text-artistic-muted">
                  New to EcoTrack ?{' '}
                  <button onClick={() => setAuthMode('signup')} className="text-artistic-green font-extrabold hover:underline cursor-pointer">
                    Create credentials free
                  </button>
                </p>
              ) : (
                <p className="text-xs text-artistic-muted">
                  Already have an account?{' '}
                  <button onClick={() => setAuthMode('login')} className="text-artistic-green font-extrabold hover:underline cursor-pointer">
                    Log In
                  </button>
                </p>
              )}
            </div>

            <p className="text-[10px] text-artistic-muted/70 tracking-normal leading-relaxed text-center">
              Protected secure environment integrated directly on premium Firebase endpoints.
            </p>
          </div>
        </main>
      ) : (
        /* --- HIGH PERFORMANCE MASTER FLOW --- */
        <div className="flex min-h-screen bg-artistic-bg" id="certified-sector">
          {profile && stats && (
            <Sidebar
              profile={profile}
              stats={stats}
              activeTab={activeTab}
              setActiveTab={(tab) => startTransition(() => setActiveTab(tab))}
              onLogout={handleLogout}
              isOpen={sidebarOpen}
              setIsOpen={setSidebarOpen}
            />
          )}

          <div className="flex-1 flex flex-col min-w-0">
            {profile && stats && (
              <Header
                profile={profile}
                stats={stats}
                activeTab={activeTab}
                setActiveTab={(tab) => startTransition(() => setActiveTab(tab))}
                onLogout={handleLogout}
                triggerSidebar={() => setSidebarOpen(true)}
                triggerToast={triggerToast}
              />
            )}

            <div className="flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
              {loading || !profile || !stats || !breakdown || !calculatorInput ? (
                <div className="p-32 text-center text-xs text-gray-450 space-y-2">
                  <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent animate-spin rounded-full mx-auto" />
                  <p className="font-extrabold uppercase tracking-wider text-emerald-800">Calibrating Environmental Matrices...</p>
                </div>
              ) : (
                <div className="transition-all duration-300">
                  {activeTab === 'dashboard' && (
                    <Dashboard
                      profile={profile}
                      stats={stats}
                      breakdown={breakdown}
                      setActiveTab={(tab) => startTransition(() => setActiveTab(tab))}
                      tasks={tasks}
                      activities={activities}
                    />
                  )}
                  
                  {activeTab === 'calculator' && (
                    <Calculator
                      currentInputs={calculatorInput}
                      breakdown={breakdown}
                      onSaveInput={handleSaveInputs}
                      onExportCSV={handleExportCSV}
                      getIdToken={getFirebaseIdToken}
                    />
                  )}

                  {activeTab === 'chatbot' && (
                    <EcoBot
                      profile={profile}
                      getIdToken={getFirebaseIdToken}
                    />
                  )}

                  {(activeTab === 'missions' || activeTab === 'leaderboard') && (
                    <Gamification
                      stats={stats}
                      tasks={tasks}
                      onToggleTask={handleToggleTask}
                      challenges={challenges}
                      onJoinChallenge={handleJoinChallenge}
                      leaderboard={leaderboardData}
                      onRegenerateTasks={handleRegenerateTasks}
                      isRegenerating={isRegenerating}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <Analytics
                      breakdown={breakdown}
                      profile={profile}
                      stats={stats}
                      triggerToast={triggerToast}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <Settings
                      profile={profile}
                      stats={stats}
                      onUpdateProfile={(updatedFields) => setProfile(prev => prev ? { ...prev, ...updatedFields } : null)}
                      triggerToast={triggerToast}
                    />
                  )}

                  {activeTab === 'community' && (
                    <Community
                      posts={posts}
                      onAddPost={handleAddPost}
                      onLikePost={handleLikePost}
                    />
                  )}

                  {activeTab === 'education' && (
                    <LearningHub
                      stats={stats}
                      quizzes={quizzes}
                      onSubmitQuiz={handleSubmitQuiz}
                      articles={articles}
                      profile={profile}
                      getIdToken={getFirebaseIdToken}
                    />
                  )}

                  {activeTab === 'marketplace' && (
                    <Marketplace
                      stats={stats}
                      onBuyProduct={handleBuyProduct}
                      purchases={purchases}
                    />
                  )}

                  {activeTab === 'awareness' && (
                    <RealTimeSection getIdToken={getFirebaseIdToken} />
                  )}

                  {activeTab === 'admin' && (
                    <AdminPanel
                      profile={profile}
                      tasks={tasks}
                      challenges={challenges}
                      onAddChallenge={handleAddChallenge}
                      onClearForum={handleClearForum}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
