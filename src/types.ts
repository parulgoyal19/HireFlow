export interface PersonalInfo {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  summary: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string; // newline separated for bullet points
}

export interface Project {
  id: string;
  name: string;
  role: string;
  description: string;
  technologies: string[];
  link: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string; // e.g. Frontend, Backend, Tools, Soft Skills
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface Language {
  id: string;
  name: string;
  proficiency: string; // e.g. Native, Fluent, Conversational
}

export type TemplateType = 'minimalist' | 'tech' | 'executive';

export interface Resume {
  id: string;
  title: string; // e.g. "Software Engineer Resume 2026"
  updatedAt: string;
  personalInfo: PersonalInfo;
  education: Education[];
  experience: Experience[];
  projects: Project[];
  skills: Skill[];
  certifications: Certification[];
  languages: Language[];
  selectedTemplate: TemplateType;
  accentColor: string; // hex code
  fontSize: 'sm' | 'base' | 'lg';
}

export interface JobApplication {
  id: string;
  company: string;
  position: string;
  dateApplied: string;
  status: 'Applied' | 'Interview' | 'Offer' | 'Rejected';
  resumeId: string;
  salary?: string;
  notes?: string;
}

export interface ATSHistoryItem {
  id: string;
  resumeName: string;
  targetRole: string;
  score: number;
  date: string;
}

export interface InterviewHistoryItem {
  id: string;
  resumeName: string;
  jobTitle: string;
  category: string;
  score: number;
  date: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: string;
}

export interface CopilotContext {
  currentScreen?: string;
  targetRole?: string;
  resumeText?: string;
  jobDescription?: string;
  latestScore?: number;
  latestInterviewScore?: number;
  latestInterviewRole?: string;
  latestInterviewCategory?: string;
  missingKeywords?: string[];
  activeApplicationsCount?: number;
}
