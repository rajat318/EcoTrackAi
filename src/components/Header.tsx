import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, EcoStats } from '../types';
import { 
  Search, 
  Bell, 
  Flame, 
  Award, 
  Menu, 
  ChevronDown, 
  User, 
  Settings, 
  Trash2,
  BookOpen,
  Calculator,
  Flame as MissionIcon,
  Check,
  X
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';

interface HeaderProps {
  profile: UserProfile;
  stats: EcoStats;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  triggerSidebar: () => void;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
}

interface NotificationItem {
  id: string;
  text: string;
  time: string;
  category: string;
}

export default function Header({ 
  profile, 
  stats, 
  activeTab, 
  setActiveTab, 
  onLogout,
  triggerSidebar,
  triggerToast
}: HeaderProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  
  // Notification state
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    { id: '1', text: '🌎 New dynamic calculation completed. Metric shares analyzed!', time: 'Just now', category: 'footprint' },
    { id: '2', text: '🌱 Solar Gadgets Quest has begun! Collect +400 points.', time: '1 hour ago', category: 'challenge' },
    { id: '3', text: '🎓 You earned the Climate Academy Graduate badge!', time: '1 day ago', category: 'badge' },
  ]);
  const [notifOpen, setNotifOpen] = useState(false);

  // Profile submenu dropdown state
  const [profileOpen, setProfileOpen] = useState(false);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [updatedName, setUpdatedName] = useState(profile.name);
  const [updatedBio, setUpdatedBio] = useState(profile.bio);
  const [updatedAvatar, setUpdatedAvatar] = useState(profile.avatar);
  const [updating, setUpdating] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Click outside to close standard menus
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync edits if profile updates upstream
  useEffect(() => {
    setUpdatedName(profile.name);
    setUpdatedBio(profile.bio);
    setUpdatedAvatar(profile.avatar);
  }, [profile]);

  // Seach suggestions simulation based on search terms
  const searchIndex = [
    { title: 'Evaluate Footprint', text: 'annual metric carbon shares', tab: 'calculator', icon: Calculator },
    { title: 'Compost Academy Quiz', text: 'landfill methane and organic materials', tab: 'education', icon: BookOpen },
    { title: 'EcoBot AI Chat', text: 'sustain advice assistant model gemini', tab: 'chatbot', icon: User },
    { title: 'Car-Free Commute Quest', text: 'daily vehicle cycle transport challenge', tab: 'missions', icon: MissionIcon },
    { title: 'Green Market Products', text: 'reusable solar fashion items price custom', tab: 'marketplace', icon: Settings },
  ];

  const filteredSearch = searchQuery.trim() === '' 
    ? [] 
    : searchIndex.filter(item => 
        item.title.toLowerCase().includes(queryLower(searchQuery)) || 
        item.text.toLowerCase().includes(queryLower(searchQuery))
      );

  function queryLower(q: string) {
    return q.toLowerCase();
  }

  const handleSearchResultClick = (tabId: string) => {
    setActiveTab(tabId);
    setSearchQuery('');
    setSearchFocused(false);
    triggerToast(`Switched view to ${tabId.toUpperCase()}`, 'info');
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatedName.trim()) {
      alert('Profile name detail is required.');
      return;
    }
    setUpdating(true);
    try {
      if (auth.currentUser) {
        await setDoc(doc(db, 'users', auth.currentUser.uid), {
          name: updatedName,
          bio: updatedBio,
          avatar: updatedAvatar
        }, { merge: true });
        
        triggerToast('Profile updated smoothly in real-time!', 'success');
        setEditProfileModalOpen(false);
      }
    } catch (err) {
      console.error(err);
      alert('Problem updating profile in Firestore.');
    } finally {
      setUpdating(false);
    }
  };

  const dismissNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
    triggerToast('Notification cleared.', 'info');
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-artistic-border bg-white px-6 lg:px-8 shadow-sm shrink-0" id="app-header">
      
      {/* Search Input Bar with dropdown */}
      <div className="flex items-center gap-4 flex-1 max-w-md" ref={searchRef}>
        <button 
          onClick={triggerSidebar}
          className="p-2 text-artistic-muted hover:text-artistic-green hover:bg-artistic-cardbg rounded-xl lg:hidden cursor-pointer shrink-0"
        >
          <Menu className="h-6 w-6" />
        </button>

        <div className="relative w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-artistic-muted">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            placeholder="Search resources, lessons, products, quizzes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            className="w-full bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-full py-2.5 pl-11 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-artistic-green text-artistic-text placeholder-artistic-text/45 transition-all"
          />

          {/* Search Dropdown Panel */}
          {searchFocused && (
            <div className="absolute top-13 left-0 w-full bg-white border border-artistic-border rounded-3xl shadow-2xl p-4 space-y-3 z-50 text-left max-h-[350px] overflow-y-auto">
              <span className="text-[10px] font-bold text-artistic-muted uppercase tracking-widest pl-2">
                {searchQuery.trim() === '' ? 'Popular Queries' : 'Search Matches'}
              </span>
              
              <div className="space-y-1.5">
                {searchQuery.trim() === '' ? (
                  <>
                    <button onClick={() => handleSearchResultClick('calculator')} className="w-full flex items-center justify-between p-3 bg-artistic-cardbg/50 hover:bg-artistic-cardbg border border-artistic-border/40 hover:border-artistic-green/30 rounded-2xl text-xs font-black text-artistic-darkgreen transition-all cursor-pointer">
                      <span className="flex items-center gap-2">🧮 Calculate Footprint</span>
                      <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-artistic-muted" />
                    </button>
                    <button onClick={() => handleSearchResultClick('chatbot')} className="w-full flex items-center justify-between p-3 bg-artistic-cardbg/50 hover:bg-artistic-cardbg border border-artistic-border/40 hover:border-artistic-green/30 rounded-2xl text-xs font-black text-artistic-darkgreen transition-all cursor-pointer">
                      <span className="flex items-center gap-2">💬 Talk to EcoBot AI</span>
                      <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-artistic-muted" />
                    </button>
                    <button onClick={() => handleSearchResultClick('education')} className="w-full flex items-center justify-between p-3 bg-artistic-cardbg/50 hover:bg-artistic-cardbg border border-artistic-border/40 hover:border-artistic-green/30 rounded-2xl text-xs font-black text-artistic-darkgreen transition-all cursor-pointer">
                      <span className="flex items-center gap-2">🎓 Study lessons & quizzes</span>
                      <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-artistic-muted" />
                    </button>
                  </>
                ) : filteredSearch.length > 0 ? (
                  filteredSearch.map((item, idx) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSearchResultClick(item.tab)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-artistic-cardbg rounded-2xl text-left border border-transparent hover:border-artistic-border transition-all cursor-pointer"
                      >
                        <div className="p-2 bg-artistic-green/10 text-artistic-green rounded-xl shrink-0">
                          <ItemIcon className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-artistic-darkgreen">{item.title}</p>
                          <p className="text-[10px] text-artistic-muted font-bold truncate max-w-[280px]">{item.text}</p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-[11px] text-artistic-muted/80 pl-2 py-2 font-bold">
                    No resources matched with "{searchQuery}". Check spelling or search carbon terms!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Indicators (Streak, points, notification bell, profile trigger) */}
      <div className="flex items-center gap-4 sm:gap-6 ml-4 shrink-0">
        
        {/* Flame Streak Meter */}
        <div 
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-artistic-cardbg hover:bg-amber-50 rounded-full border border-artistic-border transition-all cursor-pointer select-none group" 
          title="Green Active Streak"
          onClick={() => {
            setActiveTab('missions');
            triggerToast('Keep completing daily missions to grow your carbon offset streak!', 'info');
          }}
        >
          <Flame className="h-4 w-4 text-orange-600 fill-orange-600 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-extrabold text-artistic-text">{stats.streak} day streak</span>
        </div>

        {/* Eco Points balance */}
        <div 
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-artistic-cardbg hover:bg-emerald-50 rounded-full border border-artistic-border transition-all cursor-pointer select-none group" 
          title="Eco Points Pool"
          onClick={() => {
            setActiveTab('marketplace');
            triggerToast('Use your EcoPoints to claim green rewards certificate coupons!', 'info');
          }}
        >
          <Award className="h-4 w-4 text-artistic-green group-hover:scale-110 transition-transform" />
          <span className="text-xs font-extrabold text-artistic-text">{stats.points} pts</span>
        </div>

        {/* Notifications Tray popover */}
        <div className="relative" ref={notifRef}>
          <button 
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative p-2.5 bg-white hover:bg-artistic-cardbg border border-artistic-border hover:border-artistic-green rounded-full transition-all cursor-pointer text-artistic-muted shrink-0"
            aria-label="Toggle notifications"
          >
            <Bell className="h-4.5 w-4.5 text-artistic-muted" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-artistic-green text-[9px] font-extrabold text-white ring-2 ring-white animate-bounce-short">
                {notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-3 w-80 bg-white border border-artistic-border rounded-3xl shadow-2xl p-4 space-y-3 z-50 animate-fade-in-down">
              <div className="flex justify-between items-center pb-2 border-b border-artistic-border">
                <span className="text-xs font-black text-artistic-darkgreen font-serif">Recent Notifications</span>
                {notifications.length > 0 && (
                  <button 
                    onClick={() => {
                      setNotifications([]);
                      triggerToast('All notifications dismissed.', 'info');
                    }}
                    className="text-[10px] text-red-650 hover:underline font-bold cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-[250px] overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((item) => (
                    <div 
                      key={item.id} 
                      className="p-3 bg-artistic-cardbg rounded-2xl space-y-1.5 border border-transparent hover:border-artistic-border transition-all flex justify-between items-start gap-2 text-left"
                    >
                      <div className="space-y-0.5">
                        <p className="text-[11px] text-artistic-text leading-snug font-bold">
                          {item.text}
                        </p>
                        <span className="text-[9px] text-artistic-muted/80 font-semibold block uppercase">
                          {item.time}
                        </span>
                      </div>
                      <button 
                        onClick={(e) => dismissNotification(item.id, e)}
                        className="text-artistic-muted hover:text-red-500 p-0.5 mt-0.5 cursor-pointer"
                        title="Dismiss"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-xs text-artistic-muted/70 font-semibold">
                    No unread cloud notifications. Good job!
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User profile dropdown trigger */}
        <div className="relative border-l border-artistic-border pl-4 sm:pl-6 shrink-0" ref={profileRef}>
          <button 
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 group cursor-pointer focus:outline-none"
            aria-label="User Profile menu"
          >
            <div className="w-10 h-10 rounded-full border border-artistic-border overflow-hidden shrink-0 group-hover:border-artistic-green transition-all shadow-sm">
              <img 
                src={profile.avatar} 
                alt={profile.name} 
                className="w-full h-full object-cover" 
              />
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-black text-artistic-text leading-tight group-hover:text-artistic-green transition-colors">
                {profile.name}
              </p>
              <p className="text-[10px] text-artistic-muted leading-none mt-0.5 font-bold">
                {profile.badge || 'Eco Guardian'}
              </p>
            </div>
            <ChevronDown className="h-4 w-4 text-artistic-muted group-hover:text-artistic-green transition-colors hidden sm:block shrink-0" />
          </button>

          {/* User profile actions dropdown overlay */}
          {profileOpen && (
            <div className="absolute right-0 mt-3 w-56 bg-white border border-artistic-border rounded-3xl shadow-2xl p-3 space-y-1 z-50 text-left animate-fade-in-down">
              <button 
                onClick={() => {
                  setActiveTab('settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold text-artistic-muted hover:text-artistic-green hover:bg-artistic-cardbg transition-colors cursor-pointer"
              >
                <User className="h-4.5 w-4.5 text-artistic-green" />
                <span>Configure Profile</span>
              </button>
              
              <button 
                onClick={() => {
                  setActiveTab('missions');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold text-artistic-muted hover:text-artistic-green hover:bg-artistic-cardbg transition-colors cursor-pointer"
              >
                <Award className="h-4.5 w-4.5 text-artistic-green" />
                <span>Badges & Trophies</span>
              </button>

              <div className="border-t border-artistic-border/60 my-1 pb-1" />

              <button 
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
                <span>Sign Out Platform</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* --- EDIT PROFILE CONFIG MODAL --- */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-artistic-text/30 backdrop-blur-sm p-4">
          <div className="bg-white border border-artistic-border rounded-[32px] p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-6 relative animate-scale-up text-left">
            <button 
              onClick={() => setEditProfileModalOpen(false)}
              className="absolute top-5 right-5 p-1 bg-artistic-cardbg border border-artistic-border hover:border-red-400 rounded-full text-artistic-muted hover:text-red-600 cursor-pointer transition-colors"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-bold font-serif text-artistic-darkgreen">Configure Eco Profile</h3>
              <p className="text-xs text-artistic-muted">Update your public credentials displayed on leaderboards and community forum.</p>
            </div>

            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-artistic-muted block" htmlFor="edit-name">Display Name</label>
                <input
                  type="text"
                  id="edit-name"
                  value={updatedName}
                  onChange={(e) => setUpdatedName(e.target.value)}
                  className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl text-xs font-semibold focus:outline-none transition-all placeholder-artistic-text/30"
                  placeholder="Enter display name..."
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-artistic-muted block" htmlFor="edit-bio">Public Bio</label>
                <textarea
                  id="edit-bio"
                  rows={3}
                  value={updatedBio}
                  onChange={(e) => setUpdatedBio(e.target.value)}
                  className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl text-xs font-semibold focus:outline-none transition-all placeholder-artistic-text/30 resize-none"
                  placeholder="Tell people about your carbon cutting quest..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-artistic-muted block" htmlFor="edit-avatar">Avatar Photo URL</label>
                <input
                  type="url"
                  id="edit-avatar"
                  value={updatedAvatar}
                  onChange={(e) => setUpdatedAvatar(e.target.value)}
                  className="w-full p-3 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl text-xs font-semibold focus:outline-none transition-all placeholder-artistic-text/30"
                  placeholder="https://images.unsplash.com/photo-..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditProfileModalOpen(false)}
                  className="flex-1 py-3 bg-artistic-cardbg hover:bg-artistic-border border border-artistic-border text-artistic-muted rounded-full text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="flex-1 py-3 bg-artistic-green hover:bg-artistic-darkgreen text-white rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {updating ? 'Saving Changes...' : 'Save Configuration'}
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </header>
  );
}
