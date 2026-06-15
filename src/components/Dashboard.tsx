import { Leaf, Award, Flame, TrendingDown, ArrowRight, Shield, Zap, Sparkles } from 'lucide-react';
import { UserProfile, EcoStats, EmissionBreakdown, ActivityLog } from '../types';

interface DashboardProps {
  profile: UserProfile;
  stats: EcoStats;
  breakdown: EmissionBreakdown;
  setActiveTab: (tab: string) => void;
  tasks: any[];
  activities?: ActivityLog[];
}

export default function Dashboard({ profile, stats, breakdown, setActiveTab, tasks, activities = [] }: DashboardProps) {
  // Compute daily score
  const dailyKg = ((breakdown.total * 1000) / 365).toFixed(1);
  const targetDailyMax = 13.1; // 4.8 tons threshold divided by 365
  const isHealthy = Number(dailyKg) <= targetDailyMax;

  // Pie chart calculation
  const totalShare = breakdown.total || 1;
  const shares = [
    { name: 'Transportation', val: breakdown.transportation, color: 'bg-emerald-500', fill: '#10b981' },
    { name: 'Home Energy', val: breakdown.homeEnergy, color: 'bg-violet-500', fill: '#8b5cf6' },
    { name: 'Diet/Food', val: breakdown.food, color: 'bg-amber-500', fill: '#f59e0b' },
    { name: 'Lifestyle & Shop', val: breakdown.lifestyle, color: 'bg-sky-500', fill: '#0ea5e9' },
    { name: 'Waste Mgmt', val: breakdown.waste, color: 'bg-rose-500', fill: '#f43f5e' },
  ];

  // Inline SVG calculations for a beautiful clean donut chart
  let cumulativeAngle = 0;
  const radius = 50;
  const circ = 2 * Math.PI * radius;

  const donutSlices = shares.map((s) => {
    const fraction = s.val / totalShare;
    const strokeDasharray = `${(fraction * circ).toFixed(1)} ${(circ - fraction * circ).toFixed(1)}`;
    const strokeDashoffset = `${(-cumulativeAngle * circ).toFixed(1)}`;
    cumulativeAngle += fraction;
    return {
      ...s,
      strokeDasharray,
      strokeDashoffset,
      percent: (fraction * 100).toFixed(1),
    };
  });

  return (
    <div className="space-y-8" id="dashboard-tab">
      
      {/* Top Beautiful Aesthetic Footprint Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pb-6 border-b border-artistic-border">
        <div className="space-y-1">
          <p className="text-artistic-muted font-serif italic text-xl">Your current annual carbon footprint</p>
          <h1 className="text-7xl sm:text-8xl font-black text-artistic-darkgreen tracking-tighter leading-none font-sans">
            {breakdown.total}
            <span className="text-3xl ml-2 text-artistic-muted font-normal">tCO2e</span>
          </h1>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          <div className="bg-white border border-artistic-border rounded-3xl p-6 flex flex-col items-center justify-center shadow-sm min-w-44 h-32 flex-1 md:flex-none">
            <p className="text-[10px] font-bold text-artistic-green uppercase tracking-widest mb-1">vs. Average</p>
            <p className="text-3xl font-extrabold text-artistic-darkgreen">-{profile.ecoLevel * 6}%</p>
            <p className="text-[10px] text-artistic-muted mt-1">than your region</p>
          </div>
          
          <div className="bg-artistic-cardbg border border-artistic-border rounded-3xl p-6 flex flex-col items-center justify-center shadow-sm min-w-44 h-32 flex-1 md:flex-none">
            <p className="text-[10px] font-bold text-artistic-green uppercase tracking-widest mb-1">Eco Standing</p>
            <p className="text-3xl font-extrabold text-artistic-darkgreen">{stats.level}</p>
            <p className="text-[10px] text-artistic-muted mt-1">{profile.badge}</p>
          </div>
        </div>
      </div>

      {/* Welcome Hero / Weekly Mission style banner */}
      <div className="relative overflow-hidden bg-artistic-darkgreen rounded-[40px] p-8 sm:p-10 text-white shadow-xl">
        <div className="absolute right-0 top-0 -mr-6 -mt-6 w-52 h-52 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute left-1/3 bottom-0 -ml-10 -mb-10 w-44 h-44 bg-artistic-green/10 rounded-full blur-xl" />
        
        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-8 z-10">
          <div className="space-y-4 max-w-xl">
            <div className="bg-artistic-green text-[10px] font-bold inline-block px-3 py-1 rounded-full uppercase tracking-wider">
              Weekly Mission
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif italic text-emerald-55 leading-tight">
              Ready to lower your footprint with digital tips and active carbon offset modules?
            </h2>
            <p className="text-emerald-100/90 text-xs sm:text-sm font-sans leading-relaxed">
              Your active offsets have saved <span className="font-bold text-white">{stats.savedEmissions.toFixed(1)}kg</span> of CO2 emissions. Accept the weekly challenges below to increase your standing!
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
            <button
              onClick={() => setActiveTab('calculator')}
              className="px-8 py-3 bg-white text-artistic-darkgreen rounded-full font-bold text-sm hover:scale-105 transition-transform shadow-lg cursor-pointer"
            >
              Analyze Footprint
            </button>
            <button
              onClick={() => setActiveTab('chatbot')}
              className="px-8 py-3 bg-artistic-green/50 hover:bg-artistic-green border border-emerald-500 text-white rounded-full font-bold text-sm hover:scale-105 transition-transform cursor-pointer"
            >
              Consult EcoBot AI
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Row of dynamic parameters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-artistic-cardbg rounded-3xl border border-artistic-border">
        <div className="text-center sm:text-left pr-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-artistic-muted">Carbon Emissions</span>
          <p className="text-xl sm:text-2xl font-black mt-1 text-artistic-darkgreen">{breakdown.total} <span className="text-xs font-normal">Tons/Yr</span></p>
        </div>
        <div className="text-center sm:text-left border-l border-artistic-border/60 pl-4 pr-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-artistic-muted">Daily average rate</span>
          <p className="text-xl sm:text-2xl font-black mt-1 text-artistic-darkgreen">{dailyKg} <span className="text-xs font-normal">kg/day</span></p>
        </div>
        <div className="text-center sm:text-left border-l border-artistic-border/60 pl-4 pr-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-artistic-muted">Green score</span>
          <p className="text-xl sm:text-2xl font-black mt-1 text-artistic-green">{stats.points} <span className="text-xs font-normal">pts</span></p>
        </div>
        <div className="text-center sm:text-left border-l border-artistic-border/60 pl-4">
          <span className="text-[10px] uppercase font-bold tracking-wider text-artistic-muted">Streak Tracker</span>
          <p className="text-xl sm:text-2xl font-black mt-1 text-orange-600 font-serif italic">{stats.streak} <span className="text-xs font-normal">days</span></p>
        </div>
      </div>

      {/* Live Track Activity Feed */}
      <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
        <div>
          <h3 className="text-xs font-black uppercase text-artistic-darkgreen tracking-widest flex items-center gap-1.5 font-serif">
            <Sparkles className="h-4.5 w-4.5 text-artistic-green animate-pulse" />
            Live Carbon Offsets Activity Feed
          </h3>
          <p className="text-[11px] text-artistic-muted mt-1">Real-time chronicle of your ecological offsets, task completions, and academic milestones</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
          {activities.slice(0, 3).map((act, index) => {
            const isSuccess = act.type === 'success';
            const isQuest = act.type === 'quest';
            const isBadge = act.type === 'badge';

            return (
              <div 
                key={act.id || index} 
                className={`p-4 rounded-2xl border transition-all hover:scale-[1.01] hover:border-artistic-green/20 ${
                  isBadge 
                    ? 'bg-amber-50/50 border-amber-200 shadow-sm' 
                    : isSuccess 
                      ? 'bg-emerald-50/20 border-emerald-100' 
                      : isQuest
                        ? 'bg-blue-50/20 border-blue-100'
                        : 'bg-artistic-cardbg border-artistic-border'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-lg shrink-0 mt-0.5">
                    {isBadge ? '🏆' : isSuccess ? '✅' : isQuest ? '👥' : '🌱'}
                  </span>
                  <div className="space-y-0.5">
                    <p className={`text-xs font-extrabold leading-snug ${isBadge ? 'text-amber-950' : 'text-artistic-text'}`}>
                      {act.text}
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] text-artistic-muted font-bold mt-1">
                      {act.co2Saved && (
                        <span className="text-artistic-green font-black">-{act.co2Saved} kg CO₂</span>
                      )}
                      {act.co2Saved && <span>•</span>}
                      <span>{act.createdAt ? new Date(act.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Today'}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Grid for charts & statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Visual Emissions Donut Breakdown */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-artistic-darkgreen tracking-tight flex items-center gap-1.5 font-serif">
              <Leaf className="h-5 w-5 text-artistic-green" />
              Carbon Shares Analysis
            </h2>
            <p className="text-xs text-artistic-muted mt-1">Full breakdown of computed metric shares (Tons CO2e/year)</p>
          </div>

          <div className="flex flex-col items-center justify-center my-6 relative">
            <svg width="200" height="200" className="transform -rotate-90">
              <circle cx="100" cy="100" r={radius} fill="transparent" stroke="#f3f4f6" strokeWidth="20" />
              {donutSlices.map((slice, i) => (
                <circle
                  key={i}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke={slice.fill}
                  strokeWidth="20"
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  className="transition-all duration-300 hover:stroke-[24]"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col justify-center items-center">
              <span className="text-3xl font-extrabold text-artistic-darkgreen">{breakdown.total}</span>
              <span className="text-[9px] text-artistic-muted font-bold uppercase tracking-widest">Tons CO2e</span>
            </div>
          </div>

          <div className="space-y-2 mt-2">
            {donutSlices.map((slice, i) => (
              <div key={i} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${slice.color}`} />
                  <span className="font-semibold text-artistic-muted">{slice.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-artistic-text">{slice.val} t</span>
                  <span className="text-artistic-muted ml-1.5 font-semibold text-[10px] bg-artistic-cardbg px-1.5 py-0.5 rounded">{slice.percent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Environmental awareness quick glance & recommendations */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-artistic-darkgreen tracking-tight flex items-center gap-1.5 font-serif">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Eco-Action Plan
                </h2>
                <p className="text-xs text-artistic-muted mt-1">AI tips optimized for your highest footprint share</p>
              </div>
              <span className="text-[9px] bg-artistic-cardbg text-artistic-green border border-artistic-border font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                Custom
              </span>
            </div>

            {/* Smart behavioral feedback cards */}
            <div className="space-y-4 mt-6">
              
              {breakdown.transportation > 1.2 && (
                <div className="p-3.5 bg-artistic-cardbg rounded-2xl border border-artistic-border flex gap-3">
                  <span className="text-lg">🚲</span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-artistic-darkgreen">Shift Transportation Portion</p>
                    <p className="text-[11px] text-artistic-muted leading-relaxed">
                      Your transit outputs represent {((breakdown.transportation/breakdown.total)*100).toFixed(0)}% of emissions. Switch to active cycling or urban electric rail.
                    </p>
                  </div>
                </div>
              )}

              {breakdown.homeEnergy > 1.2 && (
                <div className="p-3.5 bg-artistic-cardbg rounded-2xl border border-artistic-border flex gap-3">
                  <span className="text-lg">🔌</span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-artistic-darkgreen">Prevent standby vampire loads</p>
                    <p className="text-[11px] text-artistic-muted leading-relaxed">
                      Use smart schedule powerboards to cut standby utility waste, reducing electric costs up to 10%.
                    </p>
                  </div>
                </div>
              )}

              {breakdown.food > 1.2 && (
                <div className="p-3.5 bg-artistic-cardbg rounded-2xl border border-artistic-border flex gap-3">
                  <span className="text-lg">🥗</span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-artistic-darkgreen">Adopt plant-rich nutrition</p>
                    <p className="text-[11px] text-artistic-muted leading-relaxed">
                      Enjoying local vegetarian menus 3 days a week results in an immediate 400kg drop in carbon loads.
                    </p>
                  </div>
                </div>
              )}

              {breakdown.waste > 0.4 && (
                <div className="p-3.5 bg-artistic-cardbg rounded-2xl border border-artistic-border flex gap-3">
                  <span className="text-lg">♻️</span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-artistic-darkgreen">Maximize composting bounds</p>
                    <p className="text-[11px] text-artistic-muted leading-relaxed">
                      Stop organic rotting in high-pressure landfills by active separation inside simple compost beds.
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>

          <button
            onClick={() => setActiveTab('calculator')}
            className="w-full mt-6 py-2.5 bg-artistic-cardbg text-artistic-muted hover:text-artistic-green hover:bg-white border border-artistic-border rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
          >
            Run Future Scenario Simulation
            <ArrowRight className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Leaderboard and Streak Progress */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-artistic-darkgreen tracking-tight flex items-center gap-1.5 font-serif">
              <Award className="h-5 w-5 text-amber-500" />
              Community Status
            </h2>
            <p className="text-xs text-artistic-muted mt-1">Your green standing versus your local friends</p>
            
            <div className="mt-5 space-y-3">
              <div className="p-3 bg-gradient-to-r from-orange-400/5 to-transparent border-l-4 border-orange-500 rounded-xl flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-600 fill-orange-600 animate-bounce" />
                  <div>
                    <p className="text-xs font-extrabold text-artistic-text">{stats.streak} Day Streak</p>
                    <p className="text-[10px] text-artistic-muted font-semibold">Top 5% Eco Streak this season</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full">ACTIVE</span>
              </div>

              <div className="p-3 bg-gradient-to-r from-artistic-green/5 to-transparent border-l-4 border-artistic-green rounded-xl flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-artistic-green" />
                  <div>
                    <p className="text-xs font-extrabold text-artistic-darkgreen">{profile.badge}</p>
                    <p className="text-[10px] text-artistic-muted font-semibold">Rank #{stats.rank} in the community leaderboard</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-artistic-green bg-artistic-cardbg px-2 py-0.5 rounded-full">LEVEL {stats.level}</span>
              </div>
            </div>

            {/* Quick check on pending tasks */}
            <div className="mt-5 space-y-2">
              <p className="text-[10px] font-bold text-artistic-muted uppercase tracking-wider">Quick Missions</p>
              {tasks.slice(0, 2).map((t) => (
                <div key={t.id} className="flex justify-between items-center text-xs p-2 bg-artistic-cardbg border border-artistic-border rounded-xl">
                  <span className="text-artistic-muted truncate max-w-[170px] font-semibold">{t.title}</span>
                  <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${t.completed ? 'bg-artistic-green text-white' : 'bg-white text-artistic-muted border border-artistic-border'}`}>
                    {t.completed ? '✓ Done' : 'Todo'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setActiveTab('missions')}
            className="w-full mt-6 py-2.5 bg-artistic-green hover:bg-artistic-darkgreen text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
          >
            Open Mission Streak Ledger
            <ArrowRight className="h-4.5 w-4.5" />
          </button>
        </div>

      </div>

      {/* Atmospheric Climate Warning & Static Counters */}
      <div className="p-6 bg-artistic-cardbg border border-artistic-border rounded-[32px] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <span className="text-2xl">🌱</span>
          <div>
            <p className="text-sm font-bold text-artistic-darkgreen font-serif">Active Climate Carbon Budget Policy</p>
            <p className="text-xs text-artistic-muted leading-relaxed mt-1">
              According to the Paris Climate Treaty, stabilizing international thermal margins limits citizens carbon budgets to under <span className="font-bold underline text-artistic-darkgreen">2.0 Metric Tons per year</span>. Your calculated private level currently exceeds this benchmark by <span className="font-bold text-artistic-green">{(Math.max(0, breakdown.total - 2.0)).toFixed(1)} Tons</span>. Use the active calculator matrices to simulation scenarios.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
