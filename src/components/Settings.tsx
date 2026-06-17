import React, { useState } from 'react';
import { UserProfile, EcoStats } from '../types';
import { db, auth } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { 
  User, 
  Target, 
  Bell, 
  Shield, 
  Check, 
  RefreshCw, 
  Sparkles,
  Leaf
} from 'lucide-react';

interface SettingsProps {
  profile: UserProfile;
  stats: EcoStats;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
}

export default function Settings({ profile, stats, onUpdateProfile, triggerToast }: SettingsProps) {
  // Config state
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio || '');
  const [avatar, setAvatar] = useState(profile.avatar);
  const [targetGoal, setTargetGoal] = useState('2.5'); // custom target CO2 tons/yr

  // Notifications toggles
  const [emailTips, setEmailTips] = useState(true);
  const [weeklyReport, setWeeklyReport] = useState(true);
  const [communityAlerts, setCommunityAlerts] = useState(false);

  // Status state
  const [saving, setSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      if (auth.currentUser) {
        const updatedFields = {
          name,
          bio,
          avatar,
        };
        
        await setDoc(doc(db, 'users', auth.currentUser.uid), updatedFields, { merge: true });
        
        // Save target calculations preference to a separate document or inside profile
        await setDoc(doc(db, 'users', auth.currentUser.uid, 'settings', 'preferences'), {
          targetGoal: parseFloat(targetGoal),
          emailTips,
          weeklyReport,
          communityAlerts
        }, { merge: true });

        onUpdateProfile(updatedFields);
        triggerToast('SaaS preferences saved successfully!', 'success');
      }
    } catch (err) {
      console.error('Error saving settings:', err);
      triggerToast('Could not save settings.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const selectRandomAvatar = () => {
    const avatarList = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150'
    ];
    const picked = avatarList[Math.floor(Math.random() * avatarList.length)];
    setAvatar(picked);
    triggerToast('New profile photo pre-selected! Click Save to apply.', 'info');
  };

  return (
    <div className="space-y-8 max-w-4xl animate-fade-in" id="settings-tab">
      
      {/* Title & Introduction header */}
      <div className="border-b border-artistic-border pb-4">
        <h1 className="text-3xl font-black text-artistic-darkgreen tracking-tight font-serif">Platform Settings</h1>
        <p className="text-xs text-artistic-muted mt-1">Configure your personal sustainability goals and profile credentials.</p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-8">
        
        {/* Row 1: Profile & Target settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Box 1: Public Identity Card */}
          <div className="md:col-span-2 bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-2">
              <User className="h-4.5 w-4.5 text-artistic-green" />
              Public Identity Details
            </h2>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 pb-2">
                <div className="relative group cursor-pointer shrink-0" onClick={selectRandomAvatar}>
                  <img 
                    src={avatar} 
                    alt={name} 
                    className="w-20 h-20 rounded-full border border-artistic-border object-cover group-hover:opacity-85 transition-opacity" 
                  />
                  <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <RefreshCw className="h-5 w-5 text-white animate-spin-slow" />
                  </div>
                </div>
                
                <div className="text-center sm:text-left space-y-2">
                  <button
                    type="button"
                    onClick={selectRandomAvatar}
                    className="px-4 py-2 bg-artistic-cardbg hover:bg-artistic-border text-artistic-text border border-artistic-border rounded-full text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Shuffle Photo
                  </button>
                  <p className="text-[10px] text-artistic-muted font-bold leading-normal">
                    Click to load from high-contrast environmental avatars.
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-artistic-muted block">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-4 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-artistic-green/30 transition-all placeholder-artistic-text/30"
                  placeholder="e.g. Robin Green"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-artistic-muted block">Climate Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-4 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-artistic-green/30 transition-all placeholder-artistic-text/30 resize-none"
                  placeholder="Describe your primary focus area e.g. Zero-Waste, EV advocate, Solar champion..."
                />
              </div>
            </div>
          </div>

          {/* Box 2: Environmental Targets card */}
          <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-2">
                <Target className="h-4.5 w-4.5 text-artistic-green" />
                Carbon Target
              </h2>
              <p className="text-xs text-artistic-muted">
                Your annual maximum emissions goal (Tons of CO2e per year). Recommended value is 2.0 to 3.0 tons.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  { label: 'Climate Hero (Elite)', val: '1.5' },
                  { label: 'Paris Accord Compliant', val: '2.5' },
                  { label: 'Regional Standard', val: '4.8' },
                ].map((option) => (
                  <button
                    key={option.val}
                    type="button"
                    onClick={() => setTargetGoal(option.val)}
                    className={`w-full p-3.5 rounded-2xl border text-left text-xs font-bold transition-all cursor-pointer flex justify-between items-center ${
                      targetGoal === option.val
                        ? 'bg-emerald-55 border-artistic-green text-artistic-darkgreen shadow-sm'
                        : 'bg-artistic-cardbg border-artistic-border hover:bg-white text-artistic-muted'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span className="font-extrabold text-artistic-green">{option.val}t</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="py-2.5 bg-artistic-cardbg border border-artistic-border rounded-2xl px-4 mt-4 flex items-center gap-2.5">
              <Leaf className="h-4.5 w-4.5 text-artistic-green shrink-0" />
              <span className="text-[10px] font-extrabold text-artistic-darkgreen leading-snug">
                Your current level target grants access to Premium SaaS challenges!
              </span>
            </div>
          </div>

        </div>

        {/* Row 2: Subscriptions & Notifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Notifications Box */}
          <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-2">
              <Bell className="h-4.5 w-4.5 text-artistic-green" />
              Communication Alerts
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-1 bg-artistic-cardbg/20 rounded-xl">
                <div>
                  <p className="text-xs font-extrabold text-artistic-text">Weekly Environmental Report</p>
                  <p className="text-[10px] text-artistic-muted mt-0.5">Summary of calculated trends and carbon offset saves.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={weeklyReport} 
                  onChange={(e) => setWeeklyReport(e.target.checked)}
                  className="w-4 h-4 text-artistic-green bg-artistic-cardbg border-artistic-border rounded focus:ring-artistic-green"
                />
              </div>

              <div className="flex items-center justify-between p-1 bg-artistic-cardbg/20 rounded-xl">
                <div>
                  <p className="text-xs font-extrabold text-artistic-text">Carbon Optimization Advice</p>
                  <p className="text-[10px] text-artistic-muted mt-0.5">Get customized climate optimization suggestions via Email.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={emailTips} 
                  onChange={(e) => setEmailTips(e.target.checked)}
                  className="w-4 h-4 text-artistic-green bg-artistic-cardbg border-artistic-border rounded focus:ring-artistic-green"
                />
              </div>

              <div className="flex items-center justify-between p-1 bg-artistic-cardbg/20 rounded-xl">
                <div>
                  <p className="text-xs font-extrabold text-artistic-text">Forum discussion digests</p>
                  <p className="text-[10px] text-artistic-muted mt-0.5">Receive ping alerts when your teammates post eco ideas.</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={communityAlerts} 
                  onChange={(e) => setCommunityAlerts(e.target.checked)}
                  className="w-4 h-4 text-artistic-green bg-artistic-cardbg border-artistic-border rounded focus:ring-artistic-green"
                />
              </div>
            </div>
          </div>

          {/* Secure Settings Box */}
          <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-artistic-darkgreen font-serif flex items-center gap-2">
                <Shield className="h-4.5 w-4.5 text-artistic-green" />
                Security & Data Privacy
              </h2>
              <p className="text-xs text-artistic-muted">
                Your environmental metrics are sealed inside high-grade Firestore collections conforming to GDPR privacy criteria.
              </p>

              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-[11px] p-2 bg-artistic-cardbg rounded-xl border border-artistic-border/40 font-bold text-artistic-text">
                  <span>Linked Email:</span>
                  <span className="text-artistic-muted">{profile.email}</span>
                </div>
                <div className="flex justify-between items-center text-[11px] p-2 bg-artistic-cardbg rounded-xl border border-artistic-border/40 font-bold text-artistic-text">
                  <span>Security Protocol:</span>
                  <span className="text-artistic-green uppercase font-black">Firebase Protected</span>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-artistic-muted italic leading-normal pt-2">
              Want to request full statistics backup? Send a request to our green customer support.
            </div>
          </div>

        </div>

        {/* Action Button Row */}
        <div className="flex justify-end pt-4 border-t border-artistic-border/60">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3.5 bg-artistic-green hover:bg-artistic-darkgreen text-white rounded-full text-xs font-extrabold shadow-lg shadow-artistic-green/10 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving System Preferences...' : 'Apply & Save Settings'}
            <Check className="h-4.5 w-4.5 text-white" />
          </button>
        </div>

      </form>

    </div>
  );
}
