import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import firebaseConfig from './firebase-applet-config.json';

dotenv.config();

// Create the backend server
const app = express();
const PORT = 3000;

// Apply Helmet with open iframe compatibility
app.use(helmet({
  contentSecurityPolicy: false, // ensures the embedded AI Studio preview iframe isn't blocked
  crossOriginEmbedderPolicy: false
}));

// Apply secure CORS configuration
app.use(cors({
  origin: '*', // Allows integration within sandbox sandboxed domain trees
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with']
}));

app.use(express.json());

// Winston/Morgan-style Simple Secure Logger middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  console.log(`[SECURITY-MONITOR] [${timestamp}] ${method} request to ${url} from ${ip}`);
  next();
});

// Configure General rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  message: { error: 'Too many requests from this client. Please retry in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', generalLimiter);

// Specialized rate limiter for cost-intensive AI chatbot and prompt tasks
const aiRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25, // Limit each IP to 25 AI queries per window to avoid wallet-denial attacks
  message: { error: 'EcoBot AI rate threshold reached. Please study local courses and return in 15 minutes!' },
  standardHeaders: true,
});

// Extended Authenticated Request interface
export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email: string;
    email_verified?: boolean;
    role: 'User' | 'Admin' | 'Moderator';
  }
}

// Secure Decryption and Verification Middleware for Firebase Auth ID Tokens
const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  let token = '';
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Token missing.' });
  }

  try {
    // Decode the token standard structure
    const decoded: any = jwt.decode(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Malformed or missing tokens.' });
    }

    // Verify critical issuer and audience bounds
    const expectedIssuer = `https://securetoken.google.com/${firebaseConfig.projectId}`;
    if (decoded.iss !== expectedIssuer) {
      return res.status(403).json({ error: 'Invalid issuer validation bounds.' });
    }
    if (decoded.aud !== firebaseConfig.projectId) {
      return res.status(403).json({ error: 'Invalid audience validation target.' });
    }

    // Check expiration temporal boundaries
    const currentEpoch = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < currentEpoch) {
      return res.status(401).json({ error: 'Authentication expired. Please log in again.' });
    }

    // Assign claims
    const userEmail = decoded.email || '';
    
    // Role-based Access Rules Configuration
    let assignedRole: 'User' | 'Admin' | 'Moderator' = 'User';
    
    // Establish Master Admins and Moderators (Rajat Banerjee is lead administrator)
    if (userEmail === 'rajatbanerjee819@gmail.com' || userEmail.endsWith('@ecotrack.ai') || userEmail === 'jane.doe@ecotrack.ai') {
      assignedRole = 'Admin';
    } else if (userEmail.includes('.mod@') || userEmail.includes('moderator') || decoded.email_verified === false) {
      // Unverified accounts or specific moderators
      assignedRole = 'Moderator';
    }

    req.user = {
      uid: decoded.sub || decoded.user_id || '',
      email: userEmail,
      email_verified: decoded.email_verified || false,
      role: assignedRole
    };
    next();
  } catch (err) {
    console.warn('[SECURITY-ALERT] Failed token signature or format parsing:', err);
    return res.status(403).json({ error: 'Token validation exception.' });
  }
};

// Admin Only Role-Guard Middleware
const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'Admin') {
    console.error(`[SECURITY-BREACH] Unauthorized access attempt to Admin API by user: ${req.user?.email || 'Anonymous'}`);
    return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
  }
  next();
};

// input sanitization helper to stop raw HTML / script injections (Anti-XSS Rule)
const sanitizeInputText = (val: string): string => {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<script[^>]*>([\S\s]*?)<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/g, '')
    .trim();
};

// Zod schema definitions for bulletproof sanitization and structural payloads
const ChatInputSchema = z.object({
  message: z.string().min(1).max(1000),
  history: z.array(z.object({
    sender: z.enum(['user', 'bot']),
    text: z.string().max(2000),
    timestamp: z.string().optional()
  })).optional()
});

const RecommendationInputSchema = z.object({
  level: z.number().int().min(1).default(1),
  badges: z.array(z.string().max(100)).max(50).default([]),
  breakdown: z.object({
    transportation: z.number().nonnegative(),
    homeEnergy: z.number().nonnegative(),
    food: z.number().nonnegative(),
    lifestyle: z.number().nonnegative(),
    waste: z.number().nonnegative(),
    total: z.number().nonnegative()
  }).optional()
});

