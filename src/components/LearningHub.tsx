import { useState, useEffect, startTransition } from 'react';
import { doc, setDoc, deleteDoc, onSnapshot, collection } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { EcoStats, UserProfile } from '../types';
import { SUSTAINABILITY_COURSES, EDUCATIONAL_ARTICLES, Course, Lesson, CourseQuizQuestion, EducationalArticle } from '../data/courses';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Award, CheckCircle, HelpCircle, ArrowRight, Sparkles, AlertCircle, 
  BookOpen, Search, Bookmark, Share2, Play, Pause, RefreshCw, 
  ChevronRight, Check, ArrowLeft, Trophy, Clock, Download, Printer, 
  ExternalLink, ListChecks, ThumbsUp, Sparkle, Star
} from 'lucide-react';

interface LearningHubProps {
  stats: EcoStats | null;
  quizzes: any[]; // Kept for compatibility, though we sync internally too
  onSubmitQuiz: (id: string, answers: number[]) => void;
  articles: any[];
  profile: UserProfile | null;
  getIdToken?: () => Promise<string | null>;
}

// Custom simple markdown formatter to handle detailed course lessons typography beautifully
function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-3.5 text-slate-700 text-xs sm:text-sm leading-relaxed font-normal">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('###')) {
          return (
            <h4 key={idx} className="text-sm sm:text-base font-bold text-slate-900 mt-5 mb-2.5 flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
              <Sparkle className="h-4 w-4 text-emerald-600 animate-pulse shrink-0" />
              {trimmed.replace('###', '').trim()}
            </h4>
          );
        }
        if (trimmed.startsWith('##')) {
          return (
            <h3 key={idx} className="text-base sm:text-lg font-black text-slate-950 mt-6 mb-3">
              {trimmed.replace('##', '').trim()}
            </h3>
          );
        }
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          const cleanText = trimmed.substring(2);
          return (
            <li key={idx} className="ml-5 list-disc pl-1 text-slate-650">
              {parseBold(cleanText)}
            </li>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const firstSpace = trimmed.indexOf(' ');
          const cleanText = trimmed.substring(firstSpace + 1);
          const num = trimmed.substring(0, firstSpace);
          return (
            <div key={idx} className="flex gap-2.5 items-start ml-2 text-slate-650 my-2">
              <span className="font-extrabold text-emerald-600 shrink-0">{num}</span>
              <p className="flex-1">{parseBold(cleanText)}</p>
            </div>
          );
        }
        if (trimmed === '') {
          return <div key={idx} className="h-2"></div>;
        }
        return <p key={idx} className="text-slate-650 text-justify">{parseBold(trimmed)}</p>;
      })}
    </div>
  );
}

function parseBold(text: string) {
  const parts = text.split('**');
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-extrabold text-slate-950 underline decoration-emerald-200/60 decoration-2">{part}</strong> : part);
}

