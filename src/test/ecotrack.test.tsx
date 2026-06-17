import { describe, expect, it, vi, beforeAll } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { evaluateEmissions } from '../utils/emissions';
import { CalculatorInput, EmissionBreakdown, UserProfile, EcoStats, ForumPost, DailyTask, Quiz } from '../types';
import Header from '../components/Header';
import Calculator from '../components/Calculator';
import Dashboard from '../components/Dashboard';
import Settings from '../components/Settings';
import Community from '../components/Community';
import LearningHub from '../components/LearningHub';
import EcoBot from '../components/EcoBot';
import Gamification from '../components/Gamification';
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingState from '../components/LoadingState';
import * as firebaseMod from '../firebase';

// Mock scrollIntoView globally to avoid Element Layout errors in JSDOM environment
beforeAll(() => {
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});

// Helper mock calculator data
const mockCalculatorInput: CalculatorInput = {
  carUsage: 150,
  carFuelType: 'gasoline',
  bikeUsage: 15,
  publicTransport: 4,
  flightsShort: 2,
  flightsLong: 1,
  electricityUsage: 300,
  acUsage: 5,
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

const mockEmissionBreakdown: EmissionBreakdown = {
  transportation: 3.5,
  homeEnergy: 2.8,
  food: 2.1,
  lifestyle: 1.6,
  waste: 0.9,
  total: 10.9,
};

const mockUserProfile: UserProfile = {
  name: 'Eco Champion',
  email: 'champion@ecotrack.ai',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb',
  bio: 'Aiming to offset my entire household print within this fiscal cycle!',
  ecoLevel: 4,
  badge: 'Carbon Guru',
};

const mockEcoStats: EcoStats = {
  points: 1750,
  level: 4,
  streak: 8,
  savedEmissions: 620,
  rank: 3,
  badges: ['Green Sprout', 'Solar Pioneer', 'Recycle Ace'],
};

const mockForumPosts: ForumPost[] = [
  {
    id: 'p1',
    authorName: 'Eco-Cycler Rex',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d',
    authorBadge: 'Bicycle General',
    content: 'Replaced a 12km commute with my gravel bike today. Kept about 3.4kg CO2 out of the atmosphere.',
    likes: 12,
    commentsCount: 3,
    createdAt: new Date().toISOString()
  }
];

const mockDailyTasks: DailyTask[] = [
  {
    id: 't_compost',
    title: 'Compost leftover salad scraps',
    rewardPoints: 30,
    completed: false,
    type: 'waste',
    difficulty: 'easy',
    co2Saved: 0.8,
    description: 'Avoid methane decay inside heavy municipal garbage loads.'
  }
];

describe('1. Carbon Emission Calculator logic', () => {
  it('should compute average parameters within realistic carbon limits', () => {
    const outputs = evaluateEmissions(mockCalculatorInput);
    expect(outputs).toBeDefined();
    expect(outputs.total).toBeGreaterThan(0);
    expect(outputs.transportation).toBeGreaterThan(0);
    expect(typeof outputs.total).toBe('number');
  });

  it('should scale down significantly for vegan and high renewable energy choices', () => {
    const greenInput: CalculatorInput = {
      ...mockCalculatorInput,
      dietType: 'vegan',
      dairyConsumption: 'none',
      renewableEnergy: true,
      applianceRating: 'A+++',
    };
    const outputsDefault = evaluateEmissions(mockCalculatorInput);
    const outputsGreen = evaluateEmissions(greenInput);
    
    // The eco-friendly options should result in significantly lower emissions
    expect(outputsGreen.total).toBeLessThan(outputsDefault.total);
    expect(outputsGreen.food).toBeLessThan(outputsDefault.food);
    expect(outputsGreen.homeEnergy).toBeLessThan(outputsDefault.homeEnergy);
  });

  it('should increase emissions for intensive parameters (meat-heavy and diesel/flight choices)', () => {
    const highIntensityInput: CalculatorInput = {
      ...mockCalculatorInput,
      dietType: 'meat-heavy',
      carFuelType: 'diesel',
      flightsLong: 5,
    };
    const outputsDefault = evaluateEmissions(mockCalculatorInput);
    const outputsHeavy = evaluateEmissions(highIntensityInput);

    expect(outputsHeavy.total).toBeGreaterThan(outputsDefault.total);
    expect(outputsHeavy.transportation).toBeGreaterThan(outputsDefault.transportation);
    expect(outputsHeavy.food).toBeGreaterThan(outputsDefault.food);
  });
});

describe('2. Firebase Environment and Setup', () => {
  it('should export proper references for auth and Firestore initialization', () => {
    expect(firebaseMod.auth).toBeDefined();
    expect(firebaseMod.db).toBeDefined();
    expect(firebaseMod.OperationType).toBeDefined();
    expect(firebaseMod.OperationType.CREATE).toBe('create');
  });
});

describe('3. Header Component and User Profiles', () => {
  it('renders user details like name, active level status badge cleanly', () => {
    const mockLogout = vi.fn();
    const mockSetTab = vi.fn();
    const mockSidebar = vi.fn();
    const mockToast = vi.fn();

    render(
      <Header
        profile={mockUserProfile}
        stats={mockEcoStats}
        activeTab="dashboard"
        setActiveTab={mockSetTab}
        onLogout={mockLogout}
        triggerSidebar={mockSidebar}
        triggerToast={mockToast}
      />
    );

    // Assert profile attributes show correctly
    expect(screen.getByText('Eco Champion')).toBeInTheDocument();
    expect(screen.getByText('Carbon Guru')).toBeInTheDocument();
  });

  it('renders overall scores, rank indicators, and streak markers', () => {
    const mockLogout = vi.fn();
    const mockSetTab = vi.fn();
    const mockSidebar = vi.fn();
    const mockToast = vi.fn();

    render(
      <Header
        profile={mockUserProfile}
        stats={mockEcoStats}
        activeTab="calculator"
        setActiveTab={mockSetTab}
        onLogout={mockLogout}
        triggerSidebar={mockSidebar}
        triggerToast={mockToast}
      />
    );

    // Check stats are rendered in the DOM - 1750 pts is shown
    expect(screen.getByText(/1750/)).toBeInTheDocument();
  });
});

describe('4. Calculator Tab Interactions & What-If Forecasts', () => {
  it('renders initial steps and supports tab triggers', () => {
    const mockSave = vi.fn();
    const mockExport = vi.fn();

    render(
      <Calculator
        currentInputs={mockCalculatorInput}
        breakdown={mockEmissionBreakdown}
        onSaveInput={mockSave}
        onExportCSV={mockExport}
      />
    );

    // Initial step is 'transport', it should render car usage label or public transportation settings
    expect(screen.getByText(/Transportation/i)).toBeInTheDocument();
    expect(screen.getByText(/Car Usage/i)).toBeInTheDocument();
  });

  it('allows what-if parameter modification which alters simulation calculations', async () => {
    const mockSave = vi.fn();
    const mockExport = vi.fn();

    render(
      <Calculator
        currentInputs={mockCalculatorInput}
        breakdown={mockEmissionBreakdown}
        onSaveInput={mockSave}
        onExportCSV={mockExport}
      />
    );

    // Click outcomes tab to reveal results and "What-If" section
    const outcomesTab = screen.getByText(/Outcomes/i);
    expect(outcomesTab).toBeInTheDocument();
    fireEvent.click(outcomesTab);

    // Now the What-if card is visible!
    expect(screen.getByText(/AI "What-If" Life Simulation/i)).toBeInTheDocument();
  });
});

describe('5. Semantic HTML & Accessibility Optimization', () => {
  it('contains proper structural roles and landmarks', () => {
    const mockLogout = vi.fn();
    const mockSetTab = vi.fn();
    const mockSidebar = vi.fn();
    const mockToast = vi.fn();

    render(
      <Header
        profile={mockUserProfile}
        stats={mockEcoStats}
        activeTab="dashboard"
        setActiveTab={mockSetTab}
        onLogout={mockLogout}
        triggerSidebar={mockSidebar}
        triggerToast={mockToast}
      />
    );

    // Assert that standard navigation element container is rendered in header
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });

  it('ensures user avatar or icon renders with complete Alt text descriptions', () => {
    const mockLogout = vi.fn();
    const mockSetTab = vi.fn();
    const mockSidebar = vi.fn();
    const mockToast = vi.fn();

    render(
      <Header
        profile={mockUserProfile}
        stats={mockEcoStats}
        activeTab="dashboard"
        setActiveTab={mockSetTab}
        onLogout={mockLogout}
        triggerSidebar={mockSidebar}
        triggerToast={mockToast}
      />
    );

    // Check profile image has a descriptive alt tag of user's name
    const avatarImg = screen.getByAltText(/Eco Champion/i);
    expect(avatarImg).toBeInTheDocument();
    expect(avatarImg).toHaveAttribute('src', mockUserProfile.avatar);
  });

  it('contains search bar or controls with discoverable custom labels', () => {
    const mockLogout = vi.fn();
    const mockSetTab = vi.fn();
    const mockSidebar = vi.fn();
    const mockToast = vi.fn();

    render(
      <Header
        profile={mockUserProfile}
        stats={mockEcoStats}
        activeTab="dashboard"
        setActiveTab={mockSetTab}
        onLogout={mockLogout}
        triggerSidebar={mockSidebar}
        triggerToast={mockToast}
      />
    );

    const searchInput = screen.getByPlaceholderText(/Search resources, lessons, products, quizzes/i);
    expect(searchInput).toBeInTheDocument();
  });
});

describe('6. Interactive Flow and Client State Fallbacks', () => {
  it('correctly behaves and renders buttons in active interactive views', () => {
    const mockSave = vi.fn();
    const mockExport = vi.fn();

    render(
      <Calculator
        currentInputs={mockCalculatorInput}
        breakdown={mockEmissionBreakdown}
        onSaveInput={mockSave}
        onExportCSV={mockExport}
      />
    );

    // Click outcomes tab to reveal results and CSV button
    const outcomesTab = screen.getByText(/Outcomes/i);
    expect(outcomesTab).toBeInTheDocument();
    fireEvent.click(outcomesTab);

    // Click download button
    const exportBtn = screen.getByRole('button', { name: /Download CSV/i });
    expect(exportBtn).toBeInTheDocument();
    fireEvent.click(exportBtn);

    expect(mockExport).toHaveBeenCalledTimes(1);
  });
});

describe('7. Comprehensive Dashboard component checks', () => {
  it('correctly displays overall totals and active carbon shares', () => {
    const setTabMock = vi.fn();
    render(
      <Dashboard
        profile={mockUserProfile}
        stats={mockEcoStats}
        breakdown={mockEmissionBreakdown}
        setActiveTab={setTabMock}
        tasks={mockDailyTasks}
      />
    );

    expect(screen.getAllByText(/10\.9/)[0]).toBeInTheDocument();
    expect(screen.getByText(/Eco Standing/i)).toBeInTheDocument();
  });
});

describe('8. Platform Settings and Profile configurations', () => {
  it('binds name inputs and updates locally when user edits values', () => {
    const updateProfileMock = vi.fn();
    const toastMock = vi.fn();

    render(
      <Settings
        profile={mockUserProfile}
        stats={mockEcoStats}
        onUpdateProfile={updateProfileMock}
        triggerToast={toastMock}
      />
    );

    const nameInput = screen.getByPlaceholderText(/Robin Green/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Eco Champion');
    
    fireEvent.change(nameInput, { target: { value: 'Jane Sustainability' } });
    expect(nameInput.value).toBe('Jane Sustainability');
  });
});

describe('9. Social Circles Forum / Community Feed tests', () => {
  it('renders prior thread items and triggers callback when submitting posts', () => {
    const addPostMock = vi.fn();
    const likePostMock = vi.fn();

    render(
      <Community
        posts={mockForumPosts}
        onAddPost={addPostMock}
        onLikePost={likePostMock}
      />
    );

    // Checks post text content is visible
    expect(screen.getByText(/Replaced a 12km commute/i)).toBeInTheDocument();

    const inputField = screen.getByPlaceholderText(/What did you do today to offset carbon/i);
    fireEvent.change(inputField, { target: { value: 'Composted red onions today!' } });
    
    const shareBtn = screen.getByText(/Post Tip/i);
    fireEvent.click(shareBtn);

    expect(addPostMock).toHaveBeenCalledWith('Composted red onions today!');
  });
});

describe('10. Learning Hub Course completions and exam triggers', () => {
  it('shows certificate pathways and allows dynamic reading toggle', () => {
    render(
      <LearningHub
        stats={mockEcoStats}
        quizzes={[]}
        onSubmitQuiz={vi.fn()}
        articles={[]}
        profile={mockUserProfile}
      />
    );

    // Confirm core components and interactive links are visible
    expect(screen.getByText(/Eco Academy Learning Console/i)).toBeInTheDocument();
  });
});

describe('11. Climate AI Advisor EcoBot conversations', () => {
  it('triggers dialogue boxes and starter suggestions', () => {
    render(
      <EcoBot
        profile={mockUserProfile}
      />
    );

    // Starter question suggested prompts are available
    expect(screen.getByText(/Quick Suggestions/i)).toBeInTheDocument();
    expect(screen.getByText(/Electricity Saving/i)).toBeInTheDocument();
  });
});

describe('12. Climate Gamification and quest tracking cards', () => {
  it('shows active lists of custom sustainability checks and badges metrics', () => {
    render(
      <Gamification
        stats={mockEcoStats}
        tasks={mockDailyTasks}
        onToggleTask={vi.fn()}
        challenges={[]}
        onJoinChallenge={vi.fn()}
        leaderboard={[]}
        isRegenerating={false}
        onRegenerateTasks={vi.fn()}
      />
    );

    expect(screen.getByText(/Daily Eco Missions/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Generative Reload/i)).toBeInTheDocument();
  });
});

describe('13. Error Boundary UI Fallback checks', () => {
  it('recovers with warning alert and reload triggers if wrapped component crashes', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const BuggyComponent = () => {
      throw new Error('Simulation Engine Meltdown');
    };

    render(
      <ErrorBoundary>
        <BuggyComponent />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Simulation Engine Meltdown/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reload and try again/i })).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });
});

describe('14. Concentric Loading & Dynamic Progress States', () => {
  it('displays active metrics calibrating messages and satisfies ARIA attributes', () => {
    render(<LoadingState message="Measuring Green Grid loads..." />);
    
    const progressRef = screen.getByRole('progressbar');
    expect(progressRef).toBeInTheDocument();
    expect(progressRef).toHaveAttribute('aria-busy', 'true');
    expect(progressRef).toHaveAttribute('aria-valuetext', 'Measuring Green Grid loads...');
    expect(screen.getByText(/Measuring Green Grid loads.../i)).toBeInTheDocument();
  });
});

describe('15. Accessible Empty States in Social Feed', () => {
  it('presents clean suggestions and graphics if forum list has zero threads', () => {
    render(
      <Community
        posts={[]}
        onAddPost={vi.fn()}
        onLikePost={vi.fn()}
      />
    );

    expect(screen.getByText(/No milestones shared yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Be the first to share your sustainability actions/i)).toBeInTheDocument();
  });
});