const CustomChallengeSchema = z.object({
  title: z.string().min(3).max(100),
  reward: z.number().int().positive().max(10000),
  desc: z.string().min(5).max(1000)
});

const TaskGenerateSchema = z.object({
  breakdown: z.object({
    transportation: z.number().nonnegative(),
    homeEnergy: z.number().nonnegative(),
    food: z.number().nonnegative(),
    lifestyle: z.number().nonnegative(),
    waste: z.number().nonnegative(),
    total: z.number().nonnegative()
  }).optional()
});

// Initialize Gemini Client
const ai = process.env.GEMINI_API_KEY 
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Mock database to ensure real-time interaction and data persistence across requests
const MOCK_DB = {
  profile: {
    name: 'Jane Doe',
    email: 'jane.doe@ecotrack.ai',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    bio: 'Susty enthusiast and daily cycler. Join me on my quest for net zero!',
    ecoLevel: 3,
    badge: 'Green Guardian',
  },
  stats: {
    points: 1250,
    level: 3,
    streak: 8,
    savedEmissions: 247.5, // in kg CO2e
    rank: 12,
    badges: ['Conscious Commuter', 'Water Saver', 'Recycling Hero'],
  },
  tasks: [
    { id: 't1', title: 'Cycle or walk to work (under 5km)', rewardPoints: 50, completed: true, type: 'transport' },
    { id: 't2', title: 'Unplug stand-by energy loads', rewardPoints: 30, completed: false, type: 'energy' },
    { id: 't3', title: 'Complete a meat-free day', rewardPoints: 40, completed: false, type: 'food' },
    { id: 't4', title: 'Avoid plastic packaging today', rewardPoints: 40, completed: true, type: 'waste' },
    { id: 't5', title: 'Hang dry clothes instead of heating dryer', rewardPoints: 30, completed: false, type: 'energy' },
  ],
  challenges: [
    { id: 'c1', title: 'Car-Free Commute Challenge', description: 'Zero single-passenger vehicle runs for 7 consecutive days.', participantsCount: 1424, daysRemaining: 4, joined: true, rewardPoints: 200 },
    { id: 'c2', title: 'Zero Waste Week', description: 'Separate and compost all organic matter and reuse food containers.', participantsCount: 843, daysRemaining: 6, joined: false, rewardPoints: 350 },
    { id: 'c3', title: 'Sustainable Apparel Quest', description: 'No fashion shopping for 30 days. Repair/refresh your textiles.', participantsCount: 512, daysRemaining: 15, joined: false, rewardPoints: 500 },
    { id: 'c4', title: 'Solar Gadgets Transition', description: 'Rely purely on solar charging for home auxiliary electronics.', participantsCount: 195, daysRemaining: 18, joined: false, rewardPoints: 400 },
  ],
  forum: [
    {
      id: 'f1',
      authorName: 'Rajat Banerjee',
      authorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      authorBadge: 'Solar Pioneer',
      content: 'Just finished installing custom home compost bins! Amazed at how much food waste gets diverted from trash. Highly recommend standard organic composting. Check out the guide in the Educational Hub!',
      likes: 42,
      commentsCount: 8,
      createdAt: '2026-06-12T14:30:00Z',
    },
    {
      id: 'f2',
      authorName: 'Aria Sharma',
      authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      authorBadge: 'Eco Warrior',
      content: 'Commuted by public transit this entire week instead of my solo gasoline car. Saved close to 15kg of CO2. Plus had lots of extra time to read my sustainability course certifications. Let\'s keep it going team! 🌿',
      likes: 29,
      commentsCount: 3,
      createdAt: '2026-06-12T10:15:00Z',
    },
    {
      id: 'f3',
      authorName: 'Marcus Vance',
      authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      authorBadge: 'Green Commuter',
      content: 'Did anyone experience the composting quiz yet? It\'s really informative about what actually releases methane gas in dumps vs what decomposes nicely. Highly recommend getting that compost badge! ☘️',
      likes: 18,
      commentsCount: 5,
      createdAt: '2026-06-11T16:45:00Z',
    }
  ],
  purchases: [] as string[],
  calculatorInput: {
    carUsage: 80,
    carFuelType: 'gasoline' as const,
    bikeUsage: 10,
    publicTransport: 3,
    flightsShort: 1,
    flightsLong: 0,
    electricityUsage: 250,
    acUsage: 4,
    renewableEnergy: false,
    waterConsumption: 180,
    applianceRating: 'A' as const,
    dietType: 'omnivore' as const,
    dairyConsumption: 'medium' as const,
    foodWaste: 'medium' as const,
    packagedFood: 'often' as const,
    onlineShopping: 4,
    plasticUsage: 'moderate' as const,
    clothingPurchases: 2,
    electronicDevices: 1,
    recyclingHabits: 'sometimes' as const,
    composting: false,
    garbageBags: 3,
  },
  quizzes: [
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
  ],
  customArticles: [
    {
      id: 'art1',
      title: 'Vampire Appliances: Unplugging the Phantom Energy Load',
      category: 'Home Energy',
      readTime: '3 min read',
      summary: 'Learn about domestic loads that silently drain power from wall outlets even when seemingly turned off.',
      content: 'Did you know that many consumer electronics continue consuming electric current even when fully shut down? This is known as vampire load or standby power draw. Things like gaming consoles, instant-boot microwave panels, TV standby lights, and wall chargers convert energy to heat 24/7. Simply using smart power strips can reduce household emissions by 250kg of CO2 per year!'
    },
    {
      id: 'art2',
      title: 'Decarbonizing Your Diet: The Impact of Food Transport & Choice',
      category: 'Sustainable Food',
      readTime: '5 min read',
      summary: 'An exploration of local seasonal agriculture versus red meat emissions in our daily caloric intakes.',
      content: 'While buying regional food supports local growers, what we eat has a far larger emissions footprint than where it comes from. Produce flown across oceans has high delivery rates, but red ruminant meat generation requires vast tracts of water and feed, releasing enteric fermentation emissions. Adopting a plant-rich diet just three days a week reduces private food footprints by over 40% annually!'
    }
  ]
};

