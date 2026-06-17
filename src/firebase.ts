import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { UserProfile, EcoStats, CalculatorInput, EmissionBreakdown } from './types';
import { evaluateEmissions } from './utils/emissions';

// Initializing Firebase App and logging connection states
const app = initializeApp(firebaseConfig);
console.log("[FIREBASE] Firebase app initialized");

export const db = firebaseConfig.firestoreDatabaseId ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : getFirestore(app);
console.log("[FIREBASE] Firestore connected");

export const auth = getAuth();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Service to retrieve or initialize a user profile in Firestore.
 * Highly optimized with 1-roundtrip parallel queries for existing accounts,
 * and concurrent/backgrounded writes for new accounts.
 */
export async function initializeUserProfileService(
  uid: string,
  email: string,
  displayName: string | null,
  photoURL: string | null,
  authName: string
): Promise<{
  profile: UserProfile;
  stats: EcoStats;
  calculatorInput: CalculatorInput;
  breakdown: EmissionBreakdown;
}> {
  const cleanEmail = email || 'eco.guardian@ecotrack.ai';
  const cleanName = displayName || authName || cleanEmail.split('@')[0];
  const cleanAvatar = photoURL || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150';

  try {
    console.log(`[AUTH STATE CHANGE] Initializing profiles for user UID: ${uid}`);
    
    const userDocRef = doc(db, 'users', uid);
    const statsDocRef = doc(db, 'users', uid, 'stats', 'current');
    const inputDocRef = doc(db, 'users', uid, 'calculator', 'input');
    const breakdownDocRef = doc(db, 'users', uid, 'calculator', 'breakdown');

    // 1. Fetch all core profile documents concurrently in exactly one single round-trip!
    console.log(`[FIRESTORE READ] Querying profile and core subcollections in parallel for UID: ${uid}`);
    const [userDocSnap, statsSnap, inputSnap, breakdownSnap] = await Promise.all([
      getDoc(userDocRef),
      getDoc(statsDocRef),
      getDoc(inputDocRef),
      getDoc(breakdownDocRef)
    ]);
    console.log(`[FIRESTORE READ] Parallel query completed. Profile Document Exists: ${userDocSnap.exists()}`);

    if (!userDocSnap.exists()) {
      console.log(`[PROFILE CREATION] Generating a fresh profile structure for users/${uid} in Firestore.`);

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

      console.log(`[FIRESTORE WRITE] Setting doc users/${uid} and its core dependent collections in parallel...`);
      
      // Perform all non-blocking write setups in parallel
      await Promise.all([
        setDoc(userDocRef, initialProfile),
        setDoc(statsDocRef, initialStats),
        setDoc(inputDocRef, initialInput),
        setDoc(breakdownDocRef, initialBreakdown)
      ]);
      console.log(`[FIREBASE] Core user document and configurations successfully created for users/${uid}`);

      // Seed standard daily tasks in database in the background (asynchronously to allow instant login return)
      const defaultTasksList = [
        { id: 't1', title: 'Cycle or walk to work (under 5km)', rewardPoints: 50, completed: true, type: 'transport', difficulty: 'easy', co2Saved: 2.5, description: 'Bicycle or run to minimize carbon combustion.' },
        { id: 't2', title: 'Unplug stand-by energy loads', rewardPoints: 30, completed: false, type: 'energy', difficulty: 'easy', co2Saved: 1.2, description: 'Power down vampire appliances directly from powerboards.' },
        { id: 't3', title: 'Complete a meat-free day', rewardPoints: 40, completed: false, type: 'food', difficulty: 'medium', co2Saved: 1.8, description: 'Feast on plant foods instead of carbon-intensive beef or lamb.' },
        { id: 't4', title: 'Avoid plastic packaging today', rewardPoints: 40, completed: true, type: 'waste', difficulty: 'medium', co2Saved: 0.9, description: 'Decline single-use grocery packages and use a burlap bag.' },
        { id: 't5', title: 'Hang dry clothes instead of heating dryer', rewardPoints: 30, completed: false, type: 'energy', difficulty: 'easy', co2Saved: 1.5, description: 'Benefit from solar convection to dry laundry instead of using standard utility dryers.' }
      ];

      const defaultQuizzesList = [
        { id: 'q1', title: 'Compost & Waste Academy', completed: false },
        { id: 'q2', title: 'Active Mobility Transition', completed: true, score: 100 },
        { id: 'q3', title: 'Residential Energy Awareness', completed: false }
      ];

      const taskWrites = defaultTasksList.map(t => setDoc(doc(db, 'users', uid, 'tasks', t.id), t));
      const quizWrites = defaultQuizzesList.map(q => setDoc(doc(db, 'users', uid, 'quizzes', q.id), q));

      // Trigger background writes without impeding UI transitioning
      Promise.all([...taskWrites, ...quizWrites])
        .then(() => {
          console.log(`[FIRESTORE WRITE] Seeded standard tasks and quizzes in background for: users/${uid}`);
        })
        .catch(err => {
          console.warn("[FIRESTORE BACKGROUND WRITE FAILURE] Failed to write background seed collections:", err);
        });

      return {
        profile: initialProfile,
        stats: initialStats,
        calculatorInput: initialInput,
        breakdown: initialBreakdown,
      };
    } else {
      // Document exists - extract states from the concurrent snapshot fetches
      console.log(`[FIREBASE] User document found for users/${uid}`);
      const profile = userDocSnap.data() as UserProfile;

      let stats: EcoStats;
      let calculatorInput: CalculatorInput;
      let breakdown: EmissionBreakdown;

      if (statsSnap.exists()) {
        stats = statsSnap.data() as EcoStats;
      } else {
        console.warn(`[FIRESTORE READ] stats/current not found for users/${uid}. Using baseline defaults.`);
        stats = {
          points: 1250,
          level: 3,
          streak: 8,
          savedEmissions: 247.5,
          rank: 12,
          badges: ['Conscious Commuter'],
        };
      }

      if (inputSnap.exists()) {
        calculatorInput = inputSnap.data() as CalculatorInput;
      } else {
        console.warn(`[FIRESTORE READ] calculator/input not found for users/${uid}. Rebuilding.`);
        calculatorInput = {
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
      }

      if (breakdownSnap.exists()) {
        breakdown = breakdownSnap.data() as EmissionBreakdown;
      } else {
        console.warn(`[FIRESTORE READ] calculator/breakdown not found for users/${uid}. Recomputing.`);
        breakdown = evaluateEmissions(calculatorInput);
      }

      return {
        profile,
        stats,
        calculatorInput,
        breakdown
      };
    }
  } catch (error) {
    console.warn("[FIRESTORE SERVICE ERROR] Failed to query or write to database. Operating in full fallback mode:", error);
    
    const fallbackProfile: UserProfile = {
      name: cleanName,
      email: cleanEmail,
      avatar: cleanAvatar,
      bio: 'Susty enthusiast and daily cycler. Join me on my quest for net zero!',
      ecoLevel: 3,
      badge: 'Green Guardian',
    };

    const fallbackStats: EcoStats = {
      points: 1250,
      level: 3,
      streak: 8,
      savedEmissions: 247.5,
      rank: 12,
      badges: ['Conscious Commuter', 'Water Saver', 'Recycling Hero'],
    };

    const fallbackInput: CalculatorInput = {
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

    const fallbackBreakdown = evaluateEmissions(fallbackInput);

    return {
      profile: fallbackProfile,
      stats: fallbackStats,
      calculatorInput: fallbackInput,
      breakdown: fallbackBreakdown
    };
  }
}
