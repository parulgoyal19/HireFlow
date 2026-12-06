import React, { useState } from 'react';
import type { Resume, JobApplication, ATSHistoryItem, InterviewHistoryItem } from '../types';
import { 
  Plus, Trash2, Calendar, FileText, Briefcase, 
  Clock, X, Sparkles, Cpu, Award, User, 
  Edit3, Check, AlertCircle, ChevronDown, ChevronUp, 
  DollarSign, Cloud
} from 'lucide-react';

interface DashboardProps {
  resumes: Resume[];
  applications: JobApplication[];
  atsHistory?: ATSHistoryItem[];
  interviewHistory?: InterviewHistoryItem[];
  onSelectResume: (id: string) => void;
  onDeleteResume: (id: string) => void;
  onAddApplication: (app: Omit<JobApplication, 'id'>) => void;
  onUpdateAppStatus: (id: string, status: JobApplication['status']) => void;
  onDeleteApplication: (id: string) => void;
  onNavigateToAnalyzer?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  resumes,
  applications,
  atsHistory = [],
  interviewHistory = [],
  onSelectResume,
  onDeleteResume,
  onAddApplication,
  onUpdateAppStatus,
  onDeleteApplication,
  onNavigateToAnalyzer
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Custom user target title state
  const [targetTitle, setTargetTitle] = useState(() => {
    return localStorage.getItem('hireflow_user_target_title') || 'Senior Software Engineer';
  });
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(targetTitle);