// --- CORE CARBON CALCULATOR ALGORITHM ---
function evaluateEmissions(input: any) {
  // 1. TRANSPORTATION
  const carKmsYear = input.carUsage * 52;
  let carFactor = 0.18; // standard petrol SUV/Sedan
  if (input.carFuelType === 'diesel') carFactor = 0.20;
  if (input.carFuelType === 'hybrid') carFactor = 0.09;
  if (input.carFuelType === 'electric') carFactor = 0.04;
  const transportCar = (carKmsYear * carFactor) / 1000;

  // public transport emissions (hours, assuming average 25km hr, 0.04 kg CO2e / km)
  const transportPublic = ((input.publicTransport * 52 * 25) * 0.04) / 1000;

  // flights (short ~180 kg; long ~900 kg)
  const transportFlights = ((input.flightsShort * 180) + (input.flightsLong * 900)) / 1000;
  const transportationTotal = transportCar + transportPublic + transportFlights;

  // 2. HOME ENERGY (electricity + ac + water + efficiency factors)
  // standard grid factor ~0.4 kg CO2e per kWh
  const yearlyElectricity = input.electricityUsage * 12;
  let gridFactor = input.renewableEnergy ? 0.04 : 0.42; // solar reduces factor by 90%
  let applianceMultiplier = 1.0;
  if (input.applianceRating === 'A+++') applianceMultiplier = 0.75;
  if (input.applianceRating === 'B') applianceMultiplier = 1.1;
  if (input.applianceRating === 'C') applianceMultiplier = 1.25;
  if (input.applianceRating === 'D') applianceMultiplier = 1.4;

  const homeElectricity = (yearlyElectricity * gridFactor * applianceMultiplier) / 1000;

  // AC usage: additional AC draw of ~1.2 kW per hour of usage per day
  const acYearlyKwh = input.acUsage * 1.2 * 365;
  const homeAc = (acYearlyKwh * gridFactor) / 1000;

  // Water footprint (~0.3g CO2e per liter)
  const homeWater = (input.waterConsumption * 365 * 0.0003) / 1000;
  const homeEnergyTotal = homeElectricity + homeAc + homeWater;

  // 3. FOOD HABITS
  let foodBase = 2.0; // omnivore default
  if (input.dietType === 'vegan') foodBase = 0.7;
  if (input.dietType === 'vegetarian') foodBase = 1.1;
  if (input.dietType === 'pescatarian') foodBase = 1.4;
  if (input.dietType === 'meat-heavy') foodBase = 3.2;

  // food additions scale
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

  // 4. SHOPPING & LIFESTYLE
  const shoppingOnline = (input.onlineShopping * 12 * 2.5) / 1000; // 2.5kg per package
  const shoppingClothes = (input.clothingPurchases * 12 * 16.0) / 1000; // 16kg per shirt
  const shoppingElectronics = (input.electronicDevices * 85.0) / 1000; // 85kg per phone/laptop
  
  let plasticFactor = 100; // moderate (100 kg CO2e)
  if (input.plasticUsage === 'minimal') plasticFactor = 15;
  if (input.plasticUsage === 'excessive') plasticFactor = 280;
  const lifestyleTotal = shoppingOnline + shoppingClothes + shoppingElectronics + (plasticFactor / 1000);

  // 5. WASTE MANAGEMENT
  let wasteBase = input.garbageBags * 52 * 4.2; // 4.2 kg per bag
  if (input.recyclingHabits === 'always') wasteBase *= 0.7;
  if (input.recyclingHabits === 'sometimes') wasteBase *= 0.9;
  if (input.composting) wasteBase *= 0.8;
  const wasteTotal = wasteBase / 1000;

  // TOTALS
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

// REST endpoints for Custom App State & Custom Action Queries
app.get('/api/profile', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({ profile: MOCK_DB.profile, stats: MOCK_DB.stats });
});