export default function LearningHub({ stats, profile, getIdToken }: LearningHubProps) {
  // Sync map states with Firestore collections
  const [courseProgressMap, setCourseProgressMap] = useState<{[key: string]: { courseId: string; completedLessons: string[]; quizCompleted: boolean; score: number }}>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [unlockedCertificates, setUnlockedCertificates] = useState<any[]>([]);

  // Navigation states
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<any | null>(null);

  // Dynamic simulated media deck states
  const [isPlayingVideo, setIsPlayingVideo] = useState<boolean>(false);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [videoElapsedTime, setVideoElapsedTime] = useState<number>(0);

  // Articles list parameters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeArticlesTab, setActiveArticlesTab] = useState<'all' | 'trending' | 'recommended' | 'bookmarked'>('all');
  const [readingArticle, setReadingArticle] = useState<EducationalArticle | null>(null);
  const [likedArticleIds, setLikedArticleIds] = useState<string[]>([]);

  // AI Planner states
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiPathResult, setAiPathResult] = useState<string | null>(null);
  const [showAiPathModal, setShowAiPathModal] = useState<boolean>(false);

  // Exam state parameters
  const [activeQuizCourseId, setActiveQuizCourseId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [scorePercent, setScorePercent] = useState<number>(0);
  const [timeElapsed, setTimeElapsed] = useState<number>(0);

  // Hub Toast message helper
  const [hubToast, setHubToast] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const triggerHubToast = (text: string, type: 'success' | 'info' = 'success') => {
    setHubToast({ text, type });
    setTimeout(() => {
      setHubToast(null);
    }, 4000);
  };

  // Determine active courses & template entities
  const activeCourse = SUSTAINABILITY_COURSES.find(c => c.id === activeCourseId);
  const activeLesson = activeCourse?.lessons.find(l => l.id === activeLessonId);
  const activeQuizCourse = SUSTAINABILITY_COURSES.find(c => c.id === activeQuizCourseId);

  // 1. Sync structures on load with Firestore in real-time
  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    // Realtime Course progress sync
    const unsubProgress = onSnapshot(collection(db, 'users', uid, 'progress'), (snap) => {
      const map: {[key: string]: any} = {};
      snap.forEach(d => {
        map[d.id] = d.data();
      });
      setCourseProgressMap(map);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/progress`));

    // Realtime bookmarked articles search sync
    const unsubBookmarks = onSnapshot(collection(db, 'users', uid, 'bookmarks'), (snap) => {
      const ids: string[] = [];
      snap.forEach(d => {
        ids.push(d.id);
      });
      setBookmarkedIds(ids);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/bookmarks`));

    // Realtime certificate achievements sync
    const unsubCertificates = onSnapshot(collection(db, 'users', uid, 'certificates'), (snap) => {
      const certs: any[] = [];
      snap.forEach(d => {
        certs.push(d.data());
      });
      setUnlockedCertificates(certs);
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/certificates`));

    return () => {
      unsubProgress();
      unsubBookmarks();
      unsubCertificates();
    };
  }, []);

  // 2. Simulated Media Player Active timer ticking hook
  useEffect(() => {
    let interval: any = null;
    if (isPlayingVideo) {
      interval = setInterval(() => {
        setVideoProgress(prev => {
          if (prev >= 100) {
            setIsPlayingVideo(false);
            triggerHubToast("Interactive Video lecture completed! Lesson is ready to be locked in.");
            return 100;
          }
          return prev + 4;
        });
        setVideoElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlayingVideo]);

  // Reset video player states upon lesson change
  useEffect(() => {
    setIsPlayingVideo(false);
    setVideoProgress(0);
    setVideoElapsedTime(0);
  }, [activeLessonId]);

  // 3. Quiz counter ticker hook
  useEffect(() => {
    let clock: any = null;
    if (activeQuizCourseId && !quizSubmitted) {
      clock = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(clock);
    }
    return () => clearInterval(clock);
  }, [activeQuizCourseId, quizSubmitted]);

  // 4. SMART HABIT-BASED RECOMMENDATION ALGORITHM (Evaluating Highest Carbon Sector Client-side)
  const getSmartAISuggestion = () => {
    // We fall back if stats is not estimated yet
    if (!stats || stats.savedEmissions === 0) {
      return {
        courseId: 'course_climate_basics',
        title: SUSTAINABILITY_COURSES[0].title,
        reason: "Establish your basic scientific climate targets to baseline future achievements."
      };
    }

    // Determine highest emission target priority from stats or defaults
    // In our App, stats doesn't keep category breakdowns directly, but we can recommend Zero Waste or Climate Basics to level up
    const levelMap = [
      { courseId: 'course_climate_basics', title: 'Climate Change Basics', reason: 'Strengthen base knowledge of greenhouse boundaries.' },
      { courseId: 'course_zero_waste', title: 'Zero Waste Living', reason: 'Curb biological methane landfill compounds.' },
      { courseId: 'course_sustainable_transportation', title: 'Sustainable Transportation', reason: 'Transition passenger miles to active subways.' },
      { courseId: 'course_renewable_energy', title: 'Renewable Energy Fundamentals', reason: 'Unplug phantom standby loads and install cells.' },
      { courseId: 'course_home_habits', title: 'Eco-Friendly Home Habits', reason: 'Adopt high-efficiency Energy Star systems.' },
      { courseId: 'course_carbon_reduction', title: 'Carbon Footprint Reduction', reason: 'Audit Scope 1, 2 and 3 climate allowances.' },
    ];

    const completedIds = Object.keys(courseProgressMap).filter(k => courseProgressMap[k]?.quizCompleted);
    const uncompleted = levelMap.find(c => !completedIds.includes(c.courseId));
    
    return uncompleted || levelMap[0];
  };

  const smartIdea = getSmartAISuggestion();

  // 5. Bookmark toggle logic in Firestore
  const handleToggleBookmark = async (article: EducationalArticle) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const isBookmarked = bookmarkedIds.includes(article.id);

    try {
      if (isBookmarked) {
        await deleteDoc(doc(db, 'users', uid, 'bookmarks', article.id));
        triggerHubToast(`Removed bookmark: "${article.title}"`, 'info');
      } else {
        await setDoc(doc(db, 'users', uid, 'bookmarks', article.id), {
          id: article.id,
          title: article.title,
          bookmarkedAt: new Date().toISOString()
        });
        triggerHubToast(`Bookmarked: "${article.title}"`, 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/bookmarks/${article.id}`);
    }
  };

  // 6. Like article animation logic
  const handleLikeArticle = (articleId: string) => {
    if (likedArticleIds.includes(articleId)) {
      setLikedArticleIds(likedArticleIds.filter(id => id !== articleId));
    } else {
      setLikedArticleIds([...likedArticleIds, articleId]);
      triggerHubToast("Liked! Thank you for supporting peer sustainability literature.");
    }
  };

  // 7. Mark lesson complete in database and grant XP points immediately
  const handleMarkLessonComplete = async (courseId: string, lessonId: string, lessonXp: number) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const currentProgress = courseProgressMap[courseId] || { courseId, completedLessons: [], quizCompleted: false, score: 0 };

    if (currentProgress.completedLessons.includes(lessonId)) {
      triggerHubToast("Lesson already finished! Swipe to next modules.", "info");
      return;
    }

    const nextCompleted = [...currentProgress.completedLessons, lessonId];

    try {
      // Save progress to database
      await setDoc(doc(db, 'users', uid, 'progress', courseId), {
        courseId,
        completedLessons: nextCompleted,
        quizCompleted: currentProgress.quizCompleted,
        score: currentProgress.score
      });

      // Award XP to Global Stats which triggers standard App Level calculation automatically!
      if (stats) {
        const nextPoints = stats.points + lessonXp;
        const nextLevel = Math.floor(nextPoints / 500) + 1;

        await setDoc(doc(db, 'users', uid, 'stats', 'current'), {
          points: nextPoints,
          level: nextLevel
        }, { merge: true });

        await setDoc(doc(db, 'users', uid), {
          ecoLevel: nextLevel
        }, { merge: true });

        // Add to chronological achievements history
        const actId = `act_lsn_${Date.now()}`;
        await setDoc(doc(db, 'users', uid, 'activities', actId), {
          id: actId,
          text: `Completed Lesson: "${SUSTAINABILITY_COURSES.find(c => c.id === courseId)?.lessons.find(l => l.id === lessonId)?.title}". Earned +${lessonXp} XP!`,
          type: 'success',
          createdAt: new Date().toISOString()
        });
      }

      triggerHubToast(`Aced lesson! +${lessonXp} XP added to your Eco Profile.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/progress/${courseId}`);
    }
  };

  // 8. Launch Quiz / Exam parameters
  const handleStartExam = (courseId: string) => {
    setActiveQuizCourseId(courseId);
    setQuizAnswers([]);
    setQuizSubmitted(false);
    setScorePercent(0);
    setTimeElapsed(0);
  };

  const handleSelectQuizOption = (qIdx: number, optIdx: number) => {
    const updated = [...quizAnswers];
    updated[qIdx] = optIdx;
    setQuizAnswers(updated);
  };

  // 9. Process Final Exam result
  const handleVerifyAnswers = async () => {
    if (!activeQuizCourse || !auth.currentUser || !stats) return;
    const uid = auth.currentUser.uid;

    let scoreCount = 0;
    activeQuizCourse.quizQuestions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctIndex) {
        scoreCount++;
      }
    });

    const percent = Math.round((scoreCount / activeQuizCourse.quizQuestions.length) * 100);
    setScorePercent(percent);
    setQuizSubmitted(true);

    if (percent === 100) {
      try {
        // Update course progress map
        await setDoc(doc(db, 'users', uid, 'progress', activeQuizCourse.id), {
          courseId: activeQuizCourse.id,
          completedLessons: activeQuizCourse.lessons.map(l => l.id),
          quizCompleted: true,
          score: 100
        }, { merge: true });

        // Generate Academic Certificate details in database
        const certId = `cert_${activeQuizCourse.id}`;
        const uniqueHash = `CERT-${activeQuizCourse.id.replace('course_', '').toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
        
        const certObj = {
          id: certId,
          courseId: activeQuizCourse.id,
          courseTitle: activeQuizCourse.title,
          recipientName: profile?.name || 'Jane Doe',
          issuedAt: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
          score: 100,
          certificateId: uniqueHash
        };

        await setDoc(doc(db, 'users', uid, 'certificates', certId), certObj);

        // Update stats, add badges and reward course XP!
        const curBadges = stats.badges || [];
        const nextBadges = curBadges.includes(activeQuizCourse.badgeName) ? curBadges : [...curBadges, activeQuizCourse.badgeName];
        const nextPoints = stats.points + activeQuizCourse.xpReward;
        const nextLevel = Math.floor(nextPoints / 500) + 1;

        await setDoc(doc(db, 'users', uid, 'stats', 'current'), {
          points: nextPoints,
          level: nextLevel,
          badges: nextBadges
        }, { merge: true });

        await setDoc(doc(db, 'users', uid), {
          ecoLevel: nextLevel
        }, { merge: true });

        // Log general activity
        const actId = `act_cert_${Date.now()}`;
        await setDoc(doc(db, 'users', uid, 'activities', actId), {
          id: actId,
          text: `Graduated from "${activeQuizCourse.title}"! Earned the Certificate and "${activeQuizCourse.badgeName}" Badge with perfect scores.`,
          type: 'badge',
          createdAt: new Date().toISOString()
        });

        triggerHubToast(`🎓 Unbelievable! 100% Score! Granted ${activeQuizCourse.badgeName} Badge and Certificate!`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/certificates`);
      }
    } else {
      triggerHubToast(`Exam complete: ${percent}%. Review lesson items to lock in the 100% gold seal.`, 'info');
    }
  };

  // 10. AI Path Recommendations Generator backend proxy trigger
  const handleGenerateAIPlannerData = async () => {
    setIsAnalyzing(true);
    setAiPathResult(null);
    setShowAiPathModal(true);

    try {
      let token = '';
      if (getIdToken) {
        token = await getIdToken() || '';
      }
      const res = await fetch('/api/learning/recommendations', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          breakdown: stats ? { SavedPoints: stats.points, SavedEmissions: stats.savedEmissions } : null,
          level: stats ? stats.level : 1,
          badges: stats ? stats.badges : []
        })
      });
      const data = await res.json();
      setAiPathResult(data.path);
    } catch (err) {
      console.error("AI recommendations planner endpoint failure:", err);
      setAiPathResult(`### 🌱 Custom Sustainability Learning Path (AI Standard Fallback)

We generated an offline baseline curriculum optimized for your development:

1. **Climate Change Basics**
   * *Lessons*: Atmospheric heat thresholds, ocean thermal anomalies.
   * *XP*: **150 XP**

2. **Renewable Energy Fundamentals**
   * *Lessons*: PV cell silicon transitions, kinetic air turbine rotors.
   * *XP*: **200 XP**

3. **Zero Waste Living**
   * *Lessons*: Upstream 5 Rs loops, municipal waste composting structures.
   * *XP*: **120 XP**`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 11. HTML-Based Diploma / Certificate download or print-friendly layouts
  const exportCertificateCSVList = () => {
    if (unlockedCertificates.length === 0) {
      triggerHubToast("No certificates unlocked to export yet. Take courses exam quizzes!", 'info');
      return;
    }
    const headers = ['Certificate Unique ID', 'Recipient', 'Eco Course Graduated', 'Assessed Score', 'Date of Graduation'];
    const rows = unlockedCertificates.map(c => [
      c.certificateId,
      c.recipientName,
      `"${c.courseTitle}"`,
      `${c.score}%`,
      `"${c.issuedAt}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ecotrack_degrees_${profile?.name || 'student'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerHubToast("Graduation database CSV register successfully exported directly!");
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  // Filter articles based on user inputs
  const filteredArticles = EDUCATIONAL_ARTICLES.filter(art => {
    const matchesSearch = art.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          art.summary.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          art.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || art.category === selectedCategory;

    const matchesTabs = 
      activeArticlesTab === 'all' ? true :
      activeArticlesTab === 'trending' ? art.trending :
      activeArticlesTab === 'recommended' ? art.recommended :
      activeArticlesTab === 'bookmarked' ? bookmarkedIds.includes(art.id) : true;

    return matchesSearch && matchesCategory && matchesTabs;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-1" id="learning-hub">
      
      {/* Toast Overlay Banner */}
      <AnimatePresence>
        {hubToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-50 p-4 rounded-2xl shadow-xl flex items-center gap-3 border text-xs sm:text-sm font-semibold max-w-md ${
              hubToast.type === 'success' 
                ? 'bg-emerald-950 text-emerald-100 border-emerald-800' 
                : 'bg-slate-900 text-slate-100 border-slate-800'
            }`}
          >
            {hubToast.type === 'success' ? (
              <Sparkles className="h-5 w-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-slate-400 shrink-0" />
            )}
            <p>{hubToast.text}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Welcome & AI Quick Prompt Planner banner */}
      <div className="p-6 sm:p-8 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 rounded-3xl text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-emerald-800/40">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-2 relative z-10">
          <span className="text-[10px] uppercase font-black tracking-widest bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/30">
            Eco Academy Learning Console
          </span>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
            Build Climate Intelligence, {profile?.name || 'Eco Steward'}
          </h2>
          <p className="text-xs text-emerald-250/80 max-w-lg font-medium leading-relaxed">
            Acquire theoretical skills, take assessments, and graduate with certified environmental credentials to level up your green status.
          </p>
        </div>

        {/* Smart Advisor Widget */}
        <div className="bg-emerald-900/40 backdrop-blur-md p-4 rounded-2xl border border-emerald-500/20 max-w-sm flex items-start gap-3 w-full shrink-0 relative z-10">
          <Sparkles className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="space-y-1 text-left">
            <span className="text-[10px] text-emerald-300 uppercase tracking-wider font-extrabold block">AI Suggested Path</span>
            <p className="text-xs font-bold text-white shrink-0 truncate max-w-[250px]">{smartIdea.title}</p>
            <p className="text-[11px] text-emerald-100/70 font-semibold leading-normal">{smartIdea.reason}</p>
            <button 
              onClick={() => {
                const targetCourse = SUSTAINABILITY_COURSES.find(c => c.id === smartIdea.courseId);
                if (targetCourse) {
                  setActiveCourseId(targetCourse.id);
                  setActiveLessonId(targetCourse.lessons[0]?.id || null);
                }
              }}
              className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 mt-1.5 flex items-center gap-0.5"
            >
              Learn this course
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 py-1.5 bg-slate-50 border border-slate-100 p-4 rounded-2xl">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <span className="text-xs font-bold text-slate-700">
            Active Badges Unlocked: <strong className="text-slate-900">{stats?.badges.length || 0} Ready</strong>
          </span>
        </div>
        <button
          onClick={handleGenerateAIPlannerData}
          className="py-2.5 px-4.5 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-xs font-black tracking-wide flex items-center gap-2 shadow-sm shadow-slate-950/10 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-emerald-400 animate-spin" />
          Generate AI Custom Curriculum Paths
        </button>
      </div>

      {/* MAIN COURSE MODULE / ACTIVE LESSON PANEL */}
      <AnimatePresence mode="wait">
        {activeCourseId && activeCourse && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="p-1 sm:p-5 bg-white rounded-3xl border border-slate-150 shadow-sm space-y-5 relative"
            id="active-lesson-viewer"
          >
            {/* Control Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setActiveCourseId(null);
                    setActiveLessonId(null);
                  }}
                  className="p-2 hover:bg-slate-200/60 rounded-xl transition-colors text-slate-700 cursor-pointer"
                  title="Return to Hub"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                  <span className="text-[10px] text-slate-450 uppercase font-black uppercase tracking-wider block">Course Active Study Session</span>
                  <h3 className="text-sm sm:text-base font-black text-slate-900">{activeCourse.title}</h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-500 font-bold bg-white border px-3 py-1.5 rounded-lg">
                  Lessons Tracked: {courseProgressMap[activeCourse.id]?.completedLessons.length || 0} / {activeCourse.lessons.length}
                </span>
                
                <button
                  onClick={() => handleStartExam(activeCourse.id)}
                  disabled={courseProgressMap[activeCourse.id]?.completedLessons.length !== activeCourse.lessons.length}
                  className="py-2 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black rounded-xl shadow-md shadow-emerald-400/10 transition-all flex items-center gap-1 cursor-pointer"
                >
                  Final Exam
                  <Trophy className="h-4 w-4 shrink-0 text-amber-200" />
                </button>
              </div>
            </div>

            {/* Split Course Panel view */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[480px]">
              
              {/* Left Column - Lesson Cards list */}
              <div className="lg:col-span-4 bg-slate-50/40 p-4 rounded-2xl border border-slate-100 space-y-2.5 h-[500px] overflow-y-auto">
                <span className="text-xs font-black text-slate-450 uppercase tracking-widest pl-1 block mb-2">Lessons list</span>
                {activeCourse.lessons.map((lesson, idx) => {
                  const isCompleted = courseProgressMap[activeCourse.id]?.completedLessons.includes(lesson.id) || false;
                  const isActive = activeLessonId === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`w-full text-left p-3.5 rounded-xl text-xs transition-all flex items-start gap-3 border ${
                        isActive 
                          ? 'bg-emerald-50 text-emerald-950 border-emerald-300 font-extrabold shadow-sm'
                          : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-100 font-semibold'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg shrink-0 ${
                        isCompleted 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-slate-100 text-slate-400'
                      }`}>
                        {isCompleted ? <Check className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 uppercase font-black">Module {idx + 1} ({lesson.xp} XP)</span>
                        <h4 className={`text-slate-900 leading-snug ${isActive ? 'font-black' : 'font-bold'}`}>{lesson.title}</h4>
                        <p className="text-[10px] text-slate-400 font-medium truncate max-w-[200px] sm:max-w-[280px]">{lesson.summary}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column - Reading and Visual media deck */}
              <div className="lg:col-span-8 bg-white border border-slate-100 p-5 rounded-2xl space-y-4 h-[500px] overflow-y-auto relative flex flex-col justify-between">
                
                {activeLesson ? (
                  <div className="space-y-4">
                    {/* Media representation */}
                    <div className="p-4 bg-slate-950 text-slate-100 rounded-2xl relative overflow-hidden flex flex-col justify-between aspect-video max-h-[220px] sm:max-h-[260px] border border-slate-900 shadow-inner">
                      <div className="absolute inset-0 bg-radial-gradient from-emerald-500/10 via-transparent to-transparent pointer-events-none"></div>
                      <div className="flex justify-between items-center relative z-10">
                        <span className="text-[10px] bg-emerald-500 text-white font-extrabold tracking-widest uppercase px-2 py-0.5 rounded">
                          Simulated Video Lecture
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 bg-slate-900/60 px-2 py-0.5 rounded">
                          <Clock className="h-3 w-3" />
                          0:{videoElapsedTime < 10 ? `0${videoElapsedTime}` : videoElapsedTime} / 0:25
                        </span>
                      </div>

                      {/* Floating status icon */}
                      <div className="flex flex-col items-center justify-center relative z-10 py-3">
                        <button
                          onClick={() => setIsPlayingVideo(!isPlayingVideo)}
                          className="p-3 bg-emerald-500 hover:bg-emerald-600 rounded-full text-white shadow-lg shadow-emerald-500/20 active:scale-95 transition-all text-center flex items-center justify-center shrink-0"
                        >
                          {isPlayingVideo ? <Pause className="h-5 w-5 fill-white" /> : <Play className="h-5 w-5 fill-white ml-0.5" />}
                        </button>
                        <p className="text-[10px] text-emerald-300 font-black tracking-widest mt-2 animate-pulse">
                          {isPlayingVideo ? 'STREAMING LECTURE METRICS...' : 'LECTURE PAUSED. CLICK PLAY TO CONSUME'}
                        </p>
                      </div>

                      {/* Video timeline tracker deck */}
                      <div className="space-y-1 relative z-10">
                        <div className="w-full bg-slate-850 h-1.5 rounded-full overflow-hidden">
                          <motion.div 
                            className="bg-emerald-500 h-full"
                            style={{ width: `${videoProgress}%` }}
                          ></motion.div>
                        </div>
                        <p className="text-[9px] text-slate-400 font-semibold flex justify-between">
                          <span>Silicon semiconductor photovoltaic alignment</span>
                          <span>{videoProgress}% Ready</span>
                        </p>
                      </div>
                    </div>

                    {/* Lesson Core Text */}
                    <div className="space-y-2 border-t pt-4">
                      <h3 className="text-base sm:text-lg font-black text-slate-900">{activeLesson.title}</h3>
                      <MarkdownRenderer content={activeLesson.content} />
                    </div>

                    {/* Complete lesson button */}
                    <div className="pt-6 border-t flex justify-end">
                      <button
                        onClick={() => handleMarkLessonComplete(activeCourse.id, activeLesson.id, activeLesson.xp)}
                        disabled={courseProgressMap[activeCourse.id]?.completedLessons.includes(activeLesson.id)}
                        className={`py-3 px-6 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                          courseProgressMap[activeCourse.id]?.completedLessons.includes(activeLesson.id)
                            ? 'bg-slate-100 text-slate-400 border border-slate-200/50 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-100'
                        }`}
                      >
                        <CheckCircle className="h-4.5 w-4.5 shrink-0" />
                        {courseProgressMap[activeCourse.id]?.completedLessons.includes(activeLesson.id)
                          ? 'Lesson Completed'
                          : 'Mark Lesson as Complete & Earn XP'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-center items-center text-center p-6 text-slate-400 space-y-2">
                    <BookOpen className="h-10 w-10 text-slate-255 animate-bounce" />
                    <p className="font-bold text-slate-700">Select a lesson slides block in the sidebar</p>
                    <p className="text-[10px] text-slate-400 max-w-xs">Read modules, complete interactive media lectures and unlock theoretical examination assessments!</p>
                  </div>
                )}

              </div>

            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* ACTIVE EXAM / SECTOR ASSESSMENT MODAL SCREEN */}
      <AnimatePresence>
        {activeQuizCourseId && activeQuizCourse && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col justify-between border-2 border-emerald-500"
            >
              {/* Header */}
              <div className="flex justify-between items-center bg-slate-900 p-5 text-white">
                <div className="flex items-center gap-3">
                  <Award className="h-6 w-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-[9px] uppercase tracking-widest text-emerald-300 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Theoretical Exam Assessments
                    </span>
                    <h3 className="text-sm sm:text-base font-black mt-0.5">{activeQuizCourse.title}</h3>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right shrink-0 hidden sm:block">
                    <p className="text-[10px] text-slate-400">Total Reward</p>
                    <p className="text-xs font-black text-amber-300">+{activeQuizCourse.xpReward} EcoPoints</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700 text-xs text-mono text-emerald-300">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>{Math.floor(timeElapsed / 60)}m {timeElapsed % 60}s</span>
                  </div>
                </div>
              </div>

              {/* Assessment checklist layout */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                <p className="text-xs text-slate-500 leading-normal font-medium bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  To secure your certified academic diploma register, you must answer all theoretic questionnaires perfectly with an exact <strong>100% standing score</strong>! Take your time to review.
                </p>

                <div className="space-y-6">
                  {activeQuizCourse.quizQuestions.map((question, qIdx) => {
                    const isSelected = quizAnswers[qIdx] !== undefined;
                    const isCorrect = quizAnswers[qIdx] === question.correctIndex;
                    return (
                      <div key={question.id} className="p-4.5 bg-slate-50 border border-slate-100 rounded-2xl space-y-3.5">
                        <div className="flex items-start gap-2">
                          <span className="bg-slate-900 text-white text-[10px] font-black w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5">
                            Q{qIdx + 1}
                          </span>
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                            {question.question}
                          </h4>
                        </div>

                        {/* Options Stack */}
                        <div className="space-y-2 pl-7">
                          {question.options.map((opt, optIdx) => {
                            const isChosenOption = quizAnswers[qIdx] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                disabled={quizSubmitted}
                                onClick={() => handleSelectQuizOption(qIdx, optIdx)}
                                className={`w-full text-left p-3 rounded-xl text-xs font-semibold transition-all duration-150 border cursor-pointer ${
                                  quizSubmitted
                                    ? optIdx === question.correctIndex
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-extrabold'
                                      : isChosenOption
                                        ? 'bg-rose-50 border-rose-300 text-rose-950 font-semibold'
                                        : 'bg-white border-slate-100 text-slate-400'
                                    : isChosenOption
                                      ? 'bg-emerald-500/10 border-2 border-emerald-500 text-emerald-900 font-extrabold'
                                      : 'bg-white border-slate-150 text-slate-650 hover:bg-slate-50'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {/* Detailed Pedagogic feedback explanation */}
                        {quizSubmitted && (
                          <div className={`p-4 rounded-xl border text-[11px] sm:text-xs leading-relaxed font-medium transition-all ${
                            isCorrect 
                              ? 'bg-emerald-50/70 border-emerald-100 text-emerald-900' 
                              : 'bg-amber-50/70 border-amber-100 text-amber-900'
                          }`}>
                            <div className="flex items-center gap-1.5 font-extrabold mb-1.5 uppercase tracking-wide text-[10px]">
                              {isCorrect ? '✓ Assessment Checked' : '⚠ Discrepancy Identified'}
                            </div>
                            <p>{question.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Assessment control triggers */}
              <div className="p-5 bg-slate-50 border-t border-slate-150 flex justify-between items-center">
                <button
                  onClick={() => setActiveQuizCourseId(null)}
                  className="py-2.5 px-5 hover:bg-slate-200 border rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Exit Exam
                </button>

                {!quizSubmitted ? (
                  <button
                    onClick={handleVerifyAnswers}
                    disabled={quizAnswers.length < activeQuizCourse.quizQuestions.length || quizAnswers.includes(undefined as any)}
                    className="py-2.5 px-6 bg-emerald-500 hover:bg-emerald-600 border border-emerald-400 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-500/10 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    Submit Assessment Solutions
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex gap-2">
                    {scorePercent === 100 ? (
                      <span className="py-2 px-4 bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black rounded-lg uppercase tracking-wide flex items-center gap-1">
                        🏆 Aced Assessment 100%!
                      </span>
                    ) : (
                      <button
                        onClick={() => handleStartExam(activeQuizCourse.id)}
                        className="py-1.5 px-3 bg-white hover:bg-slate-50 text-slate-700 font-extrabold border border-slate-200 rounded-xl text-xs transition-colors flex items-center gap-1"
                      >
                        <RefreshCw className="h-4.5 w-4.5 text-slate-400" />
                        Try again for 100%
                      </button>
                    )}
                    <button
                      onClick={() => setActiveQuizCourseId(null)}
                      className="py-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs"
                    >
                      Close Assessment
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MIDDLE CONTAINER: MINI COURSES GRID & ACADEMICS DIPLOMAS WALLET */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Course listing board column */}
        <div className="lg:col-span-8 space-y-6">
          
          <div className="bg-white p-6 rounded-3xl border border-slate-150 shadow-sm space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                <Sparkles className="h-5.5 w-5.5 text-emerald-500 animate-pulse" />
                Sustainability Mini Courses
              </h3>
              <p className="text-xs text-slate-400 mt-1">Acquire climate physics and green metrics. Score 100% on accompanying exam quizzes to unlock certified badges!</p>
            </div>

            {/* Courses items array map */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5 pt-2">
              {SUSTAINABILITY_COURSES.map((course) => {
                const progressState = courseProgressMap[course.id] || { completedLessons: [], quizCompleted: false, score: 0 };
                const lessonsCount = course.lessons.length;
                const completedCount = progressState.completedLessons.length;
                const percent = Math.round((completedCount / lessonsCount) * 100);
                const isCertified = progressState.quizCompleted;

                return (
                  <div 
                    key={course.id} 
                    className="group bg-white border border-slate-150 p-4.5 rounded-2xl flex flex-col justify-between hover:border-emerald-300 hover:shadow-md transition-all duration-300"
                  >
                    <div className="space-y-3.5">
                      {/* Image header */}
                      <div className="h-32 rounded-xl overflow-hidden relative border border-slate-100 shadow-inner shrink-0">
                        <img 
                          src={course.thumbnail} 
                          alt={course.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"></div>
                        
                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                          <span className="text-[9px] font-black uppercase tracking-wide px-2 py-0.5 rounded bg-slate-900/80 text-white border border-slate-55/20">
                            {course.difficulty}
                          </span>
                        </div>

                        <div className="absolute top-2.5 right-2.5">
                          <span className="text-[10px] font-bold text-slate-200 bg-emerald-950/80 border border-emerald-500/20 px-2 py-0.5 rounded">
                            {course.duration}
                          </span>
                        </div>

                        <div className="absolute bottom-2 left-2.5">
                          <span className="text-[9px] text-emerald-300 uppercase tracking-widest font-extrabold bg-emerald-950/90 border border-emerald-500/20 px-2 py-0.5 rounded">
                            {course.category}
                          </span>
                        </div>
                      </div>

                      {/* Course Body */}
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                            {course.title}
                          </h4>
                          {isCertified && (
                            <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 rounded uppercase tracking-wider">
                              Aced 100%
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] sm:text-xs text-slate-500 font-medium leading-normal">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    {/* Progress tracking bar */}
                    <div className="space-y-3 pt-4 border-t border-slate-100 mt-4">
                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-bold">
                          <span className="text-slate-450 uppercase font-black">Progression</span>
                          <span className="text-slate-700">{completedCount} / {lessonsCount} Modules ({percent}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${percent}%` }}></div>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-between items-center">
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[9px] font-black text-amber-600 bg-amber-50 border border-amber-200/50 px-2 py-0.5 rounded uppercase font-mono">
                            +{course.xpReward} XP
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            setActiveCourseId(course.id);
                            // Auto open first lesson if not already chosen, or resume
                            const resumedLesson = progressState.completedLessons.length > 0 
                              ? course.lessons.find(l => !progressState.completedLessons.includes(l.id))?.id || course.lessons[0].id
                              : course.lessons[0]?.id;
                            setActiveLessonId(resumedLesson);
                          }}
                          className="py-1.5 px-3.5 bg-slate-900 hover:bg-emerald-600 hover:text-white text-slate-200 flex items-center gap-1 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer"
                        >
                          {completedCount > 0 ? 'Resume Course' : 'Start Learning'}
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
        </div>

        {/* Academics degrees portfolio wallet */}
        <div className="lg:col-span-4 space-y-6">
          
          <div className="bg-white p-6 rounded-3xl border border-slate-150 shadow-sm space-y-4 flex flex-col justify-between min-h-[380px]">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500 animate-pulse" />
                <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-950">Your Academics</h3>
              </div>
              <p className="text-xs text-slate-450 font-medium">Verify your registered environmental assessment degrees</p>
            </div>

            {/* Render dynamically earned certificates */}
            {unlockedCertificates.length > 0 ? (
              <div className="space-y-3.5 my-5 max-h-[300px] overflow-y-auto pr-1">
                {unlockedCertificates.map(cert => (
                  <div 
                    key={cert.id}
                    onClick={() => setSelectedCertificate(cert)}
                    className="p-3.5 bg-gradient-to-br from-amber-500/15 via-transparent to-transparent border border-amber-300 border-dashed rounded-2xl cursor-pointer hover:bg-amber-50/50 transition-all flex items-start gap-3 relative overflow-hidden group shadow-sm hover:border-amber-400"
                  >
                    <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 text-amber-500/10 text-3xl font-black font-mono">📜</div>
                    <Star className="h-5 w-5 text-amber-500 shrink-0 mt-0.5 fill-amber-500" />
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-800 shrink-0 group-hover:text-amber-900 transition-colors">
                        {cert.courseTitle}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-medium">Recipient: {cert.recipientName}</p>
                      <p className="text-[9px] text-amber-700 font-extrabold uppercase tracking-wide">{cert.certificateId}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400 p-5 border border-dashed border-slate-200 rounded-2xl my-5 flex flex-col items-center gap-2.5">
                <AlertCircle className="h-6 w-6 text-slate-355 stroke-[1.5]" />
                <p className="font-extrabold text-slate-700">No graduation degrees unlocked yet.</p>
                <p className="text-[10px] text-slate-400 max-w-xs leading-normal">Solve assessments of mini sustainability courses with standard perfect 100% scores to obtain an industrial climate certificate.</p>
              </div>
            )}

            <div className="space-y-2.5 pt-4 border-t">
              <button
                disabled={unlockedCertificates.length === 0}
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex justify-center items-center gap-2"
                onClick={exportCertificateCSVList}
              >
                <Download className="h-4.5 w-4.5" />
                Export Certificates Registry (CSV)
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* DETAILED EDUCATIONAL READING HUB SECTION */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-150 shadow-sm space-y-6">
        
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 border-b pb-4">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-emerald-500" />
              Climate Knowledge Hub
            </h3>
            <p className="text-xs text-slate-450 font-medium leading-relaxed">
              Dynamically index literature, bookmark favorites, and audit environmental action grids.
            </p>
          </div>

          {/* Search Box inputs */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-3 text-slate-400 h-4.5 w-4.5" />
            <input
              type="text"
              placeholder="Search guides, news, and tips..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 rounded-xl text-xs font-semibold shadow-inner focus:outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'all', title: 'All Feeds' },
              { id: 'trending', title: '🔥 Trending Articles' },
              { id: 'recommended', title: '✨ Recommended' },
              { id: 'bookmarked', title: '🔖 Saved Bookmarks' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveArticlesTab(tab.id as any)}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold tracking-wide transition-all ${
                  activeArticlesTab === tab.id
                    ? 'bg-white text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                }`}
              >
                {tab.title}
              </button>
            ))}
          </div>

          {/* Category selection */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Sector:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="All">All Categories</option>
              <option value="Home Energy">Home Energy</option>
              <option value="Sustainable Food">Sustainable Food</option>
              <option value="Clean Transit">Clean Transit</option>
              <option value="Waste Reduction">Waste Reduction</option>
              <option value="Lifestyle">Lifestyle</option>
            </select>
          </div>
        </div>

        {/* Reading cards grid */}
        {filteredArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredArticles.map((article: EducationalArticle) => {
              const isBookmarked = bookmarkedIds.includes(article.id);
              const hasLiked = likedArticleIds.includes(article.id);
              
              return (
                <div 
                  key={article.id} 
                  className="bg-white border p-4.5 rounded-2xl hover:shadow-lg transition-all flex flex-col justify-between border-slate-150 shadow-sm hover:border-slate-300"
                >
                  <div className="space-y-3.5">
                    {/* Visual Thumb */}
                    <div className="h-36 rounded-xl overflow-hidden relative border shadow-inner">
                      <img 
                        src={article.image} 
                        alt={article.title} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {article.trending && (
                        <span className="absolute top-2.5 left-2.5 bg-rose-600 border border-rose-500/10 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                          Trending
                        </span>
                      )}
                      {article.recommended && (
                        <span className="absolute top-2.5 right-2.5 bg-emerald-500 border border-emerald-400 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                          AI Recommended
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] text-emerald-800 font-extrabold uppercase tracking-wide">
                        <span>{article.category}</span>
                        <span className="font-semibold text-slate-400">{article.readTime}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 leading-snug group-hover:text-emerald-700">
                        {article.title}
                      </h4>
                      <p className="text-[11px] text-slate-550 leading-snug font-medium">
                        {article.summary}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center mt-4">
                    <button
                      onClick={() => setReadingArticle(article)}
                      className="text-xs font-black text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5 cursor-pointer"
                    >
                      Read full article
                      <ChevronRight className="h-4 w-4" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleLikeArticle(article.id)}
                        className={`p-1.5 rounded-lg transition-colors border cursor-pointer ${
                          hasLiked 
                            ? 'bg-rose-50 border-rose-355 text-rose-600' 
                            : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-slate-650'
                        }`}
                        title="Like this article"
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => handleToggleBookmark(article)}
                        className={`p-1.5 rounded-lg transition-all border cursor-pointer ${
                          isBookmarked 
                            ? 'bg-amber-50 border-amber-355 text-amber-600' 
                            : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-slate-650'
                        }`}
                        title={isBookmarked ? "Bookmarked" : "Save article bookmark"}
                      >
                        <Bookmark className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-20 text-center text-slate-400 border rounded-2xl flex flex-col items-center justify-center gap-2">
            <Search className="h-8 w-8 text-slate-300" />
            <p className="font-extrabold text-slate-700">No matching research articles discovered</p>
            <p className="text-[10px] text-slate-400 max-w-sm">Adjust search keywords or choose other academic disciplines from the selectors above.</p>
          </div>
        )}

      </div>

      {/* FULL SCREEN DIPLOMA POPUP OVERLAY */}
      <AnimatePresence>
        {selectedCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white p-1 sm:p-5 rounded-3xl max-w-2xl w-full border-4 border-double border-amber-500 shadow-2xl relative flex flex-col justify-between"
              id="diploma-screen"
            >
              
              {/* Gold seal */}
              <div className="absolute top-4 right-4 text-xs font-black uppercase text-amber-500 tracking-widest border-2 border-amber-500 p-2 rounded-full rotate-12 z-10 select-none animate-pulse">
                🏅 Gold Standard
              </div>

              {/* Certificate layout */}
              <div className="border border-slate-150 p-6 sm:p-10 rounded-2xl text-center space-y-6 bg-amber-50/15 relative">
                
                {/* Visual borders */}
                <div className="absolute inset-4 border border-amber-300 pointer-events-none opacity-40"></div>

                <Award className="h-14 w-14 text-amber-500 mx-auto fill-amber-350/25 animate-bounce" />

                <div className="space-y-1 relative z-10">
                  <h3 className="font-serif text-slate-900 font-extrabold text-lg sm:text-2xl uppercase tracking-wider">
                    Educational Graduate Certificate
                  </h3>
                  <p className="text-[10px] text-amber-800 uppercase tracking-widest font-black">
                    Granted by the EcoTrack AI Academy Guild
                  </p>
                </div>

                <div className="space-y-2 relative z-10 pt-4">
                  <p className="text-xs text-slate-550 italic font-medium">This document certifies that standard of excellence is awarded to</p>
                  <p className="text-base sm:text-lg font-black text-slate-900 tracking-wide underline decoration-amber-500 decoration-2">
                    {selectedCertificate.recipientName}
                  </p>
                </div>

                <div className="space-y-2 relative z-10 pt-4 max-w-md mx-auto">
                  <p className="text-xs text-slate-550 font-medium">For demonstrating outstanding climate physics capability and high marks on assessing</p>
                  <p className="text-sm font-black text-slate-950">
                    {selectedCertificate.courseTitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-6 text-[10px] sm:text-xs font-bold text-slate-500 relative z-10 max-w-sm mx-auto">
                  <div className="text-center">
                    <p className="text-slate-400">Assessed standing</p>
                    <p className="text-slate-900 font-extrabold">{selectedCertificate.score}% Correct</p>
                  </div>
                  <div className="text-center">
                    <p className="text-slate-400">Date of graduation</p>
                    <p className="text-slate-900 font-extrabold">{selectedCertificate.issuedAt}</p>
                  </div>
                </div>

                <div className="text-[9px] text-slate-400 border-t border-dashed border-slate-200 pt-4">
                  <span className="block font-medium">Academic Audit Key:</span>
                  <span className="font-mono text-amber-700 tracking-widest">{selectedCertificate.certificateId}</span>
                </div>
              </div>

              {/* Action commands */}
              <div className="p-3 bg-slate-50 border-t flex justify-end gap-2 rounded-b-3xl">
                <button
                  onClick={handlePrintCertificate}
                  className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </button>
                <button
                  onClick={() => setSelectedCertificate(null)}
                  className="py-2 px-4 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                >
                  Close Portfolio
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL DISCOVERY AI PATH MODAL PANEL */}
      <AnimatePresence>
        {showAiPathModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col justify-between border-2 border-emerald-500"
            >
              <div className="bg-slate-900 p-5 text-white flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-5.5 w-5.5 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-emerald-300 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Carbon Analytics AI Advisor
                    </span>
                    <h3 className="text-sm sm:text-base font-black mt-0.5">Your Suggested Sustainability Path</h3>
                  </div>
                </div>
              </div>

              {/* Path Content container */}
              <div className="p-6 overflow-y-auto flex-1 space-y-4">
                {isAnalyzing ? (
                  <div className="py-20 flex flex-col items-center justify-center space-y-4 text-center">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full border-4 border-slate-100 border-t-emerald-500 animate-spin"></div>
                      <Sparkle className="h-5 w-5 text-amber-500 absolute top-3.5 left-3.5 animate-pulse" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-black text-slate-900">AI modeling your carbon footprint variables...</p>
                      <p className="text-[10px] text-slate-450 font-medium leading-relaxed mt-1">Comparing household metrics, transit schedules, compost ratios and target offsets.</p>
                    </div>
                  </div>
                ) : (
                  <div className="prose max-w-none text-xs sm:text-sm text-slate-700 bg-emerald-50/30 p-5 rounded-2xl border border-emerald-100/55 leading-relaxed font-medium">
                    {aiPathResult ? (
                      <MarkdownRenderer content={aiPathResult} />
                    ) : (
                      <p className="text-center text-slate-400 text-xs">Error generating roadmap results. Try again later.</p>
                    )}
                  </div>
                )}
              </div>

              {/* Close triggers */}
              <div className="p-4 bg-slate-50 border-t flex justify-end">
                <button
                  onClick={() => setShowAiPathModal(false)}
                  className="py-2 px-5 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-xs font-black cursor-pointer"
                >
                  Agree & Save Plan
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL IMMERSIVE ARTICLE VIEW MODAL */}
      <AnimatePresence>
        {readingArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.94 }}
              className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col justify-between border border-slate-150"
            >
              {/* Header with cover */}
              <div className="h-44 relative shrink-0 border-b border-slate-100">
                <img 
                  src={readingArticle.image} 
                  alt={readingArticle.title} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                
                <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                  <span className="text-[10px] text-emerald-300 font-black uppercase tracking-widest block">{readingArticle.category} // {readingArticle.readTime}</span>
                  <h3 className="text-sm sm:text-base font-black leading-snug">{readingArticle.title}</h3>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-3.5 leading-relaxed text-xs sm:text-sm text-slate-650 font-medium">
                <p className="text-slate-950 font-bold border-l-4 border-emerald-500 pl-3 italic bg-slate-50 p-3 rounded-r-xl">
                  {readingArticle.summary}
                </p>
                <div className="h-2"></div>
                <p className="text-justify text-slate-700 whitespace-pre-wrap">{readingArticle.content}</p>
              </div>

              {/* Controls */}
              <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-between items-center rounded-b-3xl">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      handleToggleBookmark(readingArticle);
                    }}
                    className={`py-1.5 px-3.5 border rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                      bookmarkedIds.includes(readingArticle.id)
                        ? 'bg-amber-100 border-amber-300 text-amber-800 font-extrabold'
                        : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <Bookmark className="h-4 w-4 shrink-0 fill-current" />
                    {bookmarkedIds.includes(readingArticle.id) ? 'Bookmarked' : 'Save bookmark'}
                  </button>
                </div>

                <button
                  onClick={() => setReadingArticle(null)}
                  className="py-1.5 px-4 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Finish Reading
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
