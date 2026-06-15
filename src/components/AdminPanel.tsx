import { useState, startTransition } from 'react';
import { Shield, Sparkles, Trash2, Plus, VolumeX, Database, HelpCircle } from 'lucide-react';
import { UserProfile, DailyTask, EcoChallenge } from '../types';

interface AdminPanelProps {
  profile: UserProfile;
  tasks: DailyTask[];
  challenges: EcoChallenge[];
  onAddChallenge: (title: string, reward: number, desc: string) => void;
  onClearForum: () => void;
}

export default function AdminPanel({ profile, tasks, challenges, onAddChallenge, onClearForum }: AdminPanelProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newReward, setNewReward] = useState<number>(200);
  const [newDesc, setNewDesc] = useState('');
  const [siteAlert, setSiteAlert] = useState<string>('Welcome to EcoTrack AI v1.0 - Clean Energy Transition Active!');
  const [alertField, setAlertField] = useState('');

  // Mock registered platform profiles
  const [registrations, setRegistrations] = useState([
    { name: 'Sarah Green', email: 'sarah.green@compost.net', level: 5, role: 'Moderator', points: 1950 },
    { name: 'Marcus Eco', email: 'marcus.v@solarcom.de', level: 4, role: 'User', points: 1540 },
    { name: profile.name, email: profile.email, level: profile.ecoLevel, role: 'Admin', points: 1250 },
    { name: 'Lucas Pratt', email: 'lucas.bike@cityride.ca', level: 3, role: 'User', points: 1040 }
  ]);

  const handleAddNewChallenge = () => {
    if (!newTitle.trim() || !newDesc.trim()) return;
    onAddChallenge(newTitle, newReward, newDesc);
    setNewTitle('');
    setNewDesc('');
  };

  const handleUpdateAlert = () => {
    if (!alertField.trim()) return;
    setSiteAlert(alertField);
    setAlertField('');
  };

  return (
    <div className="space-y-6" id="admin-analytics-control">
      
      {/* Top Banner indicating safety credentials */}
      <div className="p-5 bg-slate-900 text-white rounded-3xl border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500 rounded-2xl text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-md font-extrabold tracking-tight">EcoTrack Security Administration</h2>
            <p className="text-[11px] text-slate-400">Authenticated profile: <span className="text-emerald-400 font-black">{profile.name} (Platform Admin)</span></p>
          </div>
        </div>
        <span className="text-[9px] bg-emerald-950 text-emerald-450 font-black tracking-widest uppercase border border-emerald-800 px-3 py-1 rounded-full">
          SECURE SECTOR
        </span>
      </div>

      {/* Grid of panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Module 1: Sites wide notifications & alerts */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
              Site Announcements Banner
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Toggle site alert headers in user preview</p>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 font-semibold leading-relaxed">
            <span className="text-[9px] bg-amber-200 uppercase px-1.5 py-0.5 rounded mr-1.5">Live banner:</span>
            "{siteAlert}"
          </div>

          <div className="space-y-2 pt-2">
            <input
              type="text"
              placeholder="Enter new site banner text..."
              value={alertField}
              onChange={(e) => startTransition(() => setAlertField(e.target.value))}
              className="w-full p-2.5 bg-gray-50 border border-gray-150 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl text-xs focus:outline-none text-gray-700"
            />
            <button
              onClick={handleUpdateAlert}
              disabled={!alertField.trim()}
              className="w-full py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black transition-colors"
            >
              Issue Site Broadcast
            </button>
          </div>
        </div>

        {/* Module 2: Add customized challenges (feature #13) */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="h-4.5 w-4.5 text-emerald-500" />
              Propose Quest Challenge
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Inject dynamic team missions to users boards</p>
          </div>

          <div className="space-y-2 my-2">
            <input
              type="text"
              placeholder="Challenge Title (e.g., Bike-To-Store week)..."
              value={newTitle}
              onChange={(e) => startTransition(() => setNewTitle(e.target.value))}
              className="w-full p-2 bg-gray-50 border border-gray-150 focus:border-slate-800 rounded-lg text-xs"
            />
            <input
              type="number"
              placeholder="Points Awarded (e.g. 250)..."
              value={newReward}
              onChange={(e) => startTransition(() => setNewReward(parseInt(e.target.value) || 0))}
              className="w-full p-2 bg-gray-50 border border-gray-150 focus:border-slate-800 rounded-lg text-xs"
            />
            <textarea
              placeholder="Objective parameters (e.g. Avoid solo car trips for three runs)..."
              value={newDesc}
              onChange={(e) => startTransition(() => setNewDesc(e.target.value))}
              rows={2}
              className="w-full p-2 bg-gray-50 border border-gray-150 focus:border-slate-800 rounded-lg text-xs resize-none"
            />
          </div>

          <button
            onClick={handleAddNewChallenge}
            disabled={!newTitle.trim() || !newDesc.trim()}
            className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-colors"
          >
            Launch Active Quest
          </button>
        </div>

        {/* Module 3: System Analytics & Database metrics */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="h-4.5 w-4.5 text-blue-500" />
              Platform Telemetry
            </h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Real-time statistics of Sandbox server container</p>
          </div>

          <div className="space-y-2 text-xs font-semibold text-gray-600">
            <div className="flex justify-between p-2 bg-gray-50 rounded-xl">
              <span>Database Sync Status:</span>
              <span className="text-emerald-700 font-bold font-mono">ONLINE</span>
            </div>
            <div className="flex justify-between p-2 bg-gray-50 rounded-xl">
              <span>Active challenges count:</span>
              <span className="text-gray-850 font-bold">{challenges.length} active</span>
            </div>
            <div className="flex justify-between p-2 bg-gray-50 rounded-xl">
              <span>Total calculated users:</span>
              <span className="text-gray-850 font-bold">1,824 profiles</span>
            </div>
          </div>

          <button
            onClick={onClearForum}
            className="w-full py-2 bg-rose-50 text-rose-700 hover:bg-rose-100/55 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Trash2 className="h-4 w-4" />
            Restore default mock forum
          </button>
        </div>

      </div>

      {/* Users management list (Feature 13) */}
      <div className="bg-white p-6 rounded-3xl border border-emerald-50 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider">Registered platform participants</h3>
          <p className="text-xs text-gray-400 mt-0.5">Active carbon ledger verification accounts</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-gray-700 font-semibold">
            <thead className="bg-gray-50 text-gray-405 font-extrabold uppercase text-[10px] border-b border-gray-150">
              <tr>
                <th className="py-2.5 px-4">Full name</th>
                <th className="py-2.5 px-4">Utility Email</th>
                <th className="py-2.5 px-4 text-center">Score points</th>
                <th className="py-2.5 px-4 text-center">Rank level</th>
                <th className="py-2.5 px-4 text-right">Moderations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {registrations.map((user, idx) => (
                <tr key={idx} className="hover:bg-gray-50/55">
                  <td className="py-3 px-4 font-bold text-gray-900">{user.name}</td>
                  <td className="py-3 px-4 text-gray-500 text-[11px] font-mono">{user.email}</td>
                  <td className="py-3 px-4 text-center text-amber-600 font-extrabold">{user.points} pts</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-black rounded uppercase">
                      LEVEL {user.level}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-block py-0.5 px-2 rounded font-black text-[10px] uppercase ${user.role === 'Admin' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {user.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