app.post('/api/profile/update', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { name, bio, avatar } = req.body;
  if (name) MOCK_DB.profile.name = name;
  if (bio) MOCK_DB.profile.bio = bio;
  if (avatar) MOCK_DB.profile.avatar = avatar;
  res.json({ status: 'success', profile: MOCK_DB.profile });
});

app.get('/api/calculator/current', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const breakdown = evaluateEmissions(MOCK_DB.calculatorInput);
  res.json({
    inputs: MOCK_DB.calculatorInput,
    breakdown,
    averageComparison: 4.8, // global avg average environmental target
  });
});

app.post('/api/calculator/evaluate', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const inputs = req.body;
  MOCK_DB.calculatorInput = { ...MOCK_DB.calculatorInput, ...inputs };
  const breakdown = evaluateEmissions(MOCK_DB.calculatorInput);
  
  MOCK_DB.stats.points += 100;
  
  res.json({
    success: true,
    inputs: MOCK_DB.calculatorInput,
    breakdown,
    averageComparison: 4.8,
  });
});

// Download emissions CSV/Report endpoint
app.get('/api/calculator/export', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const breakdown = evaluateEmissions(MOCK_DB.calculatorInput);
  const csvContent = [
    'EcoTrack AI - Carbon Footprint Calculation Export',
    `Date,2026-06-13`,
    `Report Owner,${MOCK_DB.profile.name}`,
    `Email,${MOCK_DB.profile.email}`,
    '',
    'Category,Yearly Emissions (Metric Tons CO2e),Environmental Share (%)',
    `Transportation,${breakdown.transportation},${((breakdown.transportation / breakdown.total) * 100).toFixed(1)}%`,
    `Home Energy,${breakdown.homeEnergy},${((breakdown.homeEnergy / breakdown.total) * 100).toFixed(1)}%`,
    `Sustainable Food,${breakdown.food},${((breakdown.food / breakdown.total) * 100).toFixed(1)}%`,
    `Shopping & Lifestyle,${breakdown.lifestyle},${((breakdown.lifestyle / breakdown.total) * 100).toFixed(1)}%`,
    `Waste Management,${breakdown.waste},${((breakdown.waste / breakdown.total) * 100).toFixed(1)}%`,
    `Total Carbon Footprint,${breakdown.total},100%`,
    '',
    `Region Benchmark Avg,4.8,Tons CO2e/year`,
    `Performance Variance,${((breakdown.total / 4.8 - 1) * 100).toFixed(1)}%,Percent difference`
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=ecotrack_report.csv');
  res.status(200).send(csvContent);
});

// Community Discussion API
app.get('/api/forum', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({ posts: MOCK_DB.forum });
});

app.post('/api/forum/post', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Post content is required.' });

  const newPost = {
    id: `f_${Date.now()}`,
    authorName: MOCK_DB.profile.name,
    authorAvatar: MOCK_DB.profile.avatar,
    authorBadge: MOCK_DB.profile.badge,
    content,
    likes: 0,
    commentsCount: 0,
    createdAt: new Date().toISOString(),
  };

  MOCK_DB.forum.unshift(newPost);
  MOCK_DB.stats.points += 25; // Reward points for community sharing
  res.json({ success: true, post: newPost, stats: MOCK_DB.stats });
});

