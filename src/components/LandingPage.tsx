import React from 'react';
import { Sparkles, FileText, Cpu, BarChart3, ArrowRight } from 'lucide-react';

interface LandingPageProps {
  setCurrentScreen: (screen: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ setCurrentScreen }) => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent text-zinc-800">
      {/* Background Glow Blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-zinc-300/10 dark:bg-zinc-300/5 blur-[120px] animate-pulse-glow -z-10"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-zinc-400/5 dark:bg-zinc-400/2 blur-[140px] animate-pulse-glow -z-10"></div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 dark:opacity-20 pointer-events-none -z-20"></div>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 px-6 sm:px-12 max-w-7xl mx-auto flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/40 text-zinc-800 dark:text-zinc-200 text-xs font-bold tracking-wide mb-8 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-black dark:text-white" />
          <span>Every Resume Deserves an Opportunity</span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-none mb-6">
          Create a Resume that{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-black to-zinc-950 dark:from-white dark:to-zinc-100 dark:from-slate-100 dark:to-slate-300">
            Lands the Interview
          </span>
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl text-lg sm:text-xl text-zinc-600 dark:text-zinc-400 font-medium mb-6 leading-relaxed">
          Stop getting filtered out. Build algorithm-proof resumes, optimize keywords in real time, and design executive-grade profiles in minutes.
        </p>

        {/* Catchy Bold Slogan */}
        <p className="text-base sm:text-lg font-black text-black dark:text-zinc-200 tracking-widest uppercase mb-10">
          Analyze. Prepare. Get Hired.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
          <button
            onClick={() => setCurrentScreen('analyzer')}
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-bold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
          >
            Optimize Resume with ATS
            <ArrowRight className="w-5 h-5 ml-2.5 text-white dark:text-zinc-900" />
          </button>
          
          <button
            onClick={() => setCurrentScreen('interview')}
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-bold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 hover:bg-zinc-200 dark:hover:bg-zinc-800/80 rounded-2xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
          >
            Practice Mock Interview
            <Cpu className="w-5 h-5 ml-2.5 text-zinc-700 dark:text-zinc-300" />
          </button>
        </div>

        {/* Interactive UI Mockup Preview */}
        <div className="w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl border border-zinc-200/50 dark:border-zinc-800/50 glass-panel bg-white/40 dark:bg-zinc-900/30 p-4 sm:p-6 mb-20 animate-float">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-zinc-200/50 dark:border-zinc-800/50 pb-4 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-zinc-900 dark:bg-white"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              <span className="w-3 h-3 rounded-full bg-zinc-900 dark:bg-white"></span>
              <span className="text-xs text-zinc-400 font-medium ml-2">HireFlow Workspace - Draft Resume</span>
            </div>
            <div className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 dark:bg-orange-950/40 border border-zinc-200 dark:border-zinc-800/30 dark:border-emerald-800/30 text-[10px] font-bold text-black dark:text-white dark:text-emerald-400 uppercase tracking-wider">
              Score: 92% (ATS Passed)
            </div>
          </div>
          
          {/* Preview Layout */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-left">
            {/* Editor Mock */}
            <div className="md:col-span-5 bg-white/70 dark:bg-black/60 border border-zinc-200/40 dark:border-zinc-800/40 rounded-2xl p-4 flex flex-col gap-4 text-xs">
              <div className="font-bold text-sm text-zinc-800 dark:text-zinc-200 border-b border-zinc-100 dark:border-zinc-800/60 pb-2">
                1. Edit Work History
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-zinc-400 font-semibold uppercase">Job Title</label>
                <div className="p-2.5 rounded-lg bg-zinc-100/50 dark:bg-zinc-900/80 font-medium">Senior Software Engineer</div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-zinc-400 font-semibold uppercase">Company</label>
                <div className="p-2.5 rounded-lg bg-zinc-100/50 dark:bg-zinc-900/80 font-medium">Stripe</div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-zinc-400 font-semibold uppercase">Role Description</label>
                <div className="p-2.5 rounded-lg bg-zinc-100/50 dark:bg-zinc-900/80 font-medium text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  • Led development of a dashboard used by 12M users.<br/>
                  • Optimized API latencies by 24% using Redis.<br/>
                  • Mentored a squad of 4 developers.
                </div>
              </div>
            </div>

            {/* Resume Preview Mock */}
            <div className="md:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 shadow-inner relative flex flex-col gap-4 min-h-[300px]">
              {/* Accent banner */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-zinc-900 dark:bg-white rounded-t-2xl"></div>
              
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-xl font-bold text-black dark:text-white">Alex Morgan</div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400 font-semibold">Senior Software Engineer</div>
                </div>
                <div className="text-[9px] text-zinc-400 text-right">
                  alex.morgan@devmail.com<br/>
                  +1 (555) 019-2834<br/>
                  San Francisco, CA
                </div>
              </div>
              
              <div className="h-[1px] bg-zinc-200 dark:bg-zinc-800"></div>

              <div>
                <div className="text-[10px] font-bold text-black dark:text-white uppercase tracking-wider mb-2">Experience</div>
                <div className="flex flex-col gap-2">
                  <div>
                    <div className="flex justify-between items-baseline">
                      <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">Stripe — Senior Software Engineer</div>
                      <div className="text-[9px] text-zinc-400">2023 - Present</div>
                    </div>
                    <p className="text-[9px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      • Led development of a premium financial dashboard handling over 12M active user queries.<br/>
                      • Optimized caching layers and database queries, boosting response speed by 24%.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-black dark:text-white uppercase tracking-wider mb-2">Technical Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'Redis', 'AWS'].map((tag) => (
                    <span key={tag} className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/60 text-[9px] font-semibold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/50">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto border-t border-zinc-200/50 dark:border-zinc-800/50">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 tracking-tight">Everything You Need to Stand Out</h2>
          <p className="text-zinc-600 dark:text-zinc-400 font-medium">
            Designed for developers, creators, and executives who want a clean, professional application package.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 p-8 rounded-3xl border border-zinc-200/50 hover:scale-105 hover:shadow-md transition-all duration-300 text-left">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center mb-6">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3">Live Split-Screen Builder</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed">
              Watch your resume update in real time as you edit. Change templates, accent colors, and font scales with a single click.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 p-8 rounded-3xl border border-zinc-200/50 hover:scale-105 hover:shadow-md transition-all duration-300 text-left">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3">ATS Matching Analysis</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed">
              Copy-paste job descriptions and let our local matcher score your resume. Instantly highlights critical skills missing from your document.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 p-8 rounded-3xl border border-zinc-200/50 hover:scale-105 hover:shadow-md transition-all duration-300 text-left">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/40 border border-amber-200/30 dark:border-amber-850 text-amber-600 dark:text-amber-450 flex items-center justify-center mb-6">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3">Track Applications</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed">
              Store multiple custom-tailored resumes on your local storage and log job application statuses inside a tidy, visual dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 px-6 max-w-7xl mx-auto border border-zinc-300/80 dark:border-zinc-800 bg-zinc-900/10 dark:bg-zinc-900/60 rounded-3xl mb-20 shadow-sm backdrop-blur-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl sm:text-5xl font-black text-zinc-900 dark:text-white mb-2 tracking-tight">95%</div>
            <p className="text-zinc-800 dark:text-zinc-300 text-xs sm:text-sm font-extrabold uppercase tracking-wider">ATS Pass Rate</p>
          </div>
          <div>
            <div className="text-3xl sm:text-5xl font-black text-zinc-900 dark:text-white mb-2 tracking-tight">2.4x</div>
            <p className="text-zinc-800 dark:text-zinc-300 text-xs sm:text-sm font-extrabold uppercase tracking-wider">More Interviews</p>
          </div>
          <div>
            <div className="text-3xl sm:text-5xl font-black text-zinc-900 dark:text-white mb-2 tracking-tight">100%</div>
            <p className="text-zinc-800 dark:text-zinc-300 text-xs sm:text-sm font-extrabold uppercase tracking-wider">Privacy Guaranteed</p>
          </div>
          <div>
            <div className="text-3xl sm:text-5xl font-black text-zinc-900 dark:text-white mb-2 tracking-tight">&lt; 10m</div>
            <p className="text-zinc-800 dark:text-zinc-300 text-xs sm:text-sm font-extrabold uppercase tracking-wider">Average Build Time</p>
          </div>
        </div>
      </section>

      {/* CTA Bottom Section */}
      <section className="text-center py-20 px-6 max-w-3xl mx-auto">
        <h2 className="text-3xl sm:text-5xl font-extrabold mb-6 tracking-tight text-zinc-900 dark:text-zinc-100">Ready to Land Your Dream Job?</h2>
        <p className="text-zinc-600 dark:text-zinc-400 font-medium mb-10 leading-relaxed text-base sm:text-lg">
          Take control of your applications. Build beautiful, customizable resumes optimized directly for hiring managers and ATS bots.
        </p>
        <button
          onClick={() => setCurrentScreen('analyzer')}
          className="inline-flex items-center justify-center px-8 py-4 text-base font-bold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
        >
          Analyze My Resume Now
          <ArrowRight className="w-5 h-5 ml-2.5 text-white dark:text-zinc-900" />
        </button>
      </section>
    </div>
  );
};
