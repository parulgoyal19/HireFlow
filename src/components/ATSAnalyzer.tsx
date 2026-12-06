import React, { useState } from 'react';
import type { Resume } from '../types';
import { API_BASE_URL } from '../config';
import { 
  Cpu, AlertCircle, CheckCircle, Zap, Target, BookOpen, 
  UploadCloud, FileText, Briefcase, Download, Copy, Check, Sparkles, X, RefreshCw 
} from 'lucide-react';

interface ATSAnalyzerProps {
  resumes: Resume[];
  selectedResumeId?: string;
  onSaveHistory?: (resumeName: string, targetRole: string, score: number) => void;
  onSaveResume?: (resume: Resume) => void;
}

export const ATSAnalyzer: React.FC<ATSAnalyzerProps> = ({ 
  resumes = [], 
  selectedResumeId, 
  onSaveHistory,
  onSaveResume 
}) => {
  const [targetRole, setTargetRole] = useState<string>('');
  const [jobDescription, setJobDescription] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [hasAnalyzed, setHasAnalyzed] = useState<boolean>(false);
  
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [useSavedResume, setUseSavedResume] = useState<boolean>(() => {
    return Boolean(selectedResumeId && resumes.some(r => r.id === selectedResumeId));
  });
  const [selectedResumeIdState, setSelectedResumeIdState] = useState<string>(() => {
    if (selectedResumeId && resumes.some(r => r.id === selectedResumeId)) {
      return selectedResumeId;
    }
    return resumes.length > 0 ? resumes[0].id : '';
  });
  const [savedToProfileNotice, setSavedToProfileNotice] = useState<boolean>(false);
  
  // Analysis result states
  const [score, setScore] = useState<number>(0);
  const [matchedKeywords, setMatchedKeywords] = useState<string[]>([]);
  const [missingKeywords, setMissingKeywords] = useState<string[]>([]);
  const [formattingWarnings, setFormattingWarnings] = useState<string[]>([]);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [summary, setSummary] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // 1-Click Bullet generator modal states
  const [activeKeywordModal, setActiveKeywordModal] = useState<string | null>(null);
  const [isGeneratingBullets, setIsGeneratingBullets] = useState<boolean>(false);
  const [generatedBullets, setGeneratedBullets] = useState<{ actionVerb: string; text: string; category: string }[]>([]);
  const [copiedBulletIdx, setCopiedBulletIdx] = useState<number | null>(null);
  const [bulletError, setBulletError] = useState<string>('');

  const handleOpenBulletGenerator = async (kw: string) => {
    setActiveKeywordModal(kw);
    setIsGeneratingBullets(true);
    setBulletError('');
    setGeneratedBullets([]);

    try {
      const res = await fetch(`${API_BASE_URL}/api/generate-bullet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: kw,
          targetRole: targetRole || 'Software Engineer',
          jobDescription: jobDescription || ''
        })
      });

      if (!res.ok) {
        throw new Error('Failed to generate resume bullets');
      }

      const data = await res.json();
      setGeneratedBullets(data.bullets || []);
    } catch (err: any) {
      console.error('Bullet generator error:', err);
      setBulletError(err.message || 'Unable to generate bullets at this time.');
    } finally {
      setIsGeneratingBullets(false);
    }
  };

  const handleCopyBullet = (text: string, idx: number) => {
    const cleanText = text.replace(/\*\*/g, '');
    navigator.clipboard.writeText(cleanText);
    setCopiedBulletIdx(idx);
    setTimeout(() => {
      setCopiedBulletIdx(null);
    }, 2000);
  };

  const handleAnalyze = async () => {
    setErrorMsg('');
    setSavedToProfileNotice(false);
    
    // Validations
    if (!targetRole.trim()) {
      setErrorMsg('Please enter your target job role.');
      return;
    }

    if (!jobDescription.trim()) {
      setErrorMsg('Please provide a job description to scan against.');
      return;
    }

    if (!useSavedResume && !uploadedFile) {
      setErrorMsg('Please upload a resume file (PDF or TXT) or select a saved profile.');
      return;
    }

    if (useSavedResume && !selectedResumeIdState) {
      setErrorMsg('Please select a saved resume profile from the dropdown.');
      return;
    }

    setIsAnalyzing(true);
    setHasAnalyzed(false);

    try {
      const formData = new FormData();
      const combinedJd = `Target Role: ${targetRole}\n\nJob Description:\n${jobDescription}`;
      formData.append('jobDescription', combinedJd);

      if (useSavedResume) {
        const savedResumeObj = resumes.find(r => r.id === selectedResumeIdState);
        const resumeText = savedResumeObj 
          ? `Name: ${savedResumeObj.personalInfo.fullName}
Role: ${savedResumeObj.personalInfo.jobTitle}
Summary: ${savedResumeObj.personalInfo.summary}
Skills: ${savedResumeObj.skills.map(s => s.name).join(', ')}
Experience: ${savedResumeObj.experience.map(e => `${e.position} at ${e.company} (${e.startDate} - ${e.endDate}): ${e.description}`).join('\n\n')}
Education: ${savedResumeObj.education.map(ed => `${ed.degree} in ${ed.fieldOfStudy} from ${ed.institution}`).join('\n')}
Projects: ${savedResumeObj.projects.map(p => `${p.name}: ${p.description}`).join('\n')}`
          : '';
        formData.append('resumeText', resumeText);
      } else if (uploadedFile) {
        formData.append('resume', uploadedFile);
      }

      // API Call to Node.js Express Backend
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Server rejected the analysis request');
      }

      const result = await response.json();

      // Set analysis results from Backend LLM
      setScore(result.score || 0);
      setMatchedKeywords(result.matchedKeywords || []);
      setMissingKeywords(result.missingKeywords || []);
      setFormattingWarnings(result.formattingWarnings || []);
      setAchievements(result.achievements || []);
      setSummary(result.summary || '');
      setHasAnalyzed(true);

      const scanName = useSavedResume 
        ? (resumes.find(r => r.id === selectedResumeIdState)?.title || 'Saved Profile')
        : (uploadedFile ? uploadedFile.name : 'Uploaded Resume');

      // Save scan to history
      if (onSaveHistory) {
        onSaveHistory(scanName, targetRole, result.score || 0);
      }

      // Automatically add/save to Saved Resumes Profiles if a new file was uploaded
      if (!useSavedResume && uploadedFile && onSaveResume) {
        const resumeTitle = uploadedFile.name.replace(/\.[^/.]+$/, '');
        const newResume: Resume = {
          id: `res-${Date.now()}`,
          title: resumeTitle,
          updatedAt: new Date().toISOString().split('T')[0],
          selectedTemplate: 'tech',
          accentColor: '#1A1A1A',
          fontSize: 'base',
          personalInfo: {
            fullName: uploadedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
            jobTitle: targetRole || 'Software Professional',
            email: '',
            phone: '',
            location: '',
            website: '',
            linkedin: '',
            github: '',
            summary: result.summary || `Resume analyzed for ${targetRole} with ATS Match Score: ${result.score || 0}%.`
          },
          experience: [],
          education: [],
          projects: [],
          skills: (result.matchedKeywords || []).map((k: string, idx: number) => ({
            id: `skill-${idx}`,
            name: k,
            category: 'ATS Matched'
          })),
          certifications: [],
          languages: []
        };
        onSaveResume(newResume);
        setSavedToProfileNotice(true);
      }

    } catch (err: any) {
      console.error('ATS Scan Error:', err);
      setErrorMsg(err.message || 'Failed to connect to the backend server. Make sure the server on port 5000 is active.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getScoreColor = (num: number) => {
    if (num < 50) return 'text-rose-600 dark:text-rose-400 border-rose-500';
    if (num < 75) return 'text-amber-600 dark:text-amber-400 border-amber-500';
    return 'text-emerald-600 dark:text-emerald-400 border-emerald-500';
  };

  const getScoreBg = (num: number) => {
    if (num < 50) return 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800';
    if (num < 75) return 'bg-amber-50/80 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800';
    return 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-zinc-800';
  };

  const handleExportATSReport = () => {
    if (!hasAnalyzed) return;

    const printWin = window.open('', '_blank');
    if (!printWin) {
      window.print();
      return;
    }

    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const resumeFileName = uploadedFile ? uploadedFile.name : 'Uploaded Resume';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>HireFlow ATS Compatibility Report - ${targetRole}</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #18181b;
            background: #ffffff;
            margin: 0;
            padding: 24px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .header-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #18181b;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .logo-title {
            font-size: 22px;
            font-weight: 900;
            letter-spacing: -0.5px;
            color: #18181b;
          }
          .logo-sub {
            font-size: 11px;
            font-weight: 700;
            color: #71717a;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .score-hero {
            display: grid;
            grid-template-columns: 140px 1fr;
            gap: 20px;
            background: ${score >= 75 ? '#f0fdf4' : score >= 50 ? '#fefce8' : '#fef2f2'};
            border: 1px solid ${score >= 75 ? '#bbf7d0' : score >= 50 ? '#fef08a' : '#fecaca'};
            padding: 20px;
            border-radius: 14px;
            margin-bottom: 24px;
          }
          .score-circle {
            background: #18181b;
            color: #ffffff;
            border-radius: 12px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 16px;
            text-align: center;
          }
          .btn-print {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #18181b;
            color: #ffffff;
            padding: 10px 18px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 12px;
            border: none;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          }
          .badge-matched {
            display: inline-block;
            background: #f4f4f5;
            color: #18181b;
            font-size: 11px;
            font-weight: 600;
            padding: 4px 9px;
            border-radius: 6px;
            margin: 3px;
            border: 1px solid #e4e4e7;
          }
          .badge-missing {
            display: inline-block;
            background: #fee2e2;
            color: #991b1b;
            font-size: 11px;
            font-weight: 700;
            padding: 4px 9px;
            border-radius: 6px;
            margin: 3px;
            border: 1px solid #fecaca;
          }
          @media print {
            .btn-print { display: none; }
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <button class="btn-print" onclick="window.print()">🖨️ Save as PDF / Print</button>

        <div class="header-bar">
          <div>
            <div class="logo-title">HIREFLOW</div>
            <div class="logo-sub">ATS Resume Compatibility Report</div>
          </div>
          <div style="text-align: right; font-size: 11px; color: #52525b;">
            <div><strong>Date:</strong> ${dateStr}</div>
            <div><strong>Target Role:</strong> ${targetRole}</div>
            <div><strong>Resume File:</strong> ${resumeFileName}</div>
          </div>
        </div>

        <div class="score-hero">
          <div class="score-circle">
            <span style="font-size: 38px; font-weight: 900; line-height: 1;">${score}%</span>
            <span style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #a1a1aa; margin-top: 4px;">ATS Match</span>
          </div>
          <div>
            <h2 style="margin: 0 0 6px 0; font-size: 18px; font-weight: 900; color: #18181b;">
              ${score >= 75 ? 'Strong Candidate Alignment (High ATS Pass Rate)' : score >= 50 ? 'Moderate Alignment (Keyword Optimization Recommended)' : 'Low Compatibility (High Rejection Probability)'}
            </h2>
            <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #3f3f46;">
              ${score >= 75
                ? 'Your resume profile shows high semantic correspondence with the job posting requirements. You are comfortably within the ATS screening threshold.'
                : score >= 50
                ? 'You meet core foundational qualifications, but several high-frequency keywords required by the screening algorithm are currently missing.'
                : 'Your resume lacks essential technologies and terminology requested in this job description. Adding the missing competencies below is critical.'}
            </p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
          <div style="padding: 16px; border-radius: 12px; background: #fafafa; border: 1px solid #e4e4e7;">
            <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 800; color: #18181b; border-bottom: 1px solid #e4e4e7; padding-bottom: 8px; margin-bottom: 10px;">
              <span>MATCHED KEYWORDS</span>
              <span style="color: #166534;">${matchedKeywords.length} found</span>
            </div>
            <div>
              ${matchedKeywords.map(k => `<span class="badge-matched">✓ ${k}</span>`).join('')}
              ${matchedKeywords.length === 0 ? '<span style="color: #71717a; font-size: 11px;">No exact keywords matched</span>' : ''}
            </div>
          </div>

          <div style="padding: 16px; border-radius: 12px; background: #fff5f5; border: 1px solid #fed7d7;">
            <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 800; color: #991b1b; border-bottom: 1px solid #fecaca; padding-bottom: 8px; margin-bottom: 10px;">
              <span>MISSING KEYWORDS (RECOMMENDED TO ADD)</span>
              <span style="color: #991b1b;">${missingKeywords.length} missing</span>
            </div>
            <div>
              ${missingKeywords.map(k => `<span class="badge-missing">+ ${k}</span>`).join('')}
              ${missingKeywords.length === 0 ? '<span style="color: #166534; font-size: 11px;">All required core keywords found!</span>' : ''}
            </div>
          </div>
        </div>

        <div style="padding: 16px; border-radius: 12px; background: #ffffff; border: 1px solid #e4e4e7; margin-bottom: 24px;">
          <h3 style="margin: 0 0 12px 0; font-size: 13px; font-weight: 800; color: #18181b; border-bottom: 1px solid #e4e4e7; padding-bottom: 8px;">
            FORMATTING & STRUCTURAL AUDIT
          </h3>
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${formattingWarnings.map(w => `
              <div style="font-size: 11.5px; line-height: 1.5; color: #92400e; background: #fffbeb; padding: 10px; border-radius: 8px; border-left: 4px solid #f59e0b;">
                <strong>Suggestion:</strong> ${w}
              </div>
            `).join('')}
            ${achievements.map(a => `
              <div style="font-size: 11.5px; line-height: 1.5; color: #166534; background: #f0fdf4; padding: 10px; border-radius: 8px; border-left: 4px solid #22c55e;">
                <strong>Passed:</strong> ${a}
              </div>
            `).join('')}
          </div>
        </div>

        ${summary ? `
          <div style="padding: 18px; border-radius: 12px; background: #f4f4f5; border: 1px solid #e4e4e7; margin-bottom: 24px;">
            <h3 style="margin: 0 0 8px 0; font-size: 13px; font-weight: 800; color: #18181b;">
              AI TAILORING STRATEGY & RECOMMENDATIONS
            </h3>
            <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #27272a;">
              ${summary}
            </p>
          </div>
        ` : ''}

        <div style="text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #e4e4e7; font-size: 11px; color: #a1a1aa;">
          HireFlow Intelligence Report • Evaluated with Google Gemini API & ATS Scorer Engine
        </div>
      </body>
      </html>
    `;

    printWin.document.write(htmlContent);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 400);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 text-left bg-transparent min-h-screen">
      {/* Title */}
      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
          <Cpu className="w-8 h-8 text-zinc-900" />
          ATS Optimizer
        </h1>
        <p className="text-zinc-600 font-medium mt-1">
          Scan your resume against any target job description. Powered by real-time LLM matching to rank higher in recruiter searches.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Input Pane (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col gap-5 text-xs text-left">
              
              {/* Step 1: Target Job Role */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-bold text-[10px]">1</span>
                  <label className="font-bold text-sm text-zinc-800 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-zinc-600" />
                    Target Job Role
                  </label>
                </div>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => {
                    setTargetRole(e.target.value);
                    setHasAnalyzed(false);
                    setErrorMsg('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all text-zinc-900 placeholder:text-zinc-400 font-medium"
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>

              {/* Step 2: Job Description */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-bold text-[10px]">2</span>
                  <label className="font-bold text-sm text-zinc-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-zinc-600" />
                    Job Description (JD)
                  </label>
                </div>
                <textarea
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    setHasAnalyzed(false);
                    setErrorMsg('');
                  }}
                  className="w-full p-3 rounded-lg border border-zinc-200 bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 min-h-[160px] leading-relaxed transition-all text-zinc-900 placeholder:text-zinc-400 font-medium"
                  placeholder="Paste the company's job description or core requirements checklist here..."
                />
              </div>

              {/* Step 3: Select or Upload Resume */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-bold text-[10px]">3</span>
                    <label className="font-bold text-sm text-zinc-800 flex items-center gap-1.5">
                      <UploadCloud className="w-4 h-4 text-zinc-600" />
                      Resume Source
                    </label>
                  </div>
                  {resumes.length > 0 && (
                    <div className="flex items-center p-0.5 bg-zinc-100 rounded-lg border border-zinc-200 text-xs">
                      <button
                        type="button"
                        onClick={() => { setUseSavedResume(false); setErrorMsg(''); }}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                          !useSavedResume 
                            ? 'bg-white text-zinc-900 shadow-2xs' 
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => { setUseSavedResume(true); setErrorMsg(''); }}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                          useSavedResume 
                            ? 'bg-white text-zinc-900 shadow-2xs' 
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        Saved ({resumes.length})
                      </button>
                    </div>
                  )}
                </div>

                {useSavedResume && resumes.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <select
                      value={selectedResumeIdState}
                      onChange={(e) => {
                        setSelectedResumeIdState(e.target.value);
                        setErrorMsg('');
                      }}
                      className="w-full p-3 border border-zinc-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#1A1A1A] font-semibold text-stone-850 cursor-pointer shadow-2xs"
                    >
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>{r.title}</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-stone-500 pl-1">Analyzing using your saved candidate profile.</p>
                  </div>
                ) : (
                  <div>
                    {uploadedFile ? (
                      <div className="p-4 rounded-xl border border-zinc-200 bg-white/80 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-8 h-8 text-zinc-800 shrink-0" />
                          <div className="text-left">
                            <div className="font-bold text-zinc-800 line-clamp-1">{uploadedFile.name}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">{(uploadedFile.size / 1024).toFixed(1)} KB</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUploadedFile(null)}
                          className="text-xs font-bold text-zinc-800 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-300 rounded-xl p-5 hover:border-zinc-900 bg-white/40 cursor-pointer transition-colors">
                        <UploadCloud className="w-7 h-7 text-zinc-500 mb-1.5" />
                        <span className="font-bold text-zinc-800">Choose a file or drag it here</span>
                        <span className="text-[10px] text-zinc-500 mt-0.5 font-medium">Supports PDF & TXT up to 5MB (automatically saved to your profile)</span>
                        <input
                          type="file"
                          accept=".pdf,.txt"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setUploadedFile(e.target.files[0]);
                              setHasAnalyzed(false);
                              setErrorMsg('');
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Error messages */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 text-red-800 border border-red-200 font-semibold flex gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Scan Button */}
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !targetRole.trim() || !jobDescription.trim() || (!useSavedResume && !uploadedFile) || (useSavedResume && !selectedResumeIdState)}
                className="w-full py-3.5 mt-2 font-bold text-white bg-zinc-900 hover:bg-zinc-800 rounded-full cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] shadow-sm active:scale-98"
              >
                {isAnalyzing ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                    Running LLM Score analysis...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-white" />
                    Scan Match Score
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Output Dashboard (7 cols) */}
        <div className="lg:col-span-7">
          {/* Default Prompt (Not Analyzed yet) */}
          {!hasAnalyzed && !isAnalyzing && (
            <div className="text-center py-20 px-6 border border-dashed border-zinc-300 bg-white/40 rounded-2xl flex flex-col items-center justify-center shadow-sm">
              <Target className="w-12 h-12 text-zinc-400 mb-3 animate-bounce" />
              <h3 className="font-bold text-lg text-zinc-800">Awaiting Job Scan</h3>
              <p className="text-xs font-medium text-zinc-600 mt-1 max-w-sm leading-relaxed">
                Provide your resume document and the target requirements, then run the analyzer to see the live LLM optimization results.
              </p>
            </div>
          )}

          {/* Loading Animation */}
          {isAnalyzing && (
            <div className="py-20 px-6 bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 rounded-2xl flex flex-col items-center justify-center shadow-sm">
              <div className="relative flex items-center justify-center w-20 h-20 mb-4">
                <span className="absolute inset-0 rounded-full border-4 border-zinc-100 dark:border-black dark:border-rose-950 border-t-slate-900 dark:border-t-white animate-spin"></span>
                <Cpu className="w-8 h-8 text-black dark:text-white animate-pulse" />
              </div>
              <h3 className="font-bold text-base text-zinc-800 dark:text-zinc-200">Reading Resume & Scanning JD...</h3>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1 text-center max-w-xs leading-relaxed">
                Sending data payload to Google Gemini. Running lexical keyword checks and compiling optimization advice.
              </p>
            </div>
          )}

          {/* Analysis Result Dashboard */}
          {hasAnalyzed && !isAnalyzing && (
            <div className="flex flex-col gap-6">
              {/* Top Result Actions */}
              <div className="flex items-center justify-between bg-white/80 p-3.5 rounded-xl border border-zinc-200 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-zinc-750 uppercase tracking-wider">
                    Analysis Complete
                  </span>
                  {savedToProfileNotice && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                      <Check className="w-3 h-3 text-emerald-600" /> Saved to Profiles
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleExportATSReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 transition-all cursor-pointer shadow-xs active:scale-95"
                  title="Download / Print ATS Report as PDF"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  Download PDF Report
                </button>
              </div>

              {/* Score Display Card */}
              <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row items-center gap-6 shadow-sm ${getScoreBg(score)}`}>
                {/* Radial Gauge */}
                <div className={`w-28 h-28 rounded-full border-[8px] flex flex-col items-center justify-center ${getScoreColor(score)} bg-white dark:bg-black shadow-inner`}>
                  <span className="text-3xl font-black">{score}%</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider -mt-1 text-zinc-400">Match</span>
                </div>

                <div className="text-center sm:text-left flex-1">
                  <h3 className="text-lg font-extrabold mb-1.5 flex items-center justify-center sm:justify-start gap-1.5 text-zinc-900 dark:text-white">
                    {score >= 75 ? (
                      <>Excellent Match! <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /></>
                    ) : score >= 50 ? (
                      <>Moderate Match <AlertCircle className="w-5 h-5 text-amber-500" /></>
                    ) : (
                      <>Low Match Quality <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" /></>
                    )}
                  </h3>
                  <p className="text-xs leading-relaxed max-w-md font-medium text-zinc-700 dark:text-zinc-300">
                    {score >= 75 
                      ? 'Your resume strongly aligns with the target job details! You are in the recommended candidate bracket for ATS screeners.'
                      : score >= 50
                      ? 'You have decent alignment, but incorporating a few more of the missing keywords listed below will secure a higher ranking.'
                      : 'High risk of rejection. Critical industry keywords and skill sets requested in the JD are missing from your profile.'}
                  </p>
                </div>
              </div>

              {/* Keywords Alignment Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Matched Keywords */}
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm text-xs">
                  <div className="font-bold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-3 flex items-center justify-between">
                    <span>Matched Keywords</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-extrabold text-[10px]">
                      {matchedKeywords.length} found
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5">
                    {matchedKeywords.map((word) => (
                      <span 
                        key={word} 
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold shadow-2xs"
                      >
                        <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">✓</span>
                        <span>{word}</span>
                      </span>
                    ))}
                    {matchedKeywords.length === 0 && (
                      <p className="text-zinc-500 italic">No keyword match found.</p>
                    )}
                  </div>
                </div>

                {/* Missing Keywords */}
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm text-xs">
                  <div className="font-bold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-3 flex items-center justify-between">
                    <span>Missing Keywords</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-extrabold text-[10px]">
                      {missingKeywords.length} missing
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5">
                    {missingKeywords.map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => handleOpenBulletGenerator(word)}
                        className="group inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 hover:border-rose-300 text-[11px] font-bold transition-all hover:scale-105 cursor-pointer shadow-2xs"
                        title="Click to generate 3 tailored resume bullet points for this keyword"
                      >
                        <Sparkles className="w-3 h-3 text-rose-500 group-hover:rotate-12 transition-transform" />
                        <span>+ {word}</span>
                      </button>
                    ))}
                    {missingKeywords.length === 0 && (
                      <p className="text-emerald-700 dark:text-emerald-400 font-bold">Excellent! All core keywords matched.</p>
                    )}
                  </div>

                  {missingKeywords.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span><strong>Pro Tip:</strong> Click any missing keyword above to generate tailored resume bullet points.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Optimization Feedback Checklists */}
              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm text-xs">
                <h3 className="font-bold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800 pb-2.5 mb-4">Formatting & Structure Optimization</h3>
                
                <div className="flex flex-col gap-3">
                  {/* Warnings Checklist */}
                  {formattingWarnings.map((warning, i) => (
                    <div key={i} className="flex gap-2.5 items-start text-amber-800 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-white">Improvement Suggestion</div>
                        <p className="text-zinc-700 dark:text-zinc-300 font-normal mt-0.5 leading-relaxed">{warning}</p>
                      </div>
                    </div>
                  ))}

                  {/* Achievements Checklist */}
                  {achievements.map((achievement, i) => (
                    <div key={i} className="flex gap-2.5 items-start text-emerald-600 dark:text-emerald-400">
                      <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-white">Compliance Passed</div>
                        <p className="text-zinc-700 dark:text-zinc-300 font-normal mt-0.5 leading-relaxed">{achievement}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Industry Optimization Guidance */}
              {summary && (
                <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs leading-relaxed flex items-start gap-3 shadow-sm">
                  <BookOpen className="w-5 h-5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white mb-1">Tailoring Strategy (Gemini Suggestions)</h4>
                    <p className="text-zinc-700 dark:text-zinc-300 font-medium leading-relaxed">
                      {summary}
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Download Action */}
              <div className="flex justify-center pt-2 pb-6">
                <button
                  type="button"
                  onClick={handleExportATSReport}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 transition-all cursor-pointer shadow-md active:scale-95"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  Download Complete ATS Report (PDF)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* 1-Click Resume Bullet Generator In-UI Modal */}
      {activeKeywordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-zinc-800 rounded-3xl p-6 max-w-xl w-full shadow-2xl text-left animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 mb-4 pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base text-white">
                      Resume Bullets for <span className="text-amber-400">{activeKeywordModal}</span>
                    </h3>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Target Role: <strong className="text-zinc-200">{targetRole || 'Software Professional'}</strong> • Google X-Y-Z formula with realistic metrics
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveKeywordModal(null)}
                className="w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            {isGeneratingBullets ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mb-3" />
                <h4 className="text-sm font-bold text-white">Crafting High-Impact Bullet Points...</h4>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                  Gemini is tailoring authentic STAR-framework bullet points incorporating "{activeKeywordModal}".
                </p>
              </div>
            ) : bulletError ? (
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
                <div className="font-bold mb-1">Failed to load bullets</div>
                <p>{bulletError}</p>
                <button
                  type="button"
                  onClick={() => handleOpenBulletGenerator(activeKeywordModal)}
                  className="mt-3 px-3 py-1.5 bg-rose-900 hover:bg-rose-800 text-white rounded-lg font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto pr-1">
                {generatedBullets.map((bullet, idx) => {
                  const isCopied = copiedBulletIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col gap-2.5 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700">
                          {bullet.category || 'Impact Bullet'}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleCopyBullet(bullet.text, idx)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 hover:text-white'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white" />
                              Copy Bullet
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-zinc-200 font-normal leading-relaxed text-left">
                        {bullet.text.replace(/\*\*/g, '')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => handleOpenBulletGenerator(activeKeywordModal)}
                disabled={isGeneratingBullets}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white font-bold transition-colors cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingBullets ? 'animate-spin' : ''}`} />
                Regenerate fresh bullets
              </button>

              <button
                type="button"
                onClick={() => setActiveKeywordModal(null)}
                className="px-4 py-2 bg-white text-zinc-900 rounded-xl font-bold text-xs hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