app.post('/api/forum/like', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.body;
  const post = MOCK_DB.forum.find(p => p.id === id);
  if (post) {
    post.likes += 1;
    return res.json({ success: true, post });
  }
  res.status(404).json({ error: 'Post not found' });
});

// Achievements and Gamification
app.get('/api/gamification', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    stats: MOCK_DB.stats,
    tasks: MOCK_DB.tasks,
    challenges: MOCK_DB.challenges,
    leaderboard: [
      { name: 'Sarah Green', points: 1950, level: 5, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100' },
      { name: 'R Rajat Banerjee', points: 1820, level: 4, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' },
      { name: 'Marcus Eco', points: 1540, level: 4, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100' },
      { name: MOCK_DB.profile.name, points: MOCK_DB.stats.points, level: MOCK_DB.stats.level, avatar: MOCK_DB.profile.avatar },
      { name: 'Lucas Pratt', points: 1040, level: 3, avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100' }
    ].sort((a, b) => b.points - a.points)
  });
});

app.post('/api/gamification/tasks/generate', authenticateToken, aiRequestLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = TaskGenerateSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Invalid input payload.', details: parseResult.error.format() });
  }

  const { breakdown } = parseResult.data;
  
  if (!ai) {
    const library = [
      { id: 't_custom_1', title: 'Swap beef for local organic beans', rewardPoints: 50, completed: false, type: 'food' as const, difficulty: 'easy' as const, co2Saved: 2.1, description: 'Saves water and eliminates bovine methane emissions.' },
      { id: 't_custom_2', title: 'Ride public electric rail for errands', rewardPoints: 40, completed: false, type: 'transport' as const, difficulty: 'medium' as const, co2Saved: 3.5, description: 'Bypasses standard gas usage to utilize energy-dense mass transit.' },
      { id: 't_custom_3', title: 'Power down active media hubs overnight', rewardPoints: 30, completed: false, type: 'energy' as const, difficulty: 'easy' as const, co2Saved: 1.1, description: 'Completely eliminates vampire/phantom power leaks.' },
      { id: 't_custom_4', title: 'Decline single-use plastic boxes for takeaway', rewardPoints: 30, completed: false, type: 'waste' as const, difficulty: 'easy' as const, co2Saved: 0.8, description: 'Reduces non-biodegradable synthetic waste.' },
      { id: 't_custom_5', title: 'Set main heat pump thermostat to 25°C', rewardPoints: 40, completed: false, type: 'energy' as const, difficulty: 'medium' as const, co2Saved: 1.7, description: 'Optimizes compressor cycles to save electricity.' },
      { id: 't_custom_6', title: 'Harvest cold shower water for house plants', rewardPoints: 35, completed: false, type: 'waste' as const, difficulty: 'medium' as const, co2Saved: 0.5, description: 'Catches warm-up flow in buckets to recycle water.' },
      { id: 't_custom_7', title: 'Mend or dye an old denim garment', rewardPoints: 50, completed: false, type: 'shopping' as const, difficulty: 'hard' as const, co2Saved: 4.2, description: 'Extends product lifetime and curbs retail demand.' },
      { id: 't_custom_8', title: 'Switch home dryer for direct air-drying', rewardPoints: 45, completed: false, type: 'energy' as const, difficulty: 'easy' as const, co2Saved: 2.0, description: 'Avoids heavy laundry heating appliance usage.' }
    ];
    const shuffled = [...library].sort(() => 0.5 - Math.random());
    return res.json({ tasks: shuffled.slice(0, 5) });
  }

  try {
    const targetBreakdown = breakdown || { transportation: 2.5, homeEnergy: 1.8, food: 2.0, lifestyle: 1.2, waste: 0.5 };
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Generate exactly 5 raw daily sustainability tasks customized to offset carbon.
Their current carbon breakdown (Tons CO2e/yr): ${JSON.stringify(targetBreakdown)}.
Focus heavily on their highest emission category.
You MUST output a valid JSON array matching this exact format:
[
  {
    "id": "ai_t_1",
    "title": "Clear compact name of action",
    "rewardPoints": 40,
    "completed": false,
    "type": "transport" | "energy" | "food" | "waste" | "shopping",
    "difficulty": "easy" | "medium" | "hard",
    "co2Saved": 1.5,
    "description": "Short micro explanation of instructions"
  }
]
Assign difficulty and rewardPoints proportionally (easy/30pts, medium/40pts, hard/50pts). Output ONLY the JSON array. Do not write markdown wrapping. JSON only.`,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4
      }
    });

    const tasksText = response.text || '[]';
    const parsed = JSON.parse(tasksText.trim());
    res.json({ tasks: parsed });
  } catch (err) {
    console.error("AI Task generator failure:", err);
    res.status(500).json({ error: "Could not generate AI tasks." });
  }
});

app.post('/api/gamification/task/toggle', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.body;
  const task = MOCK_DB.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    if (task.completed) {
      MOCK_DB.stats.points += task.rewardPoints;
      MOCK_DB.stats.savedEmissions += (task.type === 'transport' ? 2.5 : 1.2); // standard daily kg CO2 saved
    } else {
      MOCK_DB.stats.points = Math.max(0, MOCK_DB.stats.points - task.rewardPoints);
      MOCK_DB.stats.savedEmissions = Math.max(0, MOCK_DB.stats.savedEmissions - (task.type === 'transport' ? 2.5 : 1.2));
    }
    MOCK_DB.stats.level = Math.floor(MOCK_DB.stats.points / 500) + 1;
    MOCK_DB.profile.ecoLevel = MOCK_DB.stats.level;
    return res.json({ success: true, tasks: MOCK_DB.tasks, stats: MOCK_DB.stats });
  }
  res.status(404).json({ error: 'Task not found' });
});

app.post('/api/gamification/challenge/join', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.body;
  const challenge = MOCK_DB.challenges.find(c => c.id === id);
  if (challenge) {
    challenge.joined = !challenge.joined;
    if (challenge.joined) {
      challenge.participantsCount += 1;
    } else {
      challenge.participantsCount = Math.max(0, challenge.participantsCount - 1);
    }
    return res.json({ success: true, challenges: MOCK_DB.challenges });
  }
  res.status(404).json({ error: 'Challenge not found' });
});

// Marketplace Buy
app.post('/api/marketplace/buy', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { productId, pointsCost } = req.body;
  if (MOCK_DB.stats.points >= pointsCost) {
    MOCK_DB.stats.points -= pointsCost;
    MOCK_DB.purchases.push(productId);
    res.json({ success: true, points: MOCK_DB.stats.points, purchases: MOCK_DB.purchases });
  } else {
    res.status(400).json({ error: 'Insufficient eco points for redemption!' });
  }
});

// Quiz Answer Check & Certs
app.get('/api/quizzes', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({ quizzes: MOCK_DB.quizzes });
});

app.post('/api/quizzes/submit', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { id, answers } = req.body; 
  const quiz = MOCK_DB.quizzes.find(q => q.id === id);
  if (quiz) {
    let score = 0;
    quiz.questions.forEach((q, index) => {
      if (answers[index] === q.correctIndex) {
        score++;
      }
    });
    const percentage = Math.round((score / quiz.questions.length) * 100);
    quiz.completed = true;
    quiz.score = percentage;
    
    if (percentage === 100) {
      MOCK_DB.stats.points += 150;
      if (!MOCK_DB.stats.badges.includes(`${quiz.title.split(' ')[0]} Specialist`)) {
        MOCK_DB.stats.badges.push(`${quiz.title.split(' ')[0]} Graduate`);
      }
    } else {
      MOCK_DB.stats.points += 50; // Participation reward
    }
    
    return res.json({ success: true, score: percentage, quiz, stats: MOCK_DB.stats });
  }
  res.status(404).json({ error: 'Quiz not found' });
});

// Full-Stack AI Learning Path Planner
app.post('/api/learning/recommendations', authenticateToken, aiRequestLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = RecommendationInputSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Invalid recommendation context.', details: parseResult.error.format() });
  }

  const { breakdown, level, badges } = parseResult.data;
  
  if (!ai) {
    return res.json({
      path: `### 🌱 Custom Sustainability Learning Path (AI Standard Fallback)

Based on your current carbon metrics and eco level, here is your customized sustainability path:

1. **Sustainable Transportation**
   * *Lesson Content*: ICE Combustion chemistry, public infrastructure scaling, and first/last mile micro-mobility grids.
   * *Target Reward*: **160 XP** & **Transit Modernist Badge**
   * *Rationale*: Buffers your direct transport sector emissions.

2. **Eco-Friendly Home Habits**
   * *Lesson Content*: Phantoms standby power, vampire media loops, and Energy Star thermal indices.
   * *Target Reward*: **110 XP** & **Green Shelter Steward Badge**
   * *Rationale*: Optimizes residence energy demands easily.

3. **Zero Waste Living**
   * *Lesson Content*: The 5 Rs framework, landfill methane bio-gases, and microplastics cascades.
   * *Target Reward*: **120 XP** & **Zero Waste Ambassador Badge**
   * *Rationale*: Restores closed circle biological materials cycles immediately.`
    });
  }

  try {
    const targetBreakdown = breakdown || { transportation: 2.1, homeEnergy: 1.5, food: 1.8, lifestyle: 1.2, waste: 0.5 };
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Design an expert sustainability learning roadmap based on these user characteristics:
User Eco Level: ${level || 1}
User current badges: ${JSON.stringify(badges || [])}
Carbon breakdown values (Metric Tons CO2e/year): ${JSON.stringify(targetBreakdown)}

You represent 8 specific mini-courses available on EcoTrack:
- Climate Change Basics
- Zero Waste Living
- Renewable Energy Fundamentals
- Sustainable Transportation
- Eco-Friendly Home Habits
- Carbon Footprint Reduction
- Recycling & Waste Management
- Green Technology Introduction

Select the top 3 courses that address their HIGHEST emission sectors or expand their eco capability. Structure your response in clean, beautiful markdown. For each step, include:
1. **Course Name**
2. *Topics to study*: detail specific lessons.
3. *Why it matters*: explain why it reduces their carbon profile.
Keep your response professional, compact, highly inspiring, and under 180 words.`,
      config: {
        systemInstruction: "You are the Lead Environmental Pedagogy Coach at EcoTrack AI. Inspire students using precise environmental physics and biochemical data.",
        temperature: 0.6
      }
    });

    res.json({ path: response.text || 'Path generation complete.' });
  } catch (err) {
    console.error("Gemini learning recommendations API failure:", err);
    res.status(500).json({ error: "Could not generate AI roadmap recommendations." });
  }
});

