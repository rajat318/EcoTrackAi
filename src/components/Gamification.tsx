import { useState } from 'react';
import { DailyTask, EcoStats, EcoChallenge } from '../types';
import { 
  Award, 
  CheckCircle, 
  Circle, 
  Flame, 
  Sparkles, 
  Star, 
  Trophy, 
  Zap, 
  Car, 
  ShoppingBag, 
  Utensils, 
  Trash2, 
  Search, 
  Crown, 
  Info, 
  Lock, 
  RefreshCw,
  Share2,
  Calendar,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GamificationProps {
  stats: EcoStats;
  tasks: DailyTask[];
  onToggleTask: (id: string) => void;
  challenges: EcoChallenge[];
  onJoinChallenge: (id: string) => void;
  leaderboard: any[];
  onRegenerateTasks?: () => Promise<void>;
  isRegenerating?: boolean;
}

export default function Gamification({ 
  stats, 
  tasks, 
  onToggleTask, 
  challenges, 
  onJoinChallenge, 
  leaderboard,
  onRegenerateTasks,
  isRegenerating = false
}: GamificationProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLeaderboardTab, setActiveLeaderboardTab] = useState<'all' | 'friends'>('all');
  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  // Hardcode list of achievements which match current user stats
  const achievementsList = [
    { 
      id: 'ach1',
      title: 'Conscious Commuter', 
      description: 'Acquire over 100 total EcoPoints on the leaderboard.', 
      unlocked: stats.points >= 100, 
      points: 50,
      icon: '🚲',
      category: 'transport'
    },
    { 
      id: 'ach2',
      title: 'Carbon Accountant', 
      description: 'Lock in your baseline footprint values.', 
      unlocked: true, 
      points: 100,
      icon: '🧮',
      category: 'energy'
    },
    { 
      id: 'ach3',
      title: 'Active Community Spark', 
      description: 'Achieve Eco Level 2 or higher.', 
      unlocked: stats.level >= 2, 
      points: 75,
      icon: '🌿',
      category: 'social'
    },
    { 
      id: 'ach4',
      title: 'Zero Vampire Specialist', 
      description: 'Keep up a streak of 5 consecutive active log days.', 
      unlocked: stats.streak >= 5, 
      points: 100,
      icon: '🔌',
      category: 'energy'
    },
    { 
      id: 'ach5',
      title: 'Green Legend Ambassador', 
      description: 'Rise to Level 4 or higher from eco offsets.', 
      unlocked: stats.level >= 4, 
      points: 250,
      icon: '🏆',
      category: 'carbon'
    },
  ];

  // Helper function to return visual icons for task categories
  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'transport':
        return <Car className="h-4.5 w-4.5 text-blue-500" />;
      case 'energy':
        return <Zap className="h-4.5 w-4.5 text-amber-500 fill-amber-500/20" />;
      case 'food':
        return <Utensils className="h-4.5 w-4.5 text-emerald-500" />;
      case 'waste':
        return <Trash2 className="h-4.5 w-4.5 text-purple-500" />;
      default:
        return <ShoppingBag className="h-4.5 w-4.5 text-orange-500" />;
    }
  };

  const getDifficultyColor = (diff?: 'easy' | 'medium' | 'hard') => {
    switch (diff) {
      case 'hard':
        return 'bg-rose-50 border-rose-150 text-rose-700';
      case 'medium':
        return 'bg-amber-50 border-amber-150 text-amber-700';
      default:
        return 'bg-emerald-50 border-emerald-150 text-emerald-700';
    }
  };

  // Filter leaderboard
  const filteredLeaderboard = leaderboard.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Dynamic progress bar stats for daily completed missions
  const completedCount = tasks.filter(t => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="gamification-panel">
      
      {/* Column 1 & 2: Tasks, Missions, and Badges */}
      <div className="lg:col-span-2 space-y-8">
        
        {/* Daily Tasks Panel */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-artistic-border">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-artistic-darkgreen tracking-tight font-serif flex items-center gap-2">
                  <CheckCircle className="h-5.5 w-5.5 text-artistic-green" />
                  Daily Eco Missions
                </h2>
                <span className="text-[10px] font-black tracking-widest bg-orange-50 text-orange-600 border border-orange-100 px-2 py-0.5 rounded-full uppercase flex items-center gap-0.5 animate-pulse">
                  <Flame className="h-3 w-3 inline fill-current" />
                  STREAK: {stats.streak} DAYS
                </span>
              </div>
              <p className="text-xs text-artistic-muted mt-1">Unlock immediate XP and carbon offsets by committing to eco-friendly, energy-conscious daily tasks.</p>
            </div>
            
            {onRegenerateTasks && (
              <button
                disabled={isRegenerating}
                onClick={onRegenerateTasks}
                className="px-4 py-2.5 bg-artistic-green hover:bg-artistic-darkgreen disabled:bg-artistic-muted text-white text-[11px] font-extrabold uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-white ${isRegenerating ? 'animate-spin' : ''}`} />
                {isRegenerating ? 'Refueling AI Model...' : 'AI Generative Reload'}
              </button>
            )}
          </div>

          {/* Daily Missions Progress bar */}
          <div className="p-4.5 bg-artistic-cardbg/50 border border-artistic-border rounded-2xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-artistic-darkgreen">Today's Reductions Roadmap</span>
              <span className="font-black text-artistic-green">{completedCount} of {tasks.length} Completed ({progressPercent}%)</span>
            </div>
            <div className="w-full bg-slate-150 h-3 rounded-full overflow-hidden border border-artistic-border/40">
              <motion.div 
                className="h-full bg-gradient-to-r from-artistic-green to-emerald-600 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
            <p className="text-[10px] text-artistic-muted italic leading-normal">
              {progressPercent === 100 
                ? 'Outstanding! You aced all daily carbon offsets today.' 
                : 'Complete all today to keep your daily green streak multiplying.'}
            </p>
          </div>

          {/* Dynamic tasks list with Framer Motion Layout Animations */}
          <div className="space-y-3.5">
            <AnimatePresence mode="popLayout">
              {tasks.map((task) => {
                const isExpanded = expandedTask === task.id;
                return (
                  <motion.div
                    layout
                    key={task.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    className={`rounded-2xl border transition-all ${
                      task.completed
                        ? 'bg-gradient-to-r from-artistic-cardbg/40 to-transparent border-artistic-border text-artistic-green hover:brightness-95'
                        : 'bg-white border-artistic-border hover:bg-artistic-cardbg/20 hover:border-artistic-green/30'
                    }`}
                  >
                    <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTask(task.id);
                          }}
                          className="mt-0.5 text-artistic-green shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-artistic-green/35 rounded-full"
                        >
                          {task.completed ? (
                            <CheckCircle className="h-6 w-6 fill-artistic-green text-white animate-scale-up" />
                          ) : (
                            <Circle className="h-6 w-6 text-artistic-border hover:text-artistic-green transition-transform hover:scale-105" />
                          )}
                        </button>
                        
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="p-1 bg-white rounded-lg border border-artistic-border shrink-0 shadow-sm">
                              {getTaskIcon(task.type)}
                            </span>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border rounded-md ${getDifficultyColor(task.difficulty)}`}>
                              {task.difficulty || 'easy'}
                            </span>
                            {task.co2Saved && (
                              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-105 px-2 py-0.5 rounded-md">
                                {task.co2Saved} kg CO₂ saved
                              </span>
                            )}
                          </div>
                          
                          <p 
                            className={`text-sm font-extrabold leading-snug cursor-pointer hover:text-artistic-green transition-colors mt-1 ${
                              task.completed ? 'line-through text-artistic-muted font-bold' : 'text-artistic-text'
                            }`}
                            onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                          >
                            {task.title}
                          </p>
                          
                          <div className="sm:hidden text-right pt-0.5">
                            <span className="text-xs font-black text-artistic-green">+{task.rewardPoints} Pts</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right shrink-0">
                          <span className="text-sm font-black block text-artistic-green">+{task.rewardPoints} Pts</span>
                        </div>
                        
                        <button 
                          onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                          className="p-1 text-artistic-muted hover:text-artistic-text rounded-lg transition-colors cursor-pointer"
                        >
                          <Info className={`h-4.5 w-4.5 ${isExpanded ? 'text-artistic-green' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Task Instruction Detail Panel */}
                    {isExpanded && (
                      <div className="px-5 pb-5 pt-1.5 border-t border-artistic-border/40 text-xs text-artistic-muted leading-relaxed space-y-2.5 bg-artistic-cardbg/10 rounded-b-2xl">
                        <p className="font-semibold text-artistic-text">
                          {task.description || 'Commit to this simple daily action. Small individual tasks accumulate into high tonnage carbon saves! Check off when done.'}
                        </p>
                        <div className="flex items-center gap-4 text-[10px] font-bold text-artistic-muted">
                          <span className="uppercase">Category: {task.type}</span>
                          <span>•</span>
                          <span>Est. Offset: {(task.co2Saved || 1.5).toFixed(1)} kg Daily CO₂</span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Community Team Challenges / Collaborative Quests */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
          <div>
            <h2 className="text-xl font-bold text-artistic-darkgreen tracking-tight flex items-center gap-2 font-serif">
              <Star className="h-5.5 w-5.5 text-amber-500 fill-amber-500/20" />
              Active Team Quests
            </h2>
            <p className="text-xs text-artistic-muted mt-1">Cooperate with the global EcoTrack network to claim collective goals and massive shared EcoPoint pools!</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {challenges.map((challenge) => {
              // Standard fallback progress values if not specifically set
              const mockProgress = challenge.progress ?? (challenge.id === 'c1' ? 71 : challenge.id === 'c2' ? 44 : 20);
              const targetKg = challenge.targetValue ?? (challenge.id === 'c1' ? 5000 : 10000);
              const currentKg = challenge.currentValue ?? Math.round(targetKg * (mockProgress / 100));
              
              return (
                <div key={challenge.id} className="p-5.5 bg-artistic-cardbg border border-artistic-border rounded-2xl flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] text-artistic-muted font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {challenge.daysRemaining} days left
                      </span>
                      <span className="flex items-center gap-1 text-artistic-green">
                        <Users className="h-3 w-3" />
                        {challenge.participantsCount} active
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-black text-artistic-darkgreen leading-tight">{challenge.title}</h4>
                      <p className="text-[11px] text-artistic-muted leading-relaxed font-semibold">{challenge.description}</p>
                    </div>

                    {/* Progress with labels */}
                    <div className="space-y-2 pt-2">
                      <div className="flex justify-between items-baseline text-[9px] font-extrabold text-artistic-muted uppercase">
                        <span>Total Reductions</span>
                        <span className="text-artistic-green">{currentKg.toLocaleString()} / {targetKg.toLocaleString()} kg CO₂</span>
                      </div>
                      
                      <div className="w-full bg-slate-150 h-2 rounded-full overflow-hidden border border-artistic-border/10">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" 
                          style={{ width: `${mockProgress}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between items-center text-[9px] font-bold text-artistic-muted">
                        <span>{mockProgress}% completed</span>
                        {challenge.joined && (
                          <span className="text-artistic-green">Your Share: 15% contribution</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-artistic-border/40">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase font-black text-artistic-muted block">Rewards</span>
                      <span className="text-xs text-artistic-green font-black">+{challenge.rewardPoints} Pts</span>
                    </div>

                    <button
                      onClick={() => onJoinChallenge(challenge.id)}
                      className={`py-2 px-4 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        challenge.joined
                          ? 'bg-white text-artistic-green border border-artistic-green shadow-sm'
                          : 'bg-artistic-green hover:bg-artistic-darkgreen text-white shadow-md shadow-artistic-green/10'
                      }`}
                    >
                      {challenge.joined ? 'Joined ✓' : 'Join Quest'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Column 3: Leaderboards & Badges Unlocked */}
      <div className="space-y-8">
        
        {/* Leaderboard panel */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-artistic-darkgreen tracking-tight flex items-center gap-1.5 font-serif">
              <Trophy className="h-5 w-5 text-amber-500" />
              Regional Rankings
            </h2>
            <p className="text-xs text-artistic-muted mt-1">Weekly top performing green climate practitioners</p>
          </div>

          {/* Search bar inside leaderboard */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-artistic-muted" />
            <input
              type="text"
              placeholder="Search competitors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-artistic-cardbg border border-artistic-border rounded-xl text-xs font-semibold focus:outline-none focus:border-artistic-green transition-all"
            />
          </div>

          {/* Leaderboard Category Tabs */}
          <div className="grid grid-cols-2 p-1 bg-artistic-cardbg border border-artistic-border rounded-xl text-[10px] font-black uppercase">
            <button
              onClick={() => setActiveLeaderboardTab('all')}
              className={`py-1.5 rounded-lg text-center cursor-pointer ${activeLeaderboardTab === 'all' ? 'bg-white text-artistic-darkgreen shadow-sm' : 'text-artistic-muted hover:text-artistic-text'}`}
            >
              Glo-Local Registry
            </button>
            <button
              onClick={() => setActiveLeaderboardTab('friends')}
              className={`py-1.5 rounded-lg text-center cursor-pointer ${activeLeaderboardTab === 'friends' ? 'bg-white text-artistic-darkgreen shadow-sm' : 'text-artistic-muted hover:text-artistic-text'}`}
            >
              Friends Compare
            </button>
          </div>

          {/* Leaderboard listings */}
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {filteredLeaderboard.length === 0 ? (
              <div className="py-8 text-center text-xs text-artistic-muted italic">
                No zero-waste ambassadors found.
              </div>
            ) : (
              filteredLeaderboard.map((user, idx) => {
                // Determine user ranks and medals
                const isFirst = idx === 0;
                const isSecond = idx === 1;
                const isThird = idx === 2;
                
                // Spot current user
                const isMe = user.isMe || user.id === 'me' || (user.points === stats.points && user.level === stats.level);

                return (
                  <div
                    key={user.id || idx}
                    className={`p-3 rounded-2xl flex items-center justify-between border transition-all ${
                      isMe 
                        ? 'bg-amber-50/50 border-amber-200 shadow-sm ring-2 ring-amber-400/20' 
                        : 'bg-artistic-cardbg border-artistic-border hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank visuals */}
                      <span className="w-5 text-center text-xs shrink-0 font-serif italic">
                        {isFirst ? (
                          <Crown className="h-4 w-4 text-amber-500 inline fill-amber-100" />
                        ) : isSecond ? (
                          <span className="text-gray-400 font-bold">2</span>
                        ) : isThird ? (
                          <span className="text-amber-700 font-bold">3</span>
                        ) : (
                          <span className="text-artistic-muted">{idx + 1}</span>
                        )}
                      </span>

                      <div className="relative">
                        <div className="w-9 h-9 rounded-full border border-artistic-border/60 overflow-hidden shrink-0 shadow-sm">
                          <img 
                            src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
                            alt={user.name} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        {isMe && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-artistic-green rounded-full border border-white" />
                        )}
                      </div>

                      <div>
                        <p className={`text-xs font-extrabold truncate max-w-[125px] ${isMe ? 'text-amber-900 font-black' : 'text-artistic-text'}`}>
                          {user.name} {isMe && <span className="text-[8px] font-black text-amber-600 bg-amber-100/50 px-1.5 py-0.2 rounded uppercase ml-1">You</span>}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[8px] bg-white text-artistic-green border border-artistic-border px-1.5 py-0.2 rounded font-extrabold uppercase">
                            LVL {user.level || 1}
                          </span>
                          {user.streak && (
                            <span className="text-[8px] text-orange-600 font-bold flex items-center gap-0.2">
                              🔥 {user.streak}d
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <span className="text-xs font-black text-artistic-green block">
                        {(user.points || 0).toLocaleString()} <span className="text-[9px] font-normal text-artistic-muted">Pts</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="p-3 bg-artistic-cardbg/50 border border-artistic-border rounded-xl text-center">
            <p className="text-[9px] text-artistic-muted font-bold">REGIONAL STANDING: TOP 4% OF ZERO-WASTE ADVOCATES</p>
          </div>
        </div>

        {/* Badges and unlock achievements system */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-artistic-darkgreen tracking-tight flex items-center gap-1.5 font-serif">
              <Award className="h-5 w-5 text-artistic-green" />
              Badge Achievements
            </h2>
            <p className="text-xs text-artistic-muted mt-1">Unlock durable collectibles representing real, verified environmental offsets!</p>
          </div>

          <div className="space-y-3 pt-2">
            {achievementsList.map((ach) => (
              <div 
                key={ach.id} 
                className={`p-3 rounded-2xl flex items-start gap-4 border transition-all ${
                  ach.unlocked 
                    ? 'bg-gradient-to-r from-amber-500/5 to-transparent border-amber-200/60' 
                    : 'bg-artistic-cardbg/40 border-artistic-border/60 opacity-75'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl shrink-0 border shadow-sm relative ${
                  ach.unlocked 
                    ? 'bg-gradient-to-tr from-amber-100 to-amber-50 border-amber-300 text-amber-600 animate-pulse-slow' 
                    : 'bg-slate-100 border-slate-200 text-slate-400'
                }`}>
                  {ach.icon}
                  {!ach.unlocked && (
                    <div className="absolute -bottom-1 -right-1 p-0.5 bg-slate-200 rounded-full border border-white">
                      <Lock className="h-2.5 w-2.5 text-slate-400" />
                    </div>
                  )}
                </div>

                <div className="space-y-1 w-full">
                  <div className="flex items-center justify-between gap-1.5">
                    <p className={`text-xs font-black leading-tight ${ach.unlocked ? 'text-artistic-text' : 'text-slate-400'}`}>
                      {ach.title}
                    </p>
                    {ach.unlocked ? (
                      <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-amber-100 text-amber-700 text-[8px] font-black uppercase tracking-wider border border-amber-200">
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-slate-100 text-slate-400 text-[8px] font-bold uppercase border border-slate-200">
                        {ach.points} Pts
                      </span>
                    )}
                  </div>
                  
                  <p className={`text-[10px] leading-normal ${ach.unlocked ? 'text-artistic-muted font-medium' : 'text-slate-400'}`}>
                    {ach.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