  // Application form state
  const [company, setCompany] = useState('');
  const [position, setPosition] = useState('');
  const [dateApplied, setDateApplied] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<JobApplication['status']>('Applied');
  const [resumeId, setResumeId] = useState('');
  const [salary, setSalary] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);

  const handleSaveTitle = () => {
    setTargetTitle(tempTitle);
    localStorage.setItem('hireflow_user_target_title', tempTitle);
    setIsEditingTitle(false);
  };

  const handleCreateApp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!company.trim() || !position.trim()) {
      setErrorMsg('Please enter both Company Name and Target Role.');
      return;
    }

    onAddApplication({
      company: company.trim(),
      position: position.trim(),
      dateApplied: dateApplied || new Date().toISOString().split('T')[0],
      status,
      resumeId: resumeId || (resumes[0]?.id || 'general'),
      salary: salary.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    // Reset Form
    setCompany('');
    setPosition('');
    setDateApplied(new Date().toISOString().split('T')[0]);
    setStatus('Applied');
    setResumeId('');
    setSalary('');
    setNotes('');
    setErrorMsg('');
    setShowAddModal(false);
  };

  // Metrics
  const bestAtsScore = atsHistory.length > 0 ? Math.max(...atsHistory.map(h => h.score)) : 0;
  const bestInterviewScore = interviewHistory.length > 0 ? Math.max(...interviewHistory.map(h => h.score)) : 0;
  const totalResumes = resumes.length;
  const totalApps = applications.length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 text-left bg-transparent min-h-screen">
      
      {/* 1. Header Profile Banner */}
      <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-3xl p-6 sm:p-8 mb-10 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-left">
          <div className="w-16 h-16 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center font-extrabold text-xl shrink-0">
            <User className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] tracking-tight">
              Candidate Profile
            </h1>
            
            <div className="flex items-center gap-2 mt-1">
              {isEditingTitle ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    className="px-2 py-0.5 text-xs border border-[#1A1A1A]/30 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] font-bold text-[#1A1A1A]"
                    autoFocus
                  />
                  <button 
                    onClick={handleSaveTitle}
                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => { setTempTitle(targetTitle); setIsEditingTitle(false); }}
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 group">
                  <span className="text-xs font-bold text-stone-600 tracking-wider uppercase">
                    {targetTitle}
                  </span>
                  <button 
                    onClick={() => setIsEditingTitle(true)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-[#1A1A1A]/5 rounded cursor-pointer transition-opacity"
                  >
                    <Edit3 className="w-3 h-3 text-[#1A1A1A]/70" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Highlights Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full md:w-auto mt-2 md:mt-0">
          <div className="bg-white/50 border border-zinc-200/40 p-3 px-5 rounded-2xl text-center shadow-sm min-w-[100px]">
            <div className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-stone-400">Resumes</div>
            <div className="text-lg font-black text-[#1A1A1A] mt-0.5">{totalResumes}</div>
          </div>
          <div className="bg-white/50 border border-zinc-200/40 p-3 px-5 rounded-2xl text-center shadow-sm min-w-[100px]">
            <div className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-stone-400">Applied</div>
            <div className="text-lg font-black text-[#1A1A1A] mt-0.5">{totalApps}</div>
          </div>
          <div className="bg-white/50 border border-zinc-200/40 p-3 px-5 rounded-2xl text-center shadow-sm min-w-[100px]">
            <div className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-stone-400">Best ATS</div>
            <div className="text-lg font-black text-emerald-600 mt-0.5">{bestAtsScore}%</div>
          </div>
          <div className="bg-white/50 border border-zinc-200/40 p-3 px-5 rounded-2xl text-center shadow-sm min-w-[100px]">
            <div className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-stone-400">Mock Score</div>
            <div className="text-lg font-black text-blue-600 mt-0.5">{bestInterviewScore}%</div>
          </div>
        </div>
      </div>

      {/* 2. Main Dashboard Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Resumes & Applications Tracker (7 Columns) */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          
          {/* Section A: Resumes Center */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-extrabold text-[#1A1A1A] tracking-tight flex items-center gap-1.5">
                  <FileText className="w-5 h-5 text-[#1A1A1A]" />
                  Saved Resume Profiles
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">Your profiles available for ATS scans & mock interviews.</p>
              </div>
              <button
                onClick={() => {
                  if (onNavigateToAnalyzer) {
                    onNavigateToAnalyzer();
                  } else {
                    onSelectResume('');
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 font-bold text-stone-800 bg-white hover:bg-stone-100 border border-zinc-200/80 rounded-full text-xs shadow-2xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Upload Resume
              </button>
            </div>

            {resumes.length === 0 ? (
              <div className="p-8 text-center bg-white/40 border border-dashed border-zinc-200/60 rounded-2xl flex flex-col items-center">
                <FileText className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                <h4 className="font-bold text-xs text-stone-700">No saved profiles</h4>
                <p className="text-[10px] text-stone-500 mt-0.5 mb-3">Upload and scan your resume to save it to your candidate profiles.</p>
                <button
                  onClick={() => {
                    if (onNavigateToAnalyzer) {
                      onNavigateToAnalyzer();
                    } else {
                      onSelectResume('');
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 font-bold text-white bg-[#1A1A1A] hover:bg-[#333333] rounded-full text-xs shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Upload & Analyze Resume
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {resumes.map((res) => (
                  <div key={res.id} className="p-4 rounded-2xl bg-white/50 border border-zinc-200/40 flex flex-col justify-between min-h-[140px] hover:shadow-md transition-shadow relative">
                    <div>
                      <h4 className="font-bold text-sm text-[#1A1A1A] truncate max-w-[190px]" title={res.title}>
                        {res.title}
                      </h4>
                      <div className="flex items-center gap-1 text-[10px] text-stone-400 mt-2">
                        <Calendar className="w-3 h-3" />
                        <span>Updated: {res.updatedAt}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#1A1A1A]/5">
                      <button
                        onClick={() => onSelectResume(res.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1A1A1A] hover:bg-[#333333] text-white text-[10px] font-bold cursor-pointer"
                      >
                        <Cpu className="w-3 h-3" />
                        ATS Scan
                      </button>
                      
                      <button
                        onClick={() => onDeleteResume(res.id)}
                        className="p-1.5 rounded-lg bg-white/80 border border-red-100 hover:bg-red-50 text-red-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section B: Job Tracker Pipeline */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-extrabold text-[#1A1A1A] tracking-tight flex items-center gap-1.5">
                    <Briefcase className="w-5 h-5 text-[#1A1A1A]" />
                    Active Applications Tracker
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-2xs">
                    <Cloud className="w-3 h-3 text-emerald-600" />
                    Cloud Synced
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">Track your ongoing recruitment processes with real-time cloud sync.</p>
              </div>
              <button
                onClick={() => { setErrorMsg(''); setShowAddModal(true); }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 font-bold text-white bg-[#1A1A1A] hover:bg-[#333333] rounded-full text-xs shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Application
              </button>
            </div>

            {applications.length === 0 ? (
              <div className="p-8 text-center bg-white/40 border border-dashed border-zinc-200/60 rounded-2xl">
                <Briefcase className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                <h4 className="font-bold text-xs text-stone-700">No applications tracked</h4>
                <p className="text-[10px] text-stone-500 mt-0.5">Keep log logs of companies you apply to.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-zinc-200/40 bg-white/50">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/60 border-b border-zinc-200/50 font-mono text-[9px] font-extrabold uppercase tracking-widest text-stone-400">
                      <th className="py-3 px-4">Company</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Pipeline Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/40 text-xs font-semibold text-stone-700">
                    {applications.map((app) => {
                      const isExpanded = expandedAppId === app.id;
                      const linkedResume = resumes.find(r => r.id === app.resumeId);
                      return (
                        <React.Fragment key={app.id}>
                          <tr className="hover:bg-zinc-50/40 transition-colors">
                            <td className="py-3 px-4 font-bold text-[#1A1A1A]">
                              <div className="flex items-center gap-1.5">
                                <span>{app.company}</span>
                                {(app.notes || app.salary) && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" title="Has notes or salary"></span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-stone-500">{app.position}</td>
                            <td className="py-3 px-4">
                              <select
                                value={app.status}
                                onChange={(e) => onUpdateAppStatus(app.id, e.target.value as JobApplication['status'])}
                                className="bg-white border border-zinc-200 text-xs rounded-lg px-2.5 py-1 text-stone-800 font-bold focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] cursor-pointer shadow-2xs"
                              >
                                <option value="Applied">Applied</option>
                                <option value="Interview">Interview</option>
                                <option value="Offer">Offer</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                                  className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-zinc-100 cursor-pointer transition-colors"
                                  title={isExpanded ? 'Hide details' : 'View details'}
                                >
                                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  onClick={() => onDeleteApplication(app.id)}
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                                  title="Delete Application"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-zinc-50/60 border-b border-zinc-200/50">
                              <td colSpan={4} className="p-4 text-left">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-3.5 rounded-xl border border-zinc-200/60 shadow-2xs">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Date Applied</span>
                                    <span className="font-bold text-[#1A1A1A] flex items-center gap-1">
                                      <Calendar className="w-3 h-3 text-stone-400" />
                                      {app.dateApplied || 'Not recorded'}
                                    </span>
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Target Salary</span>
                                    <span className="font-bold text-emerald-700 flex items-center gap-1">
                                      <DollarSign className="w-3 h-3 text-emerald-500" />
                                      {app.salary || 'Not specified'}
                                    </span>
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Resume Attached</span>
                                    <span className="font-bold text-stone-700 flex items-center gap-1">
                                      <FileText className="w-3 h-3 text-stone-400" />
                                      {linkedResume ? linkedResume.title : 'General / External Resume'}
                                    </span>
                                  </div>
                                  {app.notes && (
                                    <div className="sm:col-span-3 mt-2 pt-2 border-t border-zinc-100 flex flex-col gap-0.5">
                                      <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">Notes & Links</span>
                                      <p className="text-stone-700 whitespace-pre-wrap text-[11px] bg-zinc-50 p-2.5 rounded-lg border border-zinc-200/40">
                                        {app.notes}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Performance Center & Activity Stream (5 Columns) */}
        <div className="lg:col-span-5 flex flex-col gap-8">
          
          {/* Section C: Score Center */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-3xl p-6 shadow-sm text-left">
            <h2 className="text-lg font-extrabold text-[#1A1A1A] tracking-tight flex items-center gap-1.5 mb-6">
              <Award className="w-5 h-5 text-[#1A1A1A]" />
              Performance Statistics
            </h2>

            <div className="flex flex-col gap-6">
              
              {/* ATS Gauge */}
              <div className="bg-white/50 border border-zinc-200/40 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#1A1A1A]">Best ATS Match</h4>
                    <p className="text-[10px] text-stone-500">Highest keyword score scanned.</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-emerald-600">{bestAtsScore}%</span>
                  <div className="w-16 h-1.5 bg-zinc-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${bestAtsScore}%` }}></div>
                  </div>
                </div>
              </div>

              {/* Interview Gauge */}
              <div className="bg-white/50 border border-zinc-200/40 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#1A1A1A]">Best Mock Grade</h4>
                    <p className="text-[10px] text-stone-500">Highest evaluation score generated.</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-blue-600">{bestInterviewScore}%</span>
                  <div className="w-16 h-1.5 bg-zinc-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${bestInterviewScore}%` }}></div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Section D: Recent Performance Activity Feed */}
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-3xl p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-[#1A1A1A] tracking-tight flex items-center gap-1.5 mb-5">
              <Clock className="w-5 h-5 text-[#1A1A1A]" />
              Recent Evaluation Logs
            </h2>

            {atsHistory.length === 0 && interviewHistory.length === 0 ? (
              <div className="p-8 text-center bg-white/40 border border-dashed border-zinc-200/60 rounded-2xl">
                <Clock className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                <h4 className="font-bold text-xs text-stone-700">No activity logs recorded</h4>
                <p className="text-[10px] text-stone-500 mt-0.5">Logs will automatically build as you scan.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto no-scrollbar">
                
                {/* Display merged history items sorted by date */}
                {[
                  ...atsHistory.map(h => ({ ...h, type: 'ats' })),
                  ...interviewHistory.map(h => ({ ...h, type: 'interview' }))
                ]
                  .sort((a, b) => b.id.localeCompare(a.id))
                  .slice(0, 4)
                  .map((log) => (
                    <div key={log.id} className="p-3.5 bg-white/50 border border-zinc-200/40 rounded-xl flex items-center justify-between gap-3 text-xs">
                      <div className="text-left shrink-1 truncate">
                        <div className="flex items-center gap-1.5">
                          {log.type === 'ats' ? (
                            <span className="inline-flex px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                              ATS Scan
                            </span>
                          ) : (
                            <span className="inline-flex px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase bg-blue-50 text-blue-700 border border-blue-100">
                              Mock Prep
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-stone-400">{log.date}</span>
                        </div>
                        <h4 className="font-bold text-[#1A1A1A] mt-1.5 truncate max-w-[180px]">
                          {log.type === 'ats' ? (log as ATSHistoryItem).targetRole : (log as InterviewHistoryItem).jobTitle}
                        </h4>
                        <p className="text-[10px] text-stone-500 truncate max-w-[180px]">{log.resumeName}</p>
                      </div>
                      <div className="font-black text-right text-stone-700 shrink-0">
                        {log.score}%
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* 3. Modal: Add Application */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#323232]/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#FAF8F5] border border-zinc-200/50 rounded-3xl p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-zinc-100 text-stone-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-serif text-xl font-extrabold text-[#1A1A1A] mb-1">
              Add New Job Application
            </h3>
            <p className="text-xs text-stone-500 mb-6">Log active applications to keep track of interviews.</p>

            <form onSubmit={handleCreateApp} className="flex flex-col gap-4 text-xs text-stone-700">
              {errorMsg && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Company Name *</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => { setCompany(e.target.value); setErrorMsg(''); }}
                    placeholder="e.g. Google"
                    className={`p-3 border rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] transition-colors ${
                      errorMsg && !company.trim() ? 'border-red-400 bg-red-50/20' : 'border-zinc-200'
                    }`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Target Role *</label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => { setPosition(e.target.value); setErrorMsg(''); }}
                    placeholder="e.g. React Developer"
                    className={`p-3 border rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] transition-colors ${
                      errorMsg && !position.trim() ? 'border-red-400 bg-red-50/20' : 'border-zinc-200'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Select Resume Used (Optional)</label>
                  <select
                    value={resumeId}
                    onChange={(e) => setResumeId(e.target.value)}
                    className="p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] font-semibold text-stone-850 cursor-pointer"
                  >
                    <option value="">General / External Resume</option>
                    {resumes.map(r => (
                      <option key={r.id} value={r.id}>{r.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Status *</label>
                  <select
                    required
                    value={status}
                    onChange={(e) => setStatus(e.target.value as JobApplication['status'])}
                    className="p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] font-semibold text-stone-850 cursor-pointer"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Interview">Interview</option>
                    <option value="Offer">Offer</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Salary (Optional)</label>
                  <input
                    type="text"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    placeholder="e.g. $120,000 /yr"
                    className="p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-stone-600">Date Applied</label>
                  <input
                    type="date"
                    value={dateApplied}
                    onChange={(e) => setDateApplied(e.target.value)}
                    className="p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] font-semibold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-stone-600">Additional Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Paste job links, interview dates, or networking details here..."
                  className="p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] min-h-[80px]"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center px-6 py-3 font-bold text-white bg-[#1A1A1A] hover:bg-[#333333] rounded-full cursor-pointer transition-colors shadow-sm"
              >
                Log Application
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