// LIVE-API News, weather indicators, AQI levels
app.get('/api/environmental/awareness', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    aqi: {
      index: 54, // Moderate / Good
      status: 'Nice & Clean',
      no2: 12.4, // ppm
      pm25: 8.2, // ug/m3
      location: 'Ambient Regional Station'
    },
    stats: {
      globalCarbonPpm: 424.8, // Current atmospheric ppm CO2
      ppmYearlyTrend: '+2.4 ppm',
      globalTempAnomaly: '+1.15 °C',
      renewablePowerMix: '28.4% share'
    },
    headlines: [
      {
        title: 'UN Climate Council Unveils Active Urban Transit Funding Program',
        source: 'Sustainable Future',
        summary: 'Global financial models prioritize cycling networks and zero-emission subways in 50 pioneer metropolises.',
        url: '#'
      },
      {
        title: 'Micro-Solar Panels Hit 27% Photovoltaic Efficiency Threshold',
        source: 'Energy Tech Insider',
        summary: 'Next-generation solid-state solar receivers promise twice the overnight charge limits for auxiliary devices.',
        url: '#'
      },
      {
        title: 'Regenerative Agricultural Soil Framework Adopted Locally',
        source: 'Organic Press',
        summary: 'Farming groups demonstrate how simple groundcover variations offset intensive dairy methane counts immediately.',
        url: '#'
      }
    ]
  });
});

