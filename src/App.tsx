import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { ATSAnalyzer } from './components/ATSAnalyzer';
import { Auth } from './components/Auth';
import { InterviewPrep } from './components/InterviewPrep';
import { HistoryView } from './components/HistoryView';
import { CareerCopilot } from './components/CareerCopilot';
import type { Resume, JobApplication, ATSHistoryItem, InterviewHistoryItem, CopilotContext } from './types';
import { mockResumes, mockApplications } from './mockData';
import { auth, onAuthStateChanged, signOut as firebaseSignOut, db, doc, setDoc, getDoc } from './firebase';

function App() {
  const [currentScreen, setCurrentScreen] = useState<string>('landing');
  
  // Auth state
  const [user, setUser] = useState<{ uid?: string; name: string; email: string } | null>(() => {
    const saved = localStorage.getItem('hireflow_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');

  // Resumes list state
  const [resumes, setResumes] = useState<Resume[]>(() => {
    const saved = localStorage.getItem('hireflow_resumes');
    return saved ? JSON.parse(saved) : mockResumes;
  });

  // Applications tracking state
  const [applications, setApplications] = useState<JobApplication[]>(() => {
    const saved = localStorage.getItem('hireflow_applications');
    return saved ? JSON.parse(saved) : mockApplications;
  });

  const [activeResumeId, setActiveResumeId] = useState<string>('');

  // History tracking state
  const [historyAts, setHistoryAts] = useState<ATSHistoryItem[]>(() => {
    const saved = localStorage.getItem('hireflow_history_ats');
    return saved ? JSON.parse(saved) : [];
  });

  const [historyInterview, setHistoryInterview] = useState<InterviewHistoryItem[]>(() => {
    const saved = localStorage.getItem('hireflow_history_interview');
    return saved ? JSON.parse(saved) : [];
  });

  // Observe Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const u = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        };
        setUser(u);
        localStorage.setItem('hireflow_user', JSON.stringify(u));

        // Fetch cloud user document from Firestore
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.resumes) setResumes(data.resumes);
            if (data.applications) setApplications(data.applications);
            if (data.historyAts) setHistoryAts(data.historyAts);
            if (data.historyInterview) setHistoryInterview(data.historyInterview);
          }
        } catch (e) {
          console.warn('Firestore fetch notice:', e);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync to Cloud Firestore & local storage
  const syncUserData = async (
    updatedResumes = resumes,
    updatedApps = applications,
    updatedAts = historyAts,
    updatedInterview = historyInterview
  ) => {
    localStorage.setItem('hireflow_resumes', JSON.stringify(updatedResumes));
    localStorage.setItem('hireflow_applications', JSON.stringify(updatedApps));
    localStorage.setItem('hireflow_history_ats', JSON.stringify(updatedAts));
    localStorage.setItem('hireflow_history_interview', JSON.stringify(updatedInterview));

    if (user?.uid) {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          name: user.name,
          resumes: updatedResumes,
          applications: updatedApps,
          historyAts: updatedAts,
          historyInterview: updatedInterview,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (e) {
        console.warn('Cloud sync note:', e);
      }
    }
  };

  useEffect(() => {
    localStorage.setItem('hireflow_resumes', JSON.stringify(resumes));
  }, [resumes]);

  useEffect(() => {
    localStorage.setItem('hireflow_applications', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem('hireflow_history_ats', JSON.stringify(historyAts));
  }, [historyAts]);

  useEffect(() => {
    localStorage.setItem('hireflow_history_interview', JSON.stringify(historyInterview));
  }, [historyInterview]);

  const handleAddAtsHistory = (resumeName: string, targetRole: string, score: number) => {
    const newItem: ATSHistoryItem = {
      id: `ats-${Date.now()}`,
      resumeName,
      targetRole,
      score,
      date: new Date().toISOString().split('T')[0]
    };
    const updated = [newItem, ...historyAts];
    setHistoryAts(updated);
    syncUserData(resumes, applications, updated, historyInterview);
  };

  const handleAddInterviewHistory = (resumeName: string, jobTitle: string, category: string, score: number) => {
    const newItem: InterviewHistoryItem = {
      id: `int-${Date.now()}`,
      resumeName,
      jobTitle,
      category,
      score,
      date: new Date().toISOString().split('T')[0]
    };
    const updated = [newItem, ...historyInterview];
    setHistoryInterview(updated);
    syncUserData(resumes, applications, historyAts, updated);
  };

  const handleClearHistory = (type: 'ats' | 'interview') => {
    if (type === 'ats') {
      setHistoryAts([]);
      syncUserData(resumes, applications, [], historyInterview);
    } else {
      setHistoryInterview([]);
      syncUserData(resumes, applications, historyAts, []);
    }
  };

  // Protected navigation handler
  const navigateToScreen = (screen: string, initialMode: 'login' | 'signup' = 'login') => {
    if (!user && screen !== 'landing' && screen !== 'auth') {
      setAuthInitialMode(initialMode);
      setCurrentScreen('auth');
    } else {
      setCurrentScreen(screen);
    }
  };

  // Auth actions
  const handleAuthSuccess = (authenticatedUser: { uid?: string; name: string; email: string }) => {
    setUser(authenticatedUser);
    localStorage.setItem('hireflow_user', JSON.stringify(authenticatedUser));
    setCurrentScreen('dashboard');
  };

  const handleSignOut = () => {
    firebaseSignOut(auth).catch(() => {});
    setUser(null);
    localStorage.removeItem('hireflow_user');
    setActiveResumeId('');
    setCurrentScreen('landing');
  };

  // Actions for Resumes
  const handleSelectResume = (id: string) => {
    setActiveResumeId(id);
    setCurrentScreen('analyzer');
  };

  const handleAddResume = (newResume: Resume) => {
    const existingIndex = resumes.findIndex(r => r.id === newResume.id || r.title.toLowerCase() === newResume.title.toLowerCase());
    let updated: Resume[];
    if (existingIndex >= 0) {
      updated = [...resumes];
      updated[existingIndex] = { ...newResume, updatedAt: new Date().toISOString().split('T')[0] };
    } else {
      updated = [newResume, ...resumes];
    }
    setResumes(updated);
    setActiveResumeId(newResume.id);
    syncUserData(updated, applications, historyAts, historyInterview);
  };

  const handleDeleteResume = (id: string) => {
    const updatedResumes = resumes.filter(r => r.id !== id);
    const updatedApps = applications.filter(app => app.resumeId !== id);
    setResumes(updatedResumes);
    setApplications(updatedApps);
    if (activeResumeId === id) {
      setActiveResumeId('');
    }
    syncUserData(updatedResumes, updatedApps, historyAts, historyInterview);
  };

  // Actions for Job Applications with Firebase Cloud Sync
  const handleAddApplication = (newApp: Omit<JobApplication, 'id'>) => {
    const app: JobApplication = {
      ...newApp,
      id: `app-${Date.now()}`
    };
    const updated = [app, ...applications];
    setApplications(updated);
    syncUserData(resumes, updated, historyAts, historyInterview);
  };

  const handleUpdateAppStatus = (id: string, status: JobApplication['status']) => {
    const updated = applications.map(app => app.id === id ? { ...app, status } : app);
    setApplications(updated);
    syncUserData(resumes, updated, historyAts, historyInterview);
  };

  const handleDeleteApplication = (id: string) => {
    const updated = applications.filter(app => app.id !== id);
    setApplications(updated);
    syncUserData(resumes, updated, historyAts, historyInterview);
  };

  // Derive dynamic context for the AI Career Assistant
  const latestAtsScan = historyAts[0];
  const latestInterview = historyInterview[0];
  const activeResume = resumes.find(r => r.id === activeResumeId) || resumes[0];

  const copilotContext: CopilotContext = {
    currentScreen,
    targetRole: latestAtsScan?.targetRole || latestInterview?.jobTitle || activeResume?.personalInfo?.jobTitle,
    latestScore: latestAtsScan?.score,
    latestInterviewScore: latestInterview?.score,
    latestInterviewRole: latestInterview?.jobTitle,
    latestInterviewCategory: latestInterview?.category,
    activeApplicationsCount: applications.length,
    resumeText: activeResume 
      ? `Title: ${activeResume.title}\nRole: ${activeResume.personalInfo.jobTitle}\nSummary: ${activeResume.personalInfo.summary}\nSkills: ${activeResume.skills.map(s => s.name).join(', ')}\nExperience: ${activeResume.experience.map(e => `${e.position} at ${e.company}: ${e.description}`).join(' | ')}`
      : undefined
  };

  return (
    <div className="h-screen flex flex-col bg-[#DDD0C8] text-[#1A1A1A] overflow-hidden">
      {/* Sticky Header */}
      <Header 
        currentScreen={currentScreen} 
        setCurrentScreen={(screen) => navigateToScreen(screen, 'login')} 
        user={user}
        onSignOut={handleSignOut}
        onSignInTrigger={() => {
          setAuthInitialMode('login');
          setCurrentScreen('auth');
        }}
      />

      {/* Main content display area */}
      <main className="flex-1 overflow-y-auto">
        {currentScreen === 'landing' && (
          <LandingPage setCurrentScreen={(screen) => navigateToScreen(screen, 'signup')} />
        )}
        
        {currentScreen === 'auth' && (
          <Auth onAuthSuccess={handleAuthSuccess} initialMode={authInitialMode} />
        )}

        {currentScreen === 'dashboard' && (
          <Dashboard
            resumes={resumes}
            applications={applications}
            atsHistory={historyAts}
            interviewHistory={historyInterview}
            onSelectResume={handleSelectResume}
            onDeleteResume={handleDeleteResume}
            onAddApplication={handleAddApplication}
            onUpdateAppStatus={handleUpdateAppStatus}
            onDeleteApplication={handleDeleteApplication}
            onNavigateToAnalyzer={() => setCurrentScreen('analyzer')}
          />
        )}

        {currentScreen === 'analyzer' && (
          <ATSAnalyzer 
            resumes={resumes} 
            selectedResumeId={activeResumeId} 
            onSaveHistory={handleAddAtsHistory}
            onSaveResume={handleAddResume}
          />
        )}

        {currentScreen === 'interview' && (
          <InterviewPrep 
            resumes={resumes} 
            onSaveHistory={handleAddInterviewHistory}
          />
        )}

        {currentScreen === 'history' && (
          <HistoryView
            atsHistory={historyAts}
            interviewHistory={historyInterview}
            onClearHistory={handleClearHistory}
          />
        )}

        {/* Footer inside scroll container */}
        <Footer />
      </main>

      {/* Floating AI Career Assistant (Copilot) */}
      <CareerCopilot context={copilotContext} />
    </div>
  );
}

export default App;
