import React, { useState, useEffect, useRef } from 'react';
import type { Resume } from '../types';
import { API_BASE_URL } from '../config';
import { 
  MessageSquare, AlertCircle, CheckCircle, Target, 
  UploadCloud, FileText, Briefcase, Volume2, ArrowRight, ArrowLeft, 
  Award, Clock, Sparkles, ChevronDown, ChevronUp, RefreshCw, Star, Info,
  Mic, MicOff, Download
} from 'lucide-react';

interface InterviewPrepProps {
  resumes: Resume[];
  onSaveHistory?: (resumeName: string, jobTitle: string, category: string, score: number, resumeText?: string) => void;
}

interface Question {
  id: number;
  question: string;
  type: string;
}

interface AnswerInput {
  id: number;
  question: string;
  answer: string;
  type: string;
}

interface EvaluationFeedback {
  questionId: number;
  question: string;
  userAnswer: string;
  score: number;
  critique: string;
  suggestions: string;
  modelAnswer: string;
}

interface EvaluationResult {
  overallScore: number;
  breakdown: {
    technicalScore: number;
    communicationScore: number;
    alignmentScore: number;
  };
  strengths: string[];
  weaknesses: string[];
  feedback: EvaluationFeedback[];
}

export const InterviewPrep: React.FC<InterviewPrepProps> = ({ resumes = [], onSaveHistory }) => {
  // Navigation Screens: 'setup' | 'interviewing' | 'results'
  const [screen, setScreen] = useState<'setup' | 'interviewing' | 'results'>('setup');
  
  // Setup Inputs
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [useSavedResume, setUseSavedResume] = useState<boolean>(resumes.length > 0);
  const [selectedResumeIdState, setSelectedResumeIdState] = useState<string>(() => {
    const saved = localStorage.getItem('hireflow_interview_resume');
    if (saved) {
      localStorage.removeItem('hireflow_interview_resume');
      return saved;
    }
    return resumes.length > 0 ? resumes[0].id : '';
  });
  const [jobDescription, setJobDescription] = useState<string>('');
  const [interviewType, setInterviewType] = useState<string>(() => {
    const saved = localStorage.getItem('hireflow_interview_type');
    if (saved) {
      localStorage.removeItem('hireflow_interview_type');
      return saved;
    }
    return 'hybrid';
  });
  const [difficulty, setDifficulty] = useState<string>(() => {
    const saved = localStorage.getItem('hireflow_interview_difficulty');
    if (saved) {
      localStorage.removeItem('hireflow_interview_difficulty');
      return saved;
    }
    return 'mid';
  });
  
  // Loading states
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [apiWarning, setApiWarning] = useState<string>('');

  // Active Interview states
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<AnswerInput[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [resumeText, setResumeText] = useState<string>('');
  
  // Timer states
  const [seconds, setSeconds] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Evaluation results
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null);

  // In-UI Modal States (replacing window.confirm)
  const [showUnansweredConfirmModal, setShowUnansweredConfirmModal] = useState<boolean>(false);
  const [showQuitConfirmModal, setShowQuitConfirmModal] = useState<boolean>(false);

  // Timer Handlers
  useEffect(() => {
    if (screen === 'interviewing') {
      timerRef.current = setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen]);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Text to Speech for reading question
  const readQuestionAloud = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // cancel any active speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Text to speech is not supported in this browser.');
    }
  };

  // Speech-to-Text (Voice Answering)
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      alert('Voice answering is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      // Capture pre-existing answer text
      const currentAns = answers[currentQuestionIndex]?.answer || '';
      const basePrefix = currentAns.trim() ? currentAns.trim() + ' ' : '';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        handleAnswerChange(basePrefix + transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          alert('Microphone permission was denied. Please allow microphone access in your browser settings.');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to initialize speech recognition:', err);
      setIsListening(false);
    }
  };

  // Clean up listening when question changes or user leaves screen
  useEffect(() => {
    stopListening();
  }, [currentQuestionIndex, screen]);

  // Professional PDF Export for Interview Performance
  const handleExportPDF = () => {
    if (!evaluation) {
      window.print();
      return;
    }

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

    const activeResume = resumes.find(r => r.id === selectedResumeIdState);
    const candidateName = activeResume?.personalInfo?.fullName || activeResume?.title || (uploadedFile ? uploadedFile.name.replace(/\.[^/.]+$/, '') : 'Candidate');

    const questionsHtml = evaluation.feedback.map((item, idx) => `
      <div style="margin-bottom: 24px; padding: 18px; border: 1px solid #e4e4e7; border-radius: 12px; page-break-inside: avoid; background-color: #fafafa;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; border-bottom: 1px solid #e4e4e7; padding-bottom: 8px;">
          <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: #18181b;">
            Q${idx + 1}: ${item.question}
          </h3>
          <span style="font-size: 12px; font-weight: 700; background-color: ${item.score >= 70 ? '#dcfce7' : item.score >= 50 ? '#fef3c7' : '#fee2e2'}; color: ${item.score >= 70 ? '#166534' : item.score >= 50 ? '#92400e' : '#991b1b'}; padding: 4px 10px; border-radius: 9999px; margin-left: 12px; white-space: nowrap;">
            Score: ${item.score}/100
          </span>
        </div>

        <div style="margin-bottom: 10px;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #71717a; margin-bottom: 4px;">Candidate's Response:</div>
          <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #27272a; font-style: ${item.userAnswer ? 'normal' : 'italic'}; background: #ffffff; padding: 10px; border-radius: 8px; border: 1px solid #e4e4e7;">
            ${item.userAnswer || '[No response provided]'}
          </p>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
          <div style="background: #ffffff; padding: 10px; border-radius: 8px; border: 1px solid #e4e4e7;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #0284c7; margin-bottom: 4px;">Critique:</div>
            <p style="margin: 0; font-size: 11px; line-height: 1.5; color: #334155;">${item.critique || 'N/A'}</p>
          </div>
          <div style="background: #fffbeb; padding: 10px; border-radius: 8px; border: 1px solid #fde68a;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #b45309; margin-bottom: 4px;">Improvement Suggestions:</div>
            <p style="margin: 0; font-size: 11px; line-height: 1.5; color: #78350f;">${item.suggestions || 'N/A'}</p>
          </div>
        </div>

        <div style="background: #18181b; color: #ffffff; padding: 12px; border-radius: 8px;">
          <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #34d399; margin-bottom: 4px;">✔ Recommended Answer:</div>
          <p style="margin: 0; font-size: 11px; line-height: 1.6; color: #e4e4e7;">${item.modelAnswer || 'N/A'}</p>
        </div>
      </div>
    `).join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>HireFlow Interview Performance Report - ${candidateName}</title>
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
          .score-card {
            display: grid;
            grid-template-columns: 140px 1fr;
            gap: 20px;
            background: #f4f4f5;
            padding: 20px;
            border-radius: 14px;
            margin-bottom: 24px;
            border: 1px solid #e4e4e7;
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
          .metric-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
          }
          .metric-box {
            background: #ffffff;
            padding: 12px;
            border-radius: 10px;
            border: 1px solid #e4e4e7;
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
            <div class="logo-sub">AI Mock Interview Performance Report</div>
          </div>
          <div style="text-align: right; font-size: 11px; color: #52525b;">
            <div><strong>Date:</strong> ${dateStr}</div>
            <div><strong>Track:</strong> ${interviewType.toUpperCase()} | <strong>Level:</strong> ${difficulty.toUpperCase()}</div>
            <div><strong>Candidate:</strong> ${candidateName}</div>
          </div>
        </div>

        <div class="score-card">
          <div class="score-circle">
            <span style="font-size: 36px; font-weight: 900; line-height: 1;">${evaluation.overallScore}</span>
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #a1a1aa; margin-top: 4px;">Overall Score</span>
          </div>

          <div>
            <div style="font-size: 14px; font-weight: 800; margin-bottom: 10px; color: #18181b;">
              Evaluation Breakdown
            </div>
            <div class="metric-grid">
              <div class="metric-box">
                <div style="font-size: 10px; font-weight: 700; color: #71717a; text-transform: uppercase;">Technical</div>
                <div style="font-size: 20px; font-weight: 900; color: #18181b; margin-top: 4px;">${evaluation.breakdown.technicalScore}%</div>
              </div>
              <div class="metric-box">
                <div style="font-size: 10px; font-weight: 700; color: #71717a; text-transform: uppercase;">Communication</div>
                <div style="font-size: 20px; font-weight: 900; color: #18181b; margin-top: 4px;">${evaluation.breakdown.communicationScore}%</div>
              </div>
              <div class="metric-box">
                <div style="font-size: 10px; font-weight: 700; color: #71717a; text-transform: uppercase;">Alignment</div>
                <div style="font-size: 20px; font-weight: 900; color: #18181b; margin-top: 4px;">${evaluation.breakdown.alignmentScore}%</div>
              </div>
            </div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px;">
          <div style="padding: 16px; border-radius: 12px; background: #f0fdf4; border: 1px solid #bbf7d0;">
            <div style="font-size: 12px; font-weight: 800; color: #166534; text-transform: uppercase; margin-bottom: 8px;">Key Strengths Observed</div>
            <ul style="margin: 0; padding-left: 18px; font-size: 11.5px; line-height: 1.6; color: #14532d;">
              ${evaluation.strengths.map(s => `<li>${s}</li>`).join('')}
            </ul>
          </div>
          <div style="padding: 16px; border-radius: 12px; background: #fff1f2; border: 1px solid #fecdd3;">
            <div style="font-size: 12px; font-weight: 800; color: #9f1239; text-transform: uppercase; margin-bottom: 8px;">Key Areas for Improvement</div>
            <ul style="margin: 0; padding-left: 18px; font-size: 11.5px; line-height: 1.6; color: #881337;">
              ${evaluation.weaknesses.map(w => `<li>${w}</li>`).join('')}
            </ul>
          </div>
        </div>

        <h2 style="font-size: 16px; font-weight: 900; margin: 0 0 16px 0; border-bottom: 1px solid #e4e4e7; padding-bottom: 8px;">
          Detailed Question Transcript & Analysis (10 Questions)
        </h2>

        ${questionsHtml}

        <div style="text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #e4e4e7; font-size: 11px; color: #a1a1aa;">
          Generated automatically by HireFlow Intelligence • AI Mock Interview Suite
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

  // 1. Setup Phase: Generate Questions
  const handleStartInterview = async () => {
    setErrorMsg('');
    setApiWarning('');
    
    if (!jobDescription.trim()) {
      setErrorMsg('Please enter a Job Description (JD).');
      return;
    }

    if (!useSavedResume && !uploadedFile) {
      setErrorMsg('Please upload a resume file.');
      return;
    }

    if (useSavedResume && !selectedResumeIdState) {
      setErrorMsg('Please select a saved resume.');
      return;
    }

    setIsGenerating(true);

    try {
      let response;
      if (useSavedResume) {
        const selectedResumeObj = resumes.find(r => r.id === selectedResumeIdState);
        const resumeText = selectedResumeObj?.personalInfo.summary || '';
        response = await fetch(`${API_BASE_URL}/api/interview/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobDescription,
            interviewType,
            difficulty,
            resumeText
          })
        });
      } else {
        const formData = new FormData();
        formData.append('jobDescription', jobDescription);
        formData.append('interviewType', interviewType);
        formData.append('difficulty', difficulty);
        formData.append('resume', uploadedFile!);

        response = await fetch(`${API_BASE_URL}/api/interview/generate`, {
          method: 'POST',
          body: formData,
        });
      }

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to generate interview questions');
      }

      const result = await response.json();
      
      if (!result.questions || result.questions.length === 0) {
        throw new Error('No interview questions were generated by the LLM.');
      }

      setQuestions(result.questions);
      setResumeText(result.resumeText || '');
      
      if (result.provider === 'groq') {
        setApiWarning('⚡ Gemini daily quota reached. Seamlessly powered by Groq AI (Ultra-fast LLM failover active).');
      } else if (result.provider === 'simulation' || result.errorMsg) {
        setApiWarning('⚠️ Gemini & Groq limits reached. Running in offline simulation mode with standard questions.');
      } else {
        setApiWarning('');
      }
      
      // Initialize answer slots
      const initialAnswers = result.questions.map((q: Question) => ({
        id: q.id,
        question: q.question,
        answer: '',
        type: q.type
      }));
      setAnswers(initialAnswers);
      
      // Reset interview states
      setCurrentQuestionIndex(0);
      setSeconds(0);
      setScreen('interviewing');

    } catch (err: any) {
      console.error('Generate Interview Error:', err);
      setErrorMsg(err.message || 'Error connecting to server. Please ensure the backend is running.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle input answers
  const handleAnswerChange = (text: string) => {
    const updated = [...answers];
    updated[currentQuestionIndex].answer = text;
    setAnswers(updated);
  };

  // 2. Interviewing Phase: Submit Answers for Evaluation
  const handleSubmitInterview = () => {
    // Check if any questions are unanswered
    const unansweredCount = answers.filter(a => !a.answer.trim()).length;
    if (unansweredCount > 0) {
      setShowUnansweredConfirmModal(true);
      return;
    }
    executeSubmitInterview();
  };

  const executeSubmitInterview = async () => {
    setIsEvaluating(true);
    setErrorMsg('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/interview/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          interviewType,
          difficulty,
          answers
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to score/evaluate the interview');
      }

      const result = await response.json();
      setEvaluation(result);
      setScreen('results');
      
      if (result.provider === 'groq') {
        setApiWarning('⚡ Evaluated live via Groq AI (Ultra-fast failover active).');
      } else if (result.provider === 'simulation' || result.errorMsg) {
        setApiWarning('⚠️ LLM rate limit reached. Scores and feedback were evaluated in offline simulation mode.');
      } else {
        setApiWarning('');
      }

      // Save to history
      if (onSaveHistory) {
        const name = useSavedResume
          ? (resumes.find(r => r.id === selectedResumeIdState)?.title || 'Saved Resume')
          : (uploadedFile ? uploadedFile.name : 'Uploaded Resume');
        const displayCategory = interviewType === 'technical' ? 'Technical' : interviewType === 'hr' ? 'HR / Behavioral' : 'Hybrid';
        
        // Take a short summary of the job description or a default title
        const jobTitleShort = jobDescription.trim().substring(0, 45) + (jobDescription.trim().length > 45 ? '...' : '');
        onSaveHistory(name, jobTitleShort || 'Standard Developer Role', displayCategory, result.overallScore || 0, resumeText);
      }

    } catch (err: any) {
      console.error('Evaluation Error:', err);
      setErrorMsg(err.message || 'Failed to submit interview answers for scoring.');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Score colors for UI
  const getProgressColor = (score: number) => {
    if (score === 0) return 'bg-zinc-400';
    if (score < 50) return 'bg-red-500';
    if (score < 75) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getScoreTextColor = (score: number) => {
    if (score === 0) return 'text-zinc-800';
    if (score < 50) return 'text-red-800';
    if (score < 75) return 'text-amber-900';
    return 'text-emerald-900';
  };

  const getScoreBg = (score: number) => {
    if (score === 0) return 'bg-zinc-200 border-zinc-300';
    if (score < 50) return 'bg-red-100 border-red-300';
    if (score < 75) return 'bg-amber-100 border-amber-300';
    return 'bg-emerald-100 border-emerald-300';
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 text-left bg-transparent min-h-screen">
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
          <MessageSquare className="w-8 h-8 text-zinc-900" />
          AI Mock Interview Coach
        </h1>
        <p className="text-zinc-600 font-medium mt-1">
          Upload your resume and the target job description to practice customized AI-generated interview questions and get scored in real-time.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl border border-rose-500/40 bg-zinc-900 text-zinc-100 text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-md">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 flex items-center justify-center shrink-0 text-rose-400">
            <AlertCircle className="w-4 h-4" />
          </div>
          <span className="leading-relaxed">{errorMsg}</span>
        </div>
      )}

      {apiWarning && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-500/40 bg-zinc-900 text-zinc-100 text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-md">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-400">
            <AlertCircle className="w-4 h-4" />
          </div>
          <span className="leading-relaxed">{apiWarning}</span>
        </div>
      )}

      {/* ==================== STATE 1: SETUP SCREEN ==================== */}
      {screen === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Inputs Pane (7 Columns) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col gap-5 text-xs text-left">
                
                {/* 1. Resume Selection */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-bold text-[10px]">1</span>
                      <label className="font-bold text-sm text-zinc-800">
                        Select or Upload Resume
                      </label>
                    </div>
                  </div>

                  {resumes.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => { setUseSavedResume(true); setErrorMsg(''); }}
                        className={`py-1.5 px-3 rounded-lg border text-xs font-bold transition-all duration-300 cursor-pointer ${
                          useSavedResume
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                            : 'border-zinc-200 bg-white/60 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        Saved Profiles ({resumes.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => { setUseSavedResume(false); setErrorMsg(''); }}
                        className={`py-1.5 px-3 rounded-lg border text-xs font-bold transition-all duration-300 cursor-pointer ${
                          !useSavedResume
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                            : 'border-zinc-200 bg-white/60 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        Upload New File
                      </button>
                    </div>
                  )}

                  <div className="w-full">
                    {useSavedResume && resumes.length > 0 ? (
                      <select
                        value={selectedResumeIdState}
                        onChange={(e) => {
                          setSelectedResumeIdState(e.target.value);
                          setErrorMsg('');
                        }}
                        className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 font-bold text-zinc-800 cursor-pointer"
                      >
                        {resumes.map(r => (
                          <option key={r.id} value={r.id}>{r.title}</option>
                        ))}
                      </select>
                    ) : (
                      uploadedFile ? (
                        <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 flex items-center justify-between min-h-[80px]">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <FileText className="w-8 h-8 text-zinc-800 shrink-0" />
                            <div className="text-left min-w-0">
                              <div className="font-bold text-zinc-800 text-sm truncate">{uploadedFile.name}</div>
                              <div className="text-[10px] text-zinc-500 mt-0.5">{(uploadedFile.size / 1024).toFixed(1)} KB</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploadedFile(null)}
                            className="text-xs font-bold text-red-500 hover:underline shrink-0 ml-2"
                          >
                            Remove File
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-300 rounded-xl p-6 hover:border-zinc-900 bg-white/40 cursor-pointer transition-colors min-h-[100px]">
                          <UploadCloud className="w-6 h-6 text-zinc-500 mb-1.5" />
                          <span className="font-bold text-zinc-800 text-sm">Upload PDF or TXT</span>
                          <span className="text-[10px] text-zinc-500 font-medium mt-0.5">Maximum size 5MB</span>
                          <input
                            type="file"
                            accept=".pdf,.txt"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                setUploadedFile(e.target.files[0]);
                                setErrorMsg('');
                              }
                            }}
                          />
                        </label>
                      )
                    )}
                  </div>
                </div>

                {/* 2. Job Description Textarea */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-bold text-[10px]">2</span>
                    <label className="font-bold text-sm text-zinc-800 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-zinc-600" />
                      Job Description (JD)
                    </label>
                  </div>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => {
                      setJobDescription(e.target.value);
                      setErrorMsg('');
                    }}
                    className="w-full p-3 rounded-xl border border-zinc-200 bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 min-h-[180px] leading-relaxed transition-all text-zinc-900 placeholder:text-zinc-400 font-medium"
                    placeholder="Paste the target job description or key requirements here to customize the interview questions..."
                  />
                </div>

              </div>
            </div>
          </div>

          {/* Right Preferences Pane (5 Columns) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-gradient-to-r from-zinc-100/40 to-zinc-200/40 border border-zinc-200/50 rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold text-base text-zinc-900 mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-zinc-900" />
                Interview Settings
              </h3>
              
              <div className="flex flex-col gap-5 text-xs text-left">
                {/* 3. Interview Type */}
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-sm text-zinc-800">
                    Interview Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'technical', label: 'Technical' },
                      { value: 'hr', label: 'Behavioral / HR' },
                      { value: 'hybrid', label: 'Hybrid (Both)' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setInterviewType(opt.value)}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all duration-300 cursor-pointer ${
                          interviewType === opt.value
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                            : 'border-zinc-200 bg-white/60 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Experience Difficulty Level */}
                <div className="flex flex-col gap-2">
                  <label className="font-bold text-sm text-zinc-800">
                    Expected Experience Level
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'entry', label: 'Entry Level' },
                      { value: 'mid', label: 'Mid Level' },
                      { value: 'senior', label: 'Senior Level' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDifficulty(opt.value)}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all duration-300 cursor-pointer ${
                          difficulty === opt.value
                            ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                            : 'border-zinc-200 bg-white/60 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tips Box */}
                <div className="p-4 rounded-xl bg-white/60 border border-zinc-200 flex gap-3 text-zinc-600 leading-relaxed text-xs">
                  <Info className="w-5 h-5 text-zinc-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-zinc-800 block mb-0.5">Quick Tip:</span>
                    Select <strong className="font-bold text-zinc-900">Hybrid</strong> for a well-rounded rehearsal. You'll answer 5 custom questions based directly on the key skills you listed and the requirements of the job posting.
                  </div>
                </div>

                {/* Launch Button */}
                <button
                  onClick={handleStartInterview}
                  disabled={isGenerating}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 text-white font-extrabold text-sm rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer shadow-md"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white dark:text-zinc-900" />
                      Analyzing details & generating questions...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-white dark:text-zinc-900" />
                      Generate Custom Interview Questions
                    </>
                  )}
                </button>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STATE 2: ACTIVE INTERVIEW SCREEN ==================== */}
      {screen === 'interviewing' && questions.length > 0 && (
        <div className="max-w-4xl mx-auto">
          {/* Header Dashboard panel */}
          <div className="flex items-center justify-between mb-6 p-4 bg-white/70 border border-zinc-200 rounded-2xl text-xs shadow-sm">
            <div className="flex items-center gap-4">
              <span className="font-bold text-zinc-600 uppercase tracking-wider">Mode: <strong className="text-zinc-900">{interviewType}</strong></span>
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
              <span className="font-bold text-zinc-600 uppercase tracking-wider">Level: <strong className="text-zinc-900">{difficulty}</strong></span>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-zinc-900 font-mono font-bold text-sm bg-white py-1.5 px-3 rounded-lg border border-zinc-200 shadow-sm">
                <Clock className="w-4 h-4 text-zinc-600" />
                {formatTime(seconds)}
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-8">
            <div className="flex justify-between text-xs font-bold text-zinc-700 mb-2">
              <span>PROGRESS</span>
              <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
            </div>
            <div className="w-full h-2.5 bg-zinc-200/80 rounded-full overflow-hidden">
              <div 
                className="h-full bg-zinc-900 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Main Question Card */}
          <div className="bg-white/80 border border-zinc-200/80 rounded-2xl p-6 sm:p-8 shadow-sm text-left mb-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 py-1 px-3 bg-zinc-900 text-white rounded-bl-xl font-mono text-[9px] font-extrabold uppercase tracking-widest">
              {questions[currentQuestionIndex].type || 'Question'}
            </div>

            {/* Question Header */}
            <div className="flex items-start gap-4 mb-6">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-900 text-white shrink-0 font-extrabold font-mono">
                Q{currentQuestionIndex + 1}
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 leading-snug">
                  {questions[currentQuestionIndex].question}
                </h2>
                
                {/* Speech read-aloud button */}
                <button
                  type="button"
                  onClick={() => readQuestionAloud(questions[currentQuestionIndex].question)}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-zinc-700 hover:text-zinc-900 cursor-pointer font-bold transition-colors"
                  title="Read question aloud"
                >
                  <Volume2 className="w-4 h-4 text-zinc-700" />
                  Listen to Question
                </button>
              </div>
            </div>

            {/* User Answer Textarea with Voice-to-Text */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-zinc-800 uppercase tracking-wider text-left">
                  Your Answer:
                </label>

                <button
                  type="button"
                  onClick={toggleListening}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs ${
                    isListening
                      ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                      : 'bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300'
                  }`}
                  title={isListening ? 'Click to stop recording' : 'Click to answer with your voice'}
                >
                  {isListening ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                      <MicOff className="w-3.5 h-3.5" />
                      Listening... (Click to Stop)
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-zinc-700" />
                      Speak Answer (Voice-to-Text)
                    </>
                  )}
                </button>
              </div>

              <div className="relative">
                <textarea
                  value={answers[currentQuestionIndex].answer}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  rows={6}
                  className={`w-full p-4 rounded-xl border bg-white text-sm focus:outline-none transition-all text-zinc-900 leading-relaxed font-sans placeholder-zinc-400 font-medium ${
                    isListening
                      ? 'border-rose-400 ring-2 ring-rose-200'
                      : 'border-zinc-300 focus:ring-2 focus:ring-zinc-900'
                  }`}
                  placeholder={isListening ? '🎙️ Listening... speak clearly into your microphone' : 'Type your response here or click "Speak Answer"...'}
                />

                {isListening && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                    Recording live audio...
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center text-[10px] text-zinc-600 font-mono font-bold mt-1">
                <span>{isListening ? 'Speech-to-text active' : ''}</span>
                <span>WORD COUNT: {answers[currentQuestionIndex].answer.trim().split(/\s+/).filter(Boolean).length}</span>
              </div>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-800 font-bold text-xs hover:bg-zinc-100 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {currentQuestionIndex < questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1A1A] text-white font-bold text-xs hover:bg-[#333333] transition-colors cursor-pointer shadow-sm"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmitInterview}
                disabled={isEvaluating}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1A1A1A] text-white font-bold text-xs hover:shadow-sm hover:bg-[#333333] transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {isEvaluating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Submitting answers for grading...
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4" />
                    Finish & Evaluate Interview
                  </>
                )}
              </button>
            )}
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={() => setShowQuitConfirmModal(true)}
              className="text-xs text-zinc-600 hover:text-red-600 font-bold hover:underline cursor-pointer"
            >
              Quit Session & Go Back
            </button>
          </div>
        </div>
      )}

      {/* ==================== STATE 3: RESULTS SCREEN ==================== */}
      {screen === 'results' && evaluation && (
        <div className="max-w-5xl mx-auto">
          
          {/* Main Grid: Score summary & breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch mb-8">
            
            {/* Overall Score Circle (4 columns) */}
            <div className="md:col-span-4 flex flex-col justify-center items-center text-center p-6 bg-white/80 border border-zinc-200 rounded-2xl shadow-sm relative overflow-hidden">
              <div className="absolute top-3 left-3 text-[10px] font-extrabold font-mono text-zinc-500 tracking-wider">PERFORMANCE</div>
              
              {/* Score Circle */}
              <div className="relative flex items-center justify-center w-36 h-36 rounded-full border-[8px] border-zinc-200 mt-4 mb-3">
                {/* Visual colored gauge */}
                <div 
                  className={`absolute inset-0 rounded-full border-[8px] transition-all duration-1000 ${
                    evaluation.overallScore === 0 ? 'border-transparent' : evaluation.overallScore < 50 ? 'border-red-500' : evaluation.overallScore < 75 ? 'border-amber-500' : 'border-emerald-500'
                  }`}
                  style={{ 
                    clipPath: evaluation.overallScore === 0 ? 'none' : `polygon(50% 50%, -50% -50%, ${evaluation.overallScore >= 25 ? '150% -50%' : '50% -50%'}, ${evaluation.overallScore >= 50 ? '150% 150%' : '50% -50%'}, ${evaluation.overallScore >= 75 ? '-50% 150%' : '50% -50%'}, ${evaluation.overallScore === 100 ? '-50% -50%' : '50% -50%'})`
                  }}
                ></div>
                <div className="flex flex-col items-center">
                  <span className="text-4xl font-extrabold text-zinc-900 font-mono leading-none">{evaluation.overallScore}</span>
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">out of 100</span>
                </div>
              </div>

              <div className={`text-sm font-extrabold uppercase mt-2 ${getScoreTextColor(evaluation.overallScore)}`}>
                {evaluation.overallScore === 0 ? 'No Answers Provided' : evaluation.overallScore < 50 ? 'Needs Improvement' : evaluation.overallScore < 75 ? 'Average Fit' : 'Ready to Hire'}
              </div>
            </div>

            {/* Score Breakdown (8 columns) */}
            <div className="md:col-span-8 p-6 bg-white/80 border border-zinc-200 rounded-2xl shadow-sm text-left flex flex-col justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-zinc-800 uppercase tracking-wider mb-5">Metric Analysis</h3>
                
                <div className="flex flex-col gap-4">
                  {/* Technical Depth */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-800 mb-1.5">
                      <span>Technical Proficiency & Depth</span>
                      <span className="text-zinc-900">{evaluation.breakdown.technicalScore}%</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${getProgressColor(evaluation.breakdown.technicalScore)}`}
                        style={{ width: `${evaluation.breakdown.technicalScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Communication */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-800 mb-1.5">
                      <span>Communication Clarity & Tone</span>
                      <span className="text-zinc-900">{evaluation.breakdown.communicationScore}%</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${getProgressColor(evaluation.breakdown.communicationScore)}`}
                        style={{ width: `${evaluation.breakdown.communicationScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* JD Alignment */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-zinc-800 mb-1.5">
                      <span>Job Description Alignment</span>
                      <span className="text-zinc-900">{evaluation.breakdown.alignmentScore}%</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${getProgressColor(evaluation.breakdown.alignmentScore)}`}
                        style={{ width: `${evaluation.breakdown.alignmentScore}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 text-[10px] text-zinc-600 font-bold leading-relaxed border-t border-zinc-200 pt-3">
                Scoring is calibrated specifically for the <strong className="text-zinc-900">{difficulty}</strong> level. Responses are processed and assessed using state-of-the-art semantic grading systems.
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-left">
            {/* Strengths Column */}
            <div className="p-6 bg-emerald-50/90 border border-emerald-300/60 rounded-2xl shadow-sm">
              <h3 className="font-extrabold text-sm text-emerald-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0" />
                Key Highlights & Strengths
              </h3>
              <ul className="flex flex-col gap-2.5 text-xs text-emerald-950 font-medium">
                {evaluation.strengths.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="text-emerald-700 font-bold shrink-0 mt-0.5">•</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas for Improvement */}
            <div className="p-6 bg-amber-50/90 border border-amber-300/60 rounded-2xl shadow-sm">
              <h3 className="font-extrabold text-sm text-amber-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-amber-700 shrink-0" />
                Areas for Improvement
              </h3>
              <ul className="flex flex-col gap-2.5 text-xs text-amber-950 font-medium">
                {evaluation.weaknesses.map((weak, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="text-amber-700 font-bold shrink-0 mt-0.5">•</span>
                    <span>{weak}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Detailed Question Review title */}
          <div className="mb-6 text-left border-b border-zinc-300 pb-3 flex items-center justify-between">
            <h3 className="font-extrabold text-xl text-zinc-900 flex items-center gap-2">
              <Star className="w-5 h-5 text-zinc-900" />
              Detailed Responses Review
            </h3>
            <span className="text-xs text-zinc-600 font-bold tracking-tight">Click cards to expand feedback</span>
          </div>

          {/* Question Review Cards */}
          <div className="flex flex-col gap-3.5 mb-8">
            {evaluation.feedback.map((item, idx) => {
              const qId = item.questionId || (idx + 1);
              const isExpanded = expandedQuestionId === qId;
              const fullQuestionText = questions.find(q => q.id === qId)?.question || questions[idx]?.question || item.question;

              return (
                <div 
                  key={qId}
                  className={`border rounded-2xl overflow-hidden transition-all duration-200 ${
                    isExpanded 
                      ? 'border-zinc-900 shadow-md bg-white' 
                      : 'border-zinc-300 hover:border-zinc-400 bg-white shadow-xs'
                  }`}
                >
                  {/* Card Header */}
                  <div 
                    onClick={() => setExpandedQuestionId(isExpanded ? null : qId)}
                    className={`p-5 flex justify-between gap-4 cursor-pointer select-none bg-white transition-all ${
                      isExpanded ? 'items-start' : 'items-center'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white font-extrabold flex items-center justify-center text-xs shrink-0 shadow-sm mt-0.5">
                        Q{idx + 1}
                      </div>
                      <div className={`font-bold text-sm text-zinc-900 text-left leading-relaxed ${
                        isExpanded ? 'whitespace-normal break-words' : 'truncate pr-4'
                      }`}>
                        {fullQuestionText}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 mt-0.5">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border shadow-xs ${getScoreBg(item.score)} ${getScoreTextColor(item.score)}`}>
                        Score: {item.score}/100
                      </span>
                      <div className="text-zinc-600">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content Panel */}
                  {isExpanded && (
                    <div className="px-5 pb-6 pt-3 border-t border-zinc-200 text-xs text-left leading-relaxed flex flex-col gap-4 font-sans text-zinc-800 bg-zinc-50/70">
                      {/* Full Question Banner */}
                      <div className="bg-zinc-100 p-4 rounded-xl border border-zinc-200 shadow-2xs">
                        <span className="font-extrabold text-[10px] text-zinc-600 uppercase tracking-wider block mb-1">
                          Interview Question
                        </span>
                        <p className="font-bold text-sm text-zinc-950 leading-relaxed text-left whitespace-normal">
                          {fullQuestionText}
                        </p>
                      </div>

                      {/* User's Answer */}
                      <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
                        <span className="font-extrabold text-[10px] text-zinc-500 uppercase tracking-wider block mb-1">Your Submitted Response</span>
                        <p className="whitespace-pre-wrap italic font-semibold text-zinc-900">{item.userAnswer}</p>
                      </div>

                      {/* Critique */}
                      <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
                        <span className="font-extrabold text-[10px] text-zinc-500 uppercase tracking-wider block mb-1">Critique</span>
                        <p className="text-zinc-800 font-medium text-xs leading-relaxed">{item.critique}</p>
                      </div>

                      {/* Suggestions */}
                      <div className="bg-amber-50/80 p-4 rounded-xl border border-amber-200 shadow-xs">
                        <span className="font-extrabold text-[10px] text-amber-900 uppercase tracking-wider block mb-1">Suggestions to improve</span>
                        <p className="text-amber-950 font-semibold text-xs leading-relaxed">{item.suggestions}</p>
                      </div>

                      {/* Recommended Answer */}
                      <div className="bg-zinc-900 text-white p-5 rounded-xl shadow-md border border-zinc-800">
                        <span className="font-bold text-xs text-emerald-400 block mb-2 flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                          Recommended Answer
                        </span>
                        <p className="whitespace-pre-wrap font-normal text-xs leading-relaxed text-zinc-200">{item.modelAnswer}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-center gap-4 mt-8 pb-12">
            <button
              onClick={() => setScreen('setup')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer shadow-sm bg-white dark:bg-black"
            >
              <RefreshCw className="w-4 h-4" />
              Practice Another Interview
            </button>

            <button
              onClick={handleExportPDF}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-900 text-white font-bold text-xs hover:bg-zinc-800 transition-all cursor-pointer shadow-md active:scale-95"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              Download PDF Performance Report
            </button>
          </div>

        </div>
      )}

      {/* In-UI Confirmation Modal: Unanswered Questions */}
      {showUnansweredConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-left animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5 mb-3.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Unanswered Questions Detected</h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  You have <b className="text-amber-400">{answers.filter(a => !a.answer.trim()).length}</b> unanswered question(s).
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed mb-6 bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
              Skipped questions will receive a score of <b className="text-rose-400">0</b> and will directly lower your overall interview rating. Would you like to review them or submit anyway?
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowUnansweredConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Keep Answering
              </button>
              <button
                onClick={() => {
                  setShowUnansweredConfirmModal(false);
                  executeSubmitInterview();
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                Submit & Score Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-UI Confirmation Modal: Quit Interview */}
      {showQuitConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-left animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5 mb-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Quit Current Interview?</h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">Session progress will be lost.</p>
              </div>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed mb-6 bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
              Are you sure you want to quit? Any answers recorded during this session will be discarded.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowQuitConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Stay in Interview
              </button>
              <button
                onClick={() => {
                  setShowQuitConfirmModal(false);
                  setScreen('setup');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                Quit Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
