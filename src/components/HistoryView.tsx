import React, { useState } from 'react';
import { Clock, FileText, MessageSquare, Trash2, Calendar } from 'lucide-react';
import type { ATSHistoryItem, InterviewHistoryItem } from '../types';

interface HistoryViewProps {
  atsHistory: ATSHistoryItem[];
  interviewHistory: InterviewHistoryItem[];
  onClearHistory: (type: 'ats' | 'interview') => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  atsHistory,
  interviewHistory,
  onClearHistory
}) => {
  const [activeTab, setActiveTab] = useState<'ats' | 'interview'>('ats');

  const getScoreBg = (score: number) => {
    if (score < 50) return 'bg-red-100 text-red-800 border border-red-200';
    if (score < 75) return 'bg-amber-100 text-amber-900 border border-amber-200';
    return 'bg-emerald-100 text-emerald-900 border border-emerald-200';
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 text-left bg-transparent min-h-screen">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
            <Clock className="w-8 h-8 text-zinc-900" />
            Performance & History
          </h1>
          <p className="text-zinc-600 mt-1 font-medium">
            Track your ATS optimizer scans and mock interview session scores to monitor your preparation progress.
          </p>
        </div>

        {/* Action Button */}
        {((activeTab === 'ats' && atsHistory.length > 0) || (activeTab === 'interview' && interviewHistory.length > 0)) && (
          <button
            onClick={() => onClearHistory(activeTab)}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50 cursor-pointer transition-colors shadow-sm"
          >
            <Trash2 className="w-4 h-4" />
            Clear {activeTab === 'ats' ? 'ATS' : 'Interview'} History
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/60 p-1.5 rounded-xl border border-zinc-300/80 mb-6 max-w-md shadow-sm">
        <button
          onClick={() => setActiveTab('ats')}
          className={`flex-1 py-2.5 rounded-lg text-xs font-extrabold tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'ats'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          ATS Scan History ({atsHistory.length})
        </button>
        
        <button
          onClick={() => setActiveTab('interview')}
          className={`flex-1 py-2.5 rounded-lg text-xs font-extrabold tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'interview'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Interview Prep History ({interviewHistory.length})
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'ats' && (
        <div className="bg-white/80 border border-zinc-200/80 rounded-2xl overflow-hidden shadow-sm">
          {atsHistory.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 border border-zinc-200 mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-sm text-zinc-800">No ATS optimization history found</h3>
              <p className="text-xs text-zinc-600 mt-1 max-w-xs leading-relaxed font-medium">
                Scan your resume against target job requirements in the ATS Optimizer page to see your scores here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-zinc-300 font-mono text-[10px] font-black uppercase tracking-widest text-zinc-800">
                    <th className="py-4 px-6">Target Role</th>
                    <th className="py-4 px-6">Uploaded Resume</th>
                    <th className="py-4 px-6">Date Scanned</th>
                    <th className="py-4 px-6 text-right">Match Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs font-semibold text-zinc-800">
                  {atsHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="py-4 px-6 font-extrabold text-zinc-900">{item.targetRole}</td>
                      <td className="py-4 px-6 text-zinc-800">
                        <div className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 shrink-0 text-zinc-600" />
                          <span className="truncate max-w-[200px] font-medium">{item.resumeName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-zinc-800">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0 text-zinc-600" />
                          <span className="font-medium">{item.date}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`inline-flex items-center justify-center font-extrabold px-2.5 py-1 rounded-lg text-xs ${getScoreBg(item.score)}`}>
                          {item.score}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'interview' && (
        <div className="bg-white/80 border border-zinc-200/80 rounded-2xl overflow-hidden shadow-sm">
          {interviewHistory.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 border border-zinc-200 mb-4">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-sm text-zinc-800">No mock interview history found</h3>
              <p className="text-xs text-zinc-600 mt-1 max-w-xs leading-relaxed font-medium">
                Generate custom questions and complete your mock evaluations in the Interview Prep page to track your scores.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-zinc-300 font-mono text-[10px] font-black uppercase tracking-widest text-zinc-800">
                    <th className="py-4 px-6">Interview / Job Posting</th>
                    <th className="py-4 px-6">Category</th>
                    <th className="py-4 px-6">Uploaded Resume</th>
                    <th className="py-4 px-6">Date Completed</th>
                    <th className="py-4 px-6 text-right">Performance Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs font-semibold text-zinc-800">
                  {interviewHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="py-4 px-6 font-extrabold text-zinc-900 truncate max-w-[280px]" title={item.jobTitle}>
                        {item.jobTitle}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-zinc-900 text-white shadow-sm">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-zinc-800">
                        <div className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 shrink-0 text-zinc-600" />
                          <span className="truncate max-w-[150px] font-medium">{item.resumeName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-zinc-800">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0 text-zinc-600" />
                          <span className="font-medium">{item.date}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`inline-flex items-center justify-center font-extrabold px-2.5 py-1 rounded-lg text-xs ${getScoreBg(item.score)}`}>
                          {item.score}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