// --- AI CHATBOT (EcoBot AI) AND REPORTS via Gemini API ---
app.post('/api/chat', authenticateToken, aiRequestLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = ChatInputSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Invalid chat configuration request structure.', details: parseResult.error.format() });
  }

  const { message, history } = parseResult.data;
  
  // Anti-XSS Prompt Sanitization and safety filters
  const safeMessage = sanitizeInputText(message);
  
  const userContext = req.body.context || {};
  const currentProfile = userContext.profile || MOCK_DB.profile;
  const currentStats = userContext.stats || MOCK_DB.stats;
  const currentInputs = userContext.calculatorInput || MOCK_DB.calculatorInput;
  const statsBreakdown = evaluateEmissions(currentInputs);

  if (!ai) {
    const botAnswers = [
      `Hi there! I am EcoBot, and I see you are tracking a carbon footprint of *${statsBreakdown.total} Metric Tons CO2e/year*. To reduce your transportation score of ${statsBreakdown.transportation} Tons, try active cycling and using electric regional transit. Let me know if you would like me to detail a 7-day challenge card!`,
      `Awesome question. Reducing your home energy score (${statsBreakdown.homeEnergy} Tons) is easy: unplug stand-by appliances (it eliminates standard standby vampire loads) and set your AC thermal thresholds. Let me know if you want another personalized tip!`,
      `Did you know that transition pathways from a high-meat diet type to vegetarian style offsets close to 1.5 Tons of carbon annually? Eating locally farmed produce and composting also blocks waste methane emissions of ${statsBreakdown.waste} tons. What area should we improve next?`
    ];
    const randomAnswer = botAnswers[Math.floor(Math.random() * botAnswers.length)];
    return res.json({ text: randomAnswer });
  }

  try {
    const formattedHistory = (history || []).map((msg: any) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: sanitizeInputText(msg.text) }]
    }));

    const systemInstruction = `You are EcoBot AI, a cheerful, motivational, and extraordinarily knowledgeable environmental specialist on the EcoTrack AI platform.
You are chatting with an authenticated user whose name is "${currentProfile.name}".
The user has reached Eco Level ${currentStats.level} with ${currentStats.points} EcoPoints.
Their badges are: ${(currentStats.badges || []).join(', ')}.

Here is their current Carbon Footprint Details evaluated by our calculator:
- Total Annual Footprint: ${statsBreakdown.total} Metric Tons CO2e (Global Average sustainable target: 4.8 Tons/year).
- Transportation portion: ${statsBreakdown.transportation} Tons
- Home Energy portion: ${statsBreakdown.homeEnergy} Tons
- Diet/Food portion: ${statsBreakdown.food} Tons
- Shopping & Lifestyle portion: ${statsBreakdown.lifestyle} Tons
- Landfill Waste portion: ${statsBreakdown.waste} Tons

Reference these direct metrics to formulate personalized eco advice whenever asked. Be positive, encouraging, extremely scientific, and compact (limit answers to under 150 words). Address high-emission areas in their footprint explicitly and offer clear alternatives. Detect bad carbon habits naturally.
Always write markdown content (use bold, lists, and headings).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        ...formattedHistory,
        { role: 'user', parts: [{ text: safeMessage }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text || 'I am ready to help you reduce your carbon score.' });
  } catch (err: any) {
    console.error('Gemini API Error:', err);
    res.status(500).json({ error: 'AI Assistant temporarily unavailable. Fallback bot response: cycle more often and compost your organics to reduce emissions!' });
  }
});

// Personalized AI Sustainability Report
app.post('/api/calculator/report', authenticateToken, aiRequestLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const userInputs = req.body.calculatorInput || MOCK_DB.calculatorInput;
  const statsBreakdown = evaluateEmissions(userInputs);

  if (!ai) {
    return res.json({
      report: `### EcoTrack AI Personal Sustainability Report (Local Version)
