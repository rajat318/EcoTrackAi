import { UserProfile, EcoStats } from '../types';
import { 
  Leaf, 
  LayoutDashboard, 
  Calculator, 
  Bot, 
  Users, 
  BookOpen, 
  ShoppingBag, 
  Flame, 
  Trophy,
  BarChart3,
  Settings,
  LogOut,
  X
} from 'lucide-react';

interface SidebarProps {
  profile: UserProfile;
  stats: EcoStats;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function Sidebar({ 
  profile, 
  stats, 
  activeTab, 
  setActiveTab, 
  onLogout,
  isOpen,
  setIsOpen
}: SidebarProps) {

  const mainTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'calculator', label: 'Carbon Calculator', icon: Calculator },
    { id: 'chatbot', label: 'EcoBot AI', icon: Bot },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'education', label: 'Learning Hub', icon: BookOpen },
    { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
  ];

  const secondaryTabs = [
    { id: 'missions', label: 'Missions', icon: Flame },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsOpen(false);
  };

  return (
    <>
      {/* Sidebar Mobile Overlay backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-artistic-text/30 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside 
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white border-r border-artistic-border transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex h-20 items-center justify-between px-6 border-b border-artistic-border shrink-0">
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => handleTabClick('dashboard')}
          >
            <div className="w-10 h-10 bg-artistic-green rounded-full flex items-center justify-center shadow-md shadow-artistic-green/10 group-hover:scale-105 transition-transform">
              <Leaf className="h-5.5 w-5.5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-artistic-darkgreen font-serif">
                EcoTrack AI
              </span>
              <span className="text-[9px] text-artistic-green font-bold uppercase tracking-wider -mt-1">
                SaaS Sustainability
              </span>
            </div>
          </div>
          
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 px-[7px] text-artistic-muted hover:text-artistic-green bg-artistic-cardbg border border-artistic-border rounded-lg lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar navigation items list */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-7">
          {/* Main Navigation items */}
          <div className="space-y-1.5">
            <span className="px-3 text-[10px] font-bold text-artistic-muted uppercase tracking-widest block mb-2">
              Main Platforms
            </span>
            {mainTabs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`sidebar-tab-${tab.id}`}
                  onClick={() => handleTabClick(tab.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                    isActive 
                      ? 'bg-artistic-green text-white shadow-lg shadow-artistic-green/10 font-black' 
                      : 'text-artistic-muted hover:text-artistic-green hover:bg-artistic-cardbg'
                  }`}
                >
                  <TabIcon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-artistic-green'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Secondary items menu grouping */}
          <div className="space-y-1.5">
            <span className="px-3 text-[10px] font-bold text-artistic-muted uppercase tracking-widest block mb-2">
              Eco Resources
            </span>
            {secondaryTabs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`sidebar-tab-${tab.id}`}
                  onClick={() => handleTabClick(tab.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                    isActive 
                      ? 'bg-artistic-green text-white shadow-lg shadow-artistic-green/10 font-black' 
                      : 'text-artistic-muted hover:text-artistic-green hover:bg-artistic-cardbg'
                  }`}
                >
                  <TabIcon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-artistic-green'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer User profile */}
        <div className="p-4 border-t border-artistic-border bg-artistic-cardbg/50 shrink-0">
          <div className="bg-white border border-artistic-border p-4 rounded-3xl space-y-3.5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img 
                  src={profile.avatar} 
                  alt={profile.name} 
                  className="w-10 h-10 rounded-full border border-artistic-border object-cover" 
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-artistic-green rounded-full border-2 border-white shadow-sm" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-artistic-text truncate leading-tight">
                  {profile.name}
                </p>
                <p className="text-[10px] text-artistic-green font-extrabold uppercase tracking-wide truncate leading-none mt-0.5">
                  LVL {stats.level} • {profile.badge || 'Guardian'}
                </p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-red-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out Hub
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
