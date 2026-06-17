import { useState, startTransition } from 'react';
import { ForumPost } from '../types';
import { Heart, MessageSquare, Send, Calendar, Users, Target, ShieldAlert } from 'lucide-react';

interface CommunityProps {
  posts: ForumPost[];
  onAddPost: (content: string) => void;
  onLikePost: (id: string) => void;
}

export default function Community({ posts, onAddPost, onLikePost }: CommunityProps) {
  const [newPostContent, setNewPostContent] = useState('');
  const [activeGroupTab, setActiveGroupTab] = useState<'all' | 'groups' | 'events'>('all');

  const handlePostSubmit = () => {
    if (!newPostContent.trim()) return;
    onAddPost(newPostContent);
    setNewPostContent('');
  };

  const localEvents = [
    { title: 'Local Park Recycling and Cleanup Drive', date: 'June 20, 2026', host: 'Green Friends Organization', location: 'Sunset Community Park', participants: '148 joined' },
    { title: 'Introductory Home Composting Workshop', date: 'June 27, 2026', host: 'City Agriculture Extension', location: 'Virtual & Central Library Room B', participants: '84 joined' },
    { title: 'Auxiliary Home Solar and Power transition guidelines', date: 'July 05, 2026', host: 'Clean Grid Network', location: 'EcoTech Startup Hub', participants: '202 joined' }
  ];

  const specialtyGroups = [
    { name: 'Active Cyclists Coalition', members: '1,420 members', description: 'Promoting dedicated bike highways and commuting structures.' },
    { name: 'Net Zero Kitchen Helpers', members: '820 members', description: 'Guides on seasonal meal boards, composting setups, and avoiding spoilage.' },
    { name: 'Standby Power Eliminators', members: '614 members', description: 'Assisting homeowners in reducing residential consumption and AC draws.' }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="community-hub">
      
      {/* Tab select on Mobile */}
      <div className="lg:hidden flex border-b border-artistic-border pb-3 gap-2">
        {['all', 'groups', 'events'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveGroupTab(tab as any)}
            className={`flex-1 py-2 text-xs font-bold rounded-full text-center transition-all ${
              activeGroupTab === tab 
                ? 'bg-artistic-green text-white shadow-sm font-semibold' 
                : 'bg-artistic-cardbg text-artistic-muted border border-artistic-border'
            }`}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Primary Discussion Forum Column */}
      <div className={`lg:col-span-2 space-y-6 ${activeGroupTab !== 'all' && activeGroupTab !== 'groups' ? 'hidden lg:block' : ''}`}>
        
        {/* Create post box */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-artistic-darkgreen tracking-tight flex items-center gap-2 font-serif">
            <MessageSquare className="h-5 w-5 text-artistic-green" />
            Share Your Climate Milestone
          </h2>
          <div className="flex gap-3">
            <textarea
              placeholder="What did you do today to offset carbon? (e.g., Unplugged standalone TV vampire drawers or cycled 10km)..."
              value={newPostContent}
              onChange={(e) => startTransition(() => setNewPostContent(e.target.value))}
              rows={2}
              className="flex-1 bg-artistic-cardbg border border-artistic-border focus:border-artistic-green rounded-2xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-artistic-green text-artistic-text placeholder-artistic-muted/70 resize-none transition-all"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center pt-2">
            <span className="text-[10px] sm:text-xs text-artistic-muted font-bold flex items-center gap-1.5 matches-font">
              <ShieldAlert className="h-4 w-4 text-artistic-green shrink-0" />
              Earning +25 points on publishing
            </span>
            <button
              onClick={handlePostSubmit}
              disabled={!newPostContent.trim()}
              className="py-2.5 px-6 bg-artistic-green hover:bg-artistic-darkgreen disabled:opacity-50 text-white rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Post Tip
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Action forum posts feed */}
        <div className="space-y-4">
          {posts.length === 0 ? (
            <div className="bg-white p-8 rounded-[32px] border border-artistic-border shadow-sm text-center space-y-3">
              <div className="inline-flex p-3 bg-emerald-50 text-emerald-600 rounded-full">
                <Users className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-artistic-darkgreen font-serif">No milestones shared yet.</p>
              <p className="text-[10px] text-artistic-muted max-w-xs mx-auto font-sans">
                Be the first to share your sustainability actions and inspire the community!
              </p>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border border-artistic-border overflow-hidden shrink-0">
                      <img src={post.authorAvatar} alt="Profile" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-artistic-text">{post.authorName}</h4>
                      <span className="inline-block text-[8px] bg-artistic-cardbg text-artistic-green border border-artistic-border px-2 py-0.5 rounded font-black uppercase tracking-wider">{post.authorBadge}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-artistic-muted font-bold">{new Date(post.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                </div>

                <p className="text-sm text-artistic-text leading-relaxed font-sans">{post.content}</p>

                <div className="flex gap-5 pt-3 border-t border-artistic-border/40 text-artistic-muted text-xs font-bold">
                  <button
                    onClick={() => onLikePost(post.id)}
                    className="flex items-center gap-1.5 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Heart className={`h-4.5 w-4.5 ${post.likedByUser ? 'fill-rose-500 text-rose-500' : ''}`} />
                    <span>{post.likes} Likes</span>
                  </button>
                  <div className="flex items-center gap-1.5 text-artistic-muted">
                    <MessageSquare className="h-4.5 w-4.5" />
                    <span>{post.commentsCount} Comments</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

      </div>

      {/* Specialty Groups & Event Calendars Column */}
      <div className={`space-y-6 ${activeGroupTab !== 'all' && activeGroupTab !== 'events' ? 'hidden lg:block' : ''}`}>
        
        {/* Local Events calendar list */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-5">
          <div>
            <h3 className="text-sm font-extrabold text-artistic-darkgreen uppercase tracking-widest flex items-center gap-2 font-serif">
              <Calendar className="h-4.5 w-4.5 text-artistic-green" />
              Regional Green Events
            </h3>
            <p className="text-[11px] text-artistic-muted mt-1 leading-normal">Meet passionate neighbors for localized ecological action</p>
          </div>

          <div className="space-y-3">
            {localEvents.map((evt, index) => (
              <div key={index} className="p-4 bg-artistic-cardbg border border-artistic-border rounded-2xl space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-[8px] font-black uppercase bg-white border border-artistic-border text-artistic-green px-2 py-0.5 rounded-full">{evt.date}</span>
                  <span className="text-[9px] text-artistic-muted font-bold">{evt.participants}</span>
                </div>
                <p className="text-xs font-bold text-artistic-darkgreen leading-snug">{evt.title}</p>
                <div className="text-[10px] text-artistic-muted leading-tight font-sans">
                  <p className="font-semibold text-artistic-green">Host: {evt.host}</p>
                  <p className="text-artistic-muted/85 mt-1">At: {evt.location}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Communities categories list */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-5">
          <div>
            <h3 className="text-sm font-extrabold text-artistic-darkgreen uppercase tracking-widest flex items-center gap-2 font-serif">
              <Users className="h-4.5 w-4.5 text-artistic-green" />
              Eco-Interest Channels
            </h3>
            <p className="text-[11px] text-artistic-muted mt-1 leading-normal">Focus networks based on carbon categories</p>
          </div>

          <div className="space-y-3">
            {specialtyGroups.map((grp, index) => (
              <div key={index} className="p-4 bg-artistic-cardbg border border-artistic-border rounded-2xl flex items-start gap-3">
                <span className="text-xl">👥</span>
                <div className="space-y-1">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <p className="text-xs font-black text-artistic-darkgreen">{grp.name}</p>
                    <span className="text-[9px] text-artistic-green font-bold bg-white px-2 py-0.5 border border-artistic-border/80 rounded-full">{grp.members}</span>
                  </div>
                  <p className="text-[10px] text-artistic-muted leading-relaxed font-semibold">{grp.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
