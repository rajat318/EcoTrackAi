export interface CalculatorInput {
  // Transportation
  carUsage: number; // km per week
  carFuelType: 'gasoline' | 'diesel' | 'electric' | 'hybrid';
  bikeUsage: number; // km per week
  publicTransport: number; // hours per week
  flightsShort: number; // flights per year (<3 hours)
  flightsLong: number; // flights per year (>3 hours)

  // Home Energy
  electricityUsage: number; // kWh per month
  acUsage: number; // hours per day
  renewableEnergy: boolean; // has solar/wind
  waterConsumption: number; // liters per day
  applianceRating: 'A+++' | 'A' | 'B' | 'C' | 'D';

  // Food Habits
  dietType: 'vegan' | 'vegetarian' | 'pescatarian' | 'omnivore' | 'meat-heavy';
  dairyConsumption: 'none' | 'low' | 'medium' | 'high';
  foodWaste: 'none' | 'low' | 'medium' | 'high';
  packagedFood: 'never' | 'rarely' | 'often' | 'always';

  // Shopping & Lifestyle
  onlineShopping: number; // orders per month
  plasticUsage: 'minimal' | 'moderate' | 'excessive';
  clothingPurchases: number; // items per month
  electronicDevices: number; // items per year

  // Waste Management
  recyclingHabits: 'always' | 'sometimes' | 'never';
  composting: boolean;
  garbageBags: number; // bags per week
}

export interface EmissionBreakdown {
  transportation: number; // in tons CO2e/year
  homeEnergy: number; // in tons CO2e/year
  food: number; // in tons CO2e/year
  lifestyle: number; // in tons CO2e/year
  waste: number; // in tons CO2e/year
  total: number; // sum of above
}

export interface EcoStats {
  points: number;
  level: number;
  streak: number;
  savedEmissions: number; // in kg CO2e
  rank: number; // overall rank in the community leaderboard
  badges: string[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
  pointsAwarded: number;
}

export interface DailyTask {
  id: string;
  title: string;
  rewardPoints: number;
  completed: boolean;
  type: 'transport' | 'energy' | 'food' | 'waste' | 'shopping';
  description?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  co2Saved?: number; // in kg CO2
}

export interface EcoChallenge {
  id: string;
  title: string;
  description: string;
  participantsCount: number;
  daysRemaining: number;
  joined: boolean;
  rewardPoints: number;
  progress?: number; // 0 to 100%
  milestones?: string[];
  targetValue?: number; // e.g. 5000 kg total target
  currentValue?: number; // e.g. 3500 kg current progress
}

export interface ActivityLog {
  id: string;
  text: string;
  time?: string;
  co2Saved?: number;
  type: 'success' | 'info' | 'badge' | 'quest';
  createdAt: string;
}

export interface ForumPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorBadge: string;
  content: string;
  likes: number;
  commentsCount: number;
  createdAt: string;
  likedByUser?: boolean;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  rating: number;
  savingInKg: number; // Carbon saved compared to non-eco
  image: string;
  category: 'reusable' | 'solar' | 'fashion' | 'home';
  description: string;
}

export interface EnvironmentalNews {
  title: string;
  source: string;
  summary: string;
  url: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  completed: boolean;
  score?: number;
}

export interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  bio: string;
  ecoLevel: number;
  badge: string;
  role?: 'User' | 'Admin' | 'Moderator';
}
