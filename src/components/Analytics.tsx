import React, { useState } from 'react';
import { EmissionBreakdown, UserProfile, EcoStats } from '../types';
import { 
  BarChart3, 
  TrendingDown, 
  Compass, 
  HelpCircle, 
  Sparkles, 
  Zap, 
  Car, 
  Flame, 
  ShoppingBag, 
  Trash2,
  ChevronRight,
  Info
} from 'lucide-react';

interface AnalyticsProps {
  breakdown: EmissionBreakdown;
  profile: UserProfile;
  stats: EcoStats;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
}

export default function Analytics({ breakdown, profile, stats, triggerToast }: AnalyticsProps) {
  const [activeTimeframe, setActiveTimeframe] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  // Determine highest emission sector
  const sectors = [
    { name: 'Transportation', value: breakdown.transportation, icon: Car, color: '#10b981', desc: 'Gasoline vehicles, short & long range flights.' },
    { name: 'Home Energy', value: breakdown.homeEnergy, icon: Zap, color: '#8b5cf6', desc: 'Electricity consumption, air conditioning, appliance ratings.' },
    { name: 'Diet/Food Habits', value: breakdown.food, icon: Flame, color: '#f59e0b', desc: 'Meat consumption parameters, dairy limits, organic food waste.' },
    { name: 'Lifestyle & Shopping', value: breakdown.lifestyle, icon: ShoppingBag, color: '#0ea5e9', desc: 'Online order batches, plastic habits, clothing item cycles.' },
    { name: 'Waste Management', value: breakdown.waste, icon: Trash2, color: '#f43f5e', desc: 'Composting rates, recycling frequency, trash bag quantity.' },
  ];

  const highestSector = [...sectors].sort((a, b) => b.value - a.value)[0];

  // Dynamic AI suggestions matching user's worst score
  const getAISuggestions = () => {
    switch (highestSector.name) {
      case 'Transportation':
        return [
          { title: 'Accelerate the Switch to Transit', desc: 'Commuting by railway or zero-emission buses saves up to 2.4 Tons of carbon per person annually.' },
          { title: 'Initiate Active Cycles', desc: 'For distances under 5km, consider e-biking. It delivers zero immediate CO2 exhaust.' },
          { title: 'Coordinate Flight Clusters', desc: 'Try grouping close business events to minimize short-range airport takeoff cycles.' }
        ];
      case 'Home Energy':
        return [
          { title: 'Upgrade Virtual Appliance Ratings', desc: 'Utilizing A+++ appliances cuts stand-by currents by 34% immediately.' },
          { title: 'Install Solar/Wind Grid Integrations', desc: 'Micro solar systems produce local green energy, offsetting 1.8 Tons of coal-fired grid load.' },
          { title: 'Calibrate Thermostat Bounds', desc: 'Lowering winter heating by just 1°C saves 7% of month-to-month electricity bills.' }
        ];
      case 'Diet/Food Habits':
        return [
          { title: 'Embrace Vegan/Vegetarian Days', desc: 'Eating meat-free meals 3 days a week cuts food emissions by up to 45%.' },
          { title: 'Minimize Packaged Foods', desc: 'Purchasing unpackaged, local crops on marketplace platforms avoids plastic packaging cycles.' },
          { title: 'Establish Active Composting', desc: 'Composting food scrap waste instead of discarding organic matter prevents methane generation in local landfills.' }
        ];
      case 'Lifestyle & Shopping':
        return [
          { title: 'Consolidate E-Commerce Deliveries', desc: 'Grouping online packages avoids multi-carrier vehicle deliveries.' },
          { title: 'De-escalate Plastic Usage', desc: 'Refusing single-use plastics directly cuts refining factory demand.' },
          { title: 'Invest in Circular Apparels', desc: 'Rent or trade seasonal fashion pieces to save up to 10kg of CO2 per clothing item.' }
        ];
      default:
        return [
          { title: 'Review Composting & Sorting', desc: 'Organic composting returns natural nutrients to farmland, reducing municipal haul operations.' },
          { title: 'Minimize Multi-use Garbage Bags', desc: 'Aim to reduce weekly trash volume by 50% using intensive zero-waste actions.' },
          { title: 'Participate in Regional Sort events', desc: 'Collaborating in city sorting drives helps upgrade local reuse cycles.' }
        ];
    }
  };

  // Modern simulated 6-month carbon trends data (TCO2e/month)
  const trendsData = [
    { month: 'Jan', footprint: (breakdown.total * 1.15).toFixed(2), average: '4.8' },
    { month: 'Feb', footprint: (breakdown.total * 1.08).toFixed(2), average: '4.8' },
    { month: 'Mar', footprint: (breakdown.total * 1.02).toFixed(2), average: '4.8' },
    { month: 'Apr', footprint: (breakdown.total * 0.98).toFixed(2), average: '4.8' },
    { month: 'May', footprint: (breakdown.total * 0.95).toFixed(2), average: '4.8' },
    { month: 'Jun', footprint: breakdown.total.toFixed(2), average: '4.8' },
  ];

  return (
    <div className="space-y-8 animate-fade-in" id="analytics-tab">
      
      {/* Upper Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-artistic-border pb-4">
        <div>
          <h1 className="text-3xl font-black text-artistic-darkgreen tracking-tight font-serif">Carbon Trend Analytics</h1>
          <p className="text-xs text-artistic-muted mt-1">
            Analyze calculated carbon metrics over time and view tailored premium target feedback.
          </p>
        </div>

        {/* Timeframe selector */}
        <div className="flex bg-artistic-cardbg border border-artistic-border rounded-full p-1 self-start sm:self-auto select-none">
          {(['weekly', 'monthly', 'yearly'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => {
                setActiveTimeframe(mode);
                triggerToast(`Timeframe changed to ${mode.toUpperCase()}`, 'info');
              }}
              className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                activeTimeframe === mode 
                  ? 'bg-artistic-green text-white shadow-md' 
                  : 'text-artistic-muted hover:text-artistic-green'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Row: Trend Graph + Biggest Contributor Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Box 1: Custom Interactive SVG Carbon Trend Line Graph */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-artistic-green" />
                Footprint Reductions Progress
              </h2>
              <p className="text-xs text-artistic-muted">Interactive trend representing your active offset contributions.</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-artistic-muted">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-artistic-green rounded-full inline-block" /> You</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-gray-350 rounded-full inline-block" /> Regional Avg</span>
            </div>
          </div>

          {/* Line Chart Draw Area */}
          <div className="relative pt-4 pb-2">
            <div className="h-64 w-full bg-artistic-cardbg/40 border border-artistic-border/30 rounded-3xl p-4 flex flex-col justify-between relative overflow-hidden">
              
              {/* Dynamic SVG Drawing */}
              <svg className="absolute inset-x-0 bottom-8 h-40 w-full overflow-visible" viewBox="0 0 500 100" preserveAspectRatio="none">
                {/* Baseline Guide lines */}
                <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="0" y1="50" x2="500" y2="50" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="0" y1="80" x2="500" y2="80" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />

                {/* Avg Line (Gray) */}
                <path
                  d="M 25,60 L 115,60 L 205,60 L 295,60 L 385,60 L 475,60"
                  fill="transparent"
                  stroke="#cbd5e1"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                />

                {/* Footprint Curve Path dynamic based on total */}
                {/* Scale points beautifully */}
                <path
                  d={`M 25,${90 - (parseFloat(trendsData[0].footprint) / 10) * 80} 
                     L 115,${90 - (parseFloat(trendsData[1].footprint) / 10) * 80} 
                     L 205,${90 - (parseFloat(trendsData[2].footprint) / 10) * 80} 
                     L 295,${90 - (parseFloat(trendsData[3].footprint) / 10) * 80} 
                     L 385,${90 - (parseFloat(trendsData[4].footprint) / 10) * 80} 
                     L 475,${90 - (parseFloat(trendsData[5].footprint) / 10) * 80}`}
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Trend Interactive Hover nodes */}
                {trendsData.map((pt, idx) => {
                  const x = 25 + idx * 90;
                  const valF = parseFloat(pt.footprint);
                  const y = 90 - (valF / 10) * 80;
                  return (
                    <g key={idx} className="cursor-pointer group" onMouseEnter={() => setHoveredPoint(idx)} onMouseLeave={() => setHoveredPoint(null)}>
                      <circle
                        cx={x}
                        cy={y}
                        r={hoveredPoint === idx ? "7" : "5"}
                        className={`transition-all ${hoveredPoint === idx ? 'fill-artistic-green stroke-white stroke-2 shadow' : 'fill-white stroke-artistic-green stroke-2'}`}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Grid Label Columns */}
              <div className="flex justify-between items-end h-full z-10 select-none">
                {trendsData.map((point, idx) => (
                  <div key={idx} className="flex flex-col items-center justify-end h-full flex-1">
                    <span className="text-[9px] font-bold text-artistic-muted leading-none uppercase mb-1">
                      {point.month}
                    </span>
                    <span className="text-[10px] font-extrabold text-artistic-darkgreen leading-none">
                      {point.footprint}t
                    </span>
                  </div>
                ))}
              </div>

            </div>

            {/* Display Interactive Hover Stats Overlay */}
            {hoveredPoint !== null && (
              <div className="mx-auto mt-4 max-w-xs p-3.5 bg-artistic-darkgreen text-white border border-transparent rounded-2xl shadow-xl flex items-center justify-between animate-scale-up">
                <div>
                  <p className="text-[10px] uppercase font-bold text-emerald-350">{trendsData[hoveredPoint].month} Footprint Result</p>
                  <p className="text-sm font-black mt-0.5">{trendsData[hoveredPoint].footprint} Tons CO2e</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] block text-emerald-200">Avoided vs. Avg:</span>
                  <span className="text-xs font-bold text-emerald-400">
                    -{(4.8 - parseFloat(trendsData[hoveredPoint].footprint)).toFixed(2)}t
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Box 2: Highest Contributor Audit card */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-1.5">
              <TrendingDown className="h-4.5 w-4.5 text-artistic-green" />
              Highest Contributor
            </h2>
            <p className="text-xs text-artistic-muted">Your database metrics specify your highest carbon load sector is:</p>
            
            <div className="p-4 bg-red-50/50 border border-red-100 rounded-3xl space-y-3.5 mt-2">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-rose-500 rounded-full flex items-center justify-center text-white shrink-0">
                  <highestSector.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-artistic-text uppercase tracking-wider">{highestSector.name}</h3>
                  <p className="text-xl font-black text-red-650">{highestSector.value} Tons CO2e</p>
                </div>
              </div>
              <p className="text-[11px] text-artistic-muted leading-relaxed font-bold">
                {highestSector.desc}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-artistic-border/60">
            <div className="flex justify-between items-center text-[10px] font-bold text-artistic-muted uppercase">
              <span>Goal Standard:</span>
              <span className="text-artistic-green">Paris Accord &lt; 2.5 Tons</span>
            </div>
            <div className="w-full bg-artistic-cardbg rounded-full h-2.5 mt-2 overflow-hidden border border-artistic-border/40">
              <div 
                className="bg-artistic-green h-full rounded-full transition-all" 
                style={{ width: `${Math.min(100, (2.5 / (breakdown.total || 4.8)) * 100)}%` }} 
              />
            </div>
          </div>
        </div>

      </div>

      {/* Box 3: AI Sustainability Engine recommendations */}
      <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500 fill-amber-500" />
          <h2 className="text-xl font-bold text-artistic-darkgreen font-serif">AI Eco Custom Advice Rules</h2>
        </div>
        <p className="text-xs text-artistic-muted -mt-2">
          Dynamic optimization guidelines matching database carbon results for category: <span className="font-extrabold text-artistic-green underline">{highestSector.name}</span>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {getAISuggestions().map((s, idx) => (
            <div key={idx} className="p-5 bg-artistic-cardbg/80 border border-artistic-border hover:border-artistic-green/45 rounded-2xl space-y-2.5 transition-all text-left">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 bg-artistic-green/10 text-artistic-green rounded-full flex items-center justify-center text-[10px] font-extrabold">
                  {idx + 1}
                </span>
                <h4 className="text-xs font-black text-artistic-darkgreen truncate">{s.title}</h4>
              </div>
              <p className="text-[11px] text-artistic-muted leading-relaxed font-bold">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
