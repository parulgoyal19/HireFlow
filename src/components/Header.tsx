import React, { useEffect } from 'react';
import { Briefcase, Sun, Cpu, LogOut, Sparkles, MessageSquare, Clock } from 'lucide-react';

interface HeaderProps {
  currentScreen: string;
  setCurrentScreen: (screen: string) => void;
  user: { name: string; email: string } | null;
  onSignOut: () => void;
  onSignInTrigger: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  currentScreen, 
  setCurrentScreen,
  user,
  onSignOut,
  onSignInTrigger
}) => {

  useEffect(() => {
    // Force a warm, clean light theme for the UI
    document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }, []);

  const navItems = [
    { id: 'landing', label: 'Home', icon: Sun },
    { id: 'dashboard', label: 'Dashboard', icon: Briefcase },
    { id: 'analyzer', label: 'ATS Analyzer', icon: Cpu },
    { id: 'interview', label: 'Interview Prep', icon: MessageSquare },
    { id: 'history', label: 'History', icon: Clock },
  ];

  const getInitials = (fullName: string) => {
    if (!fullName) return 'U';
    const parts = fullName.split(' ');
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return fullName.charAt(0).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full px-6 py-5 transition-all duration-300 bg-[#DDD0C8] border-b border-[#1A1A1A]/10">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => setCurrentScreen('landing')}
        >
          <Sparkles className="w-5 h-5 text-[#1A1A1A]" />
          <div className="flex flex-col text-left">
            <span className="font-black text-lg text-[#1A1A1A] tracking-wider font-serif uppercase">
              HireFlow
            </span>
            <span className="text-[8px] font-mono font-black tracking-widest text-[#1A1A1A] uppercase -mt-1 opacity-90">
              Resume Intelligence
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="hidden md:flex items-center gap-8">
          {navItems.map((item) => {
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentScreen(item.id)}
                className={`text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  isActive 
                    ? 'text-[#1A1A1A] border-b-2 border-[#1A1A1A] pb-0.5' 
                    : 'text-[#1A1A1A]/85 hover:text-[#1A1A1A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Mobile Navigation Toggle */}
          <div className="flex md:hidden items-center gap-1.5">
            <button 
              onClick={() => setCurrentScreen('dashboard')} 
              className={`p-1.5 px-2 text-[10px] uppercase font-bold tracking-wider transition-all duration-200 cursor-pointer ${currentScreen === 'dashboard' ? 'text-[#1A1A1A] border-b border-[#1A1A1A]' : 'text-[#1A1A1A]/60 hover:text-[#1A1A1A]'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setCurrentScreen('analyzer')} 
              className={`p-1.5 px-2 text-[10px] uppercase font-bold tracking-wider transition-all duration-200 cursor-pointer ${currentScreen === 'analyzer' ? 'text-[#1A1A1A] border-b border-[#1A1A1A]' : 'text-[#1A1A1A]/60 hover:text-[#1A1A1A]'}`}
            >
              Analyzer
            </button>
            <button 
              onClick={() => setCurrentScreen('interview')} 
              className={`p-1.5 px-2 text-[10px] uppercase font-bold tracking-wider transition-all duration-200 cursor-pointer ${currentScreen === 'interview' ? 'text-[#1A1A1A] border-b border-[#1A1A1A]' : 'text-[#1A1A1A]/60 hover:text-[#1A1A1A]'}`}
            >
              Interview
            </button>
            <button 
              onClick={() => setCurrentScreen('history')} 
              className={`p-1.5 px-2 text-[10px] uppercase font-bold tracking-wider transition-all duration-200 cursor-pointer ${currentScreen === 'history' ? 'text-[#1A1A1A] border-b border-[#1A1A1A]' : 'text-[#1A1A1A]/60 hover:text-[#1A1A1A]'}`}
            >
              History
            </button>
          </div>

          {/* Auth Display Area */}
          {user ? (
            <div className="flex items-center gap-2">
              <div 
                className="w-8 h-8 rounded-full bg-[#1A1A1A] text-white font-extrabold flex items-center justify-center text-xs shadow-sm"
                title={`${user.name} (${user.email})`}
              >
                {getInitials(user.name)}
              </div>

              <button
                onClick={onSignOut}
                className="p-2 text-[#1A1A1A]/70 hover:text-rose-600 rounded-full transition-colors cursor-pointer border border-[#1A1A1A]/10 hover:border-[#1A1A1A]/30"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={onSignInTrigger}
                className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/70 hover:text-[#1A1A1A] transition-colors cursor-pointer"
              >
                Sign In
              </button>
              
              <button
                onClick={() => setCurrentScreen('builder')}
                className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#1A1A1A] hover:bg-[#333333] rounded-full transition-all duration-300 cursor-pointer shadow-sm"
              >
                Build Now
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