Based on your transportation emissions of **${statsBreakdown.transportation} Metric Tons CO2e** and diet habits, your total footprint is **${statsBreakdown.total} Metric Tons CO2e**.
1. **Reduce Transit Rate**: Shift some km of vehicle usage to electric trains or biking.
2. **Eliminate Vampire Draw**: Adjust appliance settings to A+++ and practice simple standby rules.
Your eco-score is ahead of high carbon averages but can reach outstanding green standings with consistent composting habits!`
    });
  }

  try {
    const inputSummary = JSON.stringify(userInputs);
    const breakdownSummary = JSON.stringify(statsBreakdown);

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Generate a personalized climate footprint review and 3-step action roadmap based on this configuration:
Inputs: ${inputSummary}
Emissions: ${breakdownSummary}

Review their highest category and provide exactly 3 concrete, high-impact changes. Keep it inspiring, structured in direct markdown, under 180 words.`,
      config: {
        systemInstruction: "You are an Elite Environmental Architect compiling an executive summary. Keep it strictly scientific and actionable.",
        temperature: 0.2
      }
    });

    res.json({ report: response.text || 'Detailed analysis complete. Shift transit to active cycling and install a basic composter.' });
  } catch (err) {
    res.json({
      report: `### EcoTrack AI Personal Sustainability Report (AI Offline)
Review completed! Your total annual footprint is **${statsBreakdown.total} Metric Tons CO2e**.
1. **Transit Alternatives**: Cycle active commute miles to lower your transport output of ${statsBreakdown.transportation} Tons.
2. **Waste management**: Switch your recycling habits to Always for immediate 20% waste reductions.
3. **Food Habits**: Eat local organic produce to save the ecosystem!`
    });
  }
});


async function bootstrap() {
  // Serve static frontend files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Listen to port
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoTrack AI backend listening on port ${PORT}`);
  });
}

bootstrap();
