import type { Resume, JobApplication } from './types';

export const mockResumes: Resume[] = [
  {
    id: 'res-1',
    title: 'Senior Software Engineer - Tech Resume',
    updatedAt: '2026-08-01',
    selectedTemplate: 'tech',
    accentColor: '#6366f1', // Indigo
    fontSize: 'base',
    personalInfo: {
      fullName: 'Alex Morgan',
      jobTitle: 'Senior Software Engineer',
      email: 'alex.morgan@devmail.com',
      phone: '+1 (555) 019-2834',
      location: 'San Francisco, CA',
      website: 'alexmorgan.dev',
      linkedin: 'linkedin.com/in/alexmorgan',
      github: 'github.com/alexmorgan',
      summary: 'Passionate Senior Software Engineer with over 6 years of experience building high-performance web applications and distributed systems. Expert in React, TypeScript, Node.js, and Cloud architectures (AWS/GCP). Proven track record of mentoring developers, optimizing system performance by 40%, and driving agile team execution.'
    },
    experience: [
      {
        id: 'exp-1-1',
        company: 'CloudScale Technologies',
        position: 'Senior Software Engineer',
        location: 'San Francisco, CA',
        startDate: '2023-03',
        endDate: 'Present',
        current: true,
        description: 'Led the migration of a legacy monolithic service into a serverless microservices architecture on AWS, reducing operational overhead by 30%.\nArchitected a real-time collaborative editor dashboard using React, WebSockets, and Redis, resulting in a 50% increase in user engagement.\nMentored 4 junior engineers, established TypeScript best practices, and set up a robust CI/CD pipeline reducing deployment cycle time by 20%.'
      },
      {
        id: 'exp-1-2',
        company: 'AppForge Studio',
        position: 'Full Stack Engineer',
        location: 'Oakland, CA',
        startDate: '2020-06',
        endDate: '2023-02',
        current: false,
        description: 'Developed and maintained core features of a SaaS platform utilizing React, Node.js, and PostgreSQL.\nOptimized SQL queries and implemented Redis caching, leading to a 45% latency improvement in dashboard APIs.\nCollaborated closely with UX designers to build an accessible, reusable component library conforming to WCAG standards.'
      }
    ],
    education: [
      {
        id: 'edu-1-1',
        institution: 'University of California, Berkeley',
        degree: 'Bachelor of Science',
        fieldOfStudy: 'Computer Science',
        startDate: '2016-09',
        endDate: '2020-05',
        description: 'Graduated with Honors. Specialization in Software Engineering and Database Systems. TA for Intro to Data Structures.'
      }
    ],
    projects: [
      {
        id: 'proj-1-1',
        name: 'DevFlow CMS',
        role: 'Creator & Maintainer',
        description: 'An open-source developer-focused CMS powered by React, Tailwind CSS, and GraphQL. Handles over 15k monthly active users.',
        technologies: ['React', 'TypeScript', 'Tailwind CSS', 'GraphQL', 'Node.js'],
        link: 'devflow-cms.io'
      },
      {
        id: 'proj-1-2',
        name: 'FastAPI Redis Cache',
        role: 'Contributor',
        description: 'A lightweight async caching middleware for Python FastAPI. Received over 1,200 GitHub stars and used by several tech firms.',
        technologies: ['Python', 'FastAPI', 'Redis', 'Docker'],
        link: 'github.com/packages/fastapi-redis-cache'
      }
    ],
    skills: [
      { id: 'sk-1', name: 'TypeScript / JavaScript', category: 'Frontend' },
      { id: 'sk-2', name: 'React / Next.js', category: 'Frontend' },
      { id: 'sk-3', name: 'Tailwind CSS / HTML5 / CSS3', category: 'Frontend' },
      { id: 'sk-4', name: 'Node.js / Express', category: 'Backend' },
      { id: 'sk-5', name: 'PostgreSQL / MongoDB / Redis', category: 'Backend' },
      { id: 'sk-6', name: 'GraphQL / REST APIs', category: 'Backend' },
      { id: 'sk-7', name: 'Amazon Web Services (AWS)', category: 'DevOps & Tools' },
      { id: 'sk-8', name: 'Docker / CI/CD Pipelines', category: 'DevOps & Tools' },
      { id: 'sk-9', name: 'Git / Agile / System Design', category: 'Soft Skills' }
    ],
    certifications: [
      { id: 'cert-1-1', name: 'AWS Certified Solutions Architect – Associate', issuer: 'Amazon Web Services', date: '2024-11' },
      { id: 'cert-1-2', name: 'Certified ScrumMaster (CSM)', issuer: 'Scrum Alliance', date: '2022-08' }
    ],
    languages: [
      { id: 'lang-1-1', name: 'English', proficiency: 'Native' },
      { id: 'lang-1-2', name: 'Spanish', proficiency: 'Conversational' }
    ]
  },
  {
    id: 'res-2',
    title: 'Senior Marketing Director - Executive Resume',
    updatedAt: '2026-07-28',
    selectedTemplate: 'executive',
    accentColor: '#b45309', // Amber-700
    fontSize: 'lg',
    personalInfo: {
      fullName: 'Sophia Henderson',
      jobTitle: 'Senior Marketing Director',
      email: 'sophia.henderson@growthmail.com',
      phone: '+1 (555) 014-9988',
      location: 'New York, NY',
      website: 'sophiahenderson.com',
      linkedin: 'linkedin.com/in/sophiahenderson',
      github: '',
      summary: 'Dynamic and results-driven Marketing Professional with 8+ years of expertise steering digital marketing strategy, brand positioning, and cross-functional teams. Proven champion in accelerating sales growth, scaling advertising ROI by 150%, and managing multi-million dollar budgets. Strategic thinker with a sharp focus on data-driven growth marketing.'
    },
    experience: [
      {
        id: 'exp-2-1',
        company: 'Aura Digital Brands',
        position: 'Director of Growth Marketing',
        location: 'New York, NY',
        startDate: '2023-01',
        endDate: 'Present',
        current: true,
        description: 'Direct a high-performing marketing team of 12 specialists overseeing SEO, PPC, email, and social acquisition strategies.\nManaged a $3.2M annual marketing budget, driving customer acquisition costs (CAC) down by 18% while expanding market share.\nLaunched a multi-channel branding campaign that generated $15M in qualified pipeline within the first 6 months.'
      },
      {
        id: 'exp-2-2',
        company: 'Vortex Tech',
        position: 'Growth Marketing Manager',
        location: 'Boston, MA',
        startDate: '2019-03',
        endDate: '2022-12',
        current: false,
        description: 'Led paid advertising campaigns across Google, Meta, and LinkedIn, maintaining an average ROAS of 3.8x.\nImplemented advanced funnel attribution tracking, improving lead conversion rates from landing pages by 25%.\nSpearheaded a customer referral initiative that increased word-of-mouth subscriptions by 40% year-over-year.'
      }
    ],
    education: [
      {
        id: 'edu-2-1',
        institution: 'Columbia Business School',
        degree: 'Master of Business Administration (MBA)',
        fieldOfStudy: 'Marketing & Strategic Management',
        startDate: '2017-09',
        endDate: '2019-05',
        description: 'President of Columbia Marketing Association. Case competition winner in B2B growth strategy.'
      },
      {
        id: 'edu-2-2',
        institution: 'Boston University',
        degree: 'Bachelor of Science',
        fieldOfStudy: 'Communications & Public Relations',
        startDate: '2013-09',
        endDate: '2017-05',
        description: 'Magna Cum Laude. Editor-in-Chief of BU Daily News, PR Coordinator for BU Student Union.'
      }
    ],
    projects: [
      {
        id: 'proj-2-1',
        name: 'Brand Re-Launch 2024',
        role: 'Project Lead',
        description: 'Oversaw complete corporate identity and messaging refresh for Aura Digital Brands, resulting in a 35% increase in organic web traffic and positive media features.',
        technologies: ['Brand Strategy', 'Market Research', 'SEO', 'PR Outreach'],
        link: 'auradigital.com/relaunch'
      }
    ],
    skills: [
      { id: 'sk-2-1', name: 'Digital & Growth Marketing Strategy', category: 'Core Expertise' },
      { id: 'sk-2-2', name: 'Budget Optimization & ROI Modeling', category: 'Core Expertise' },
      { id: 'sk-2-3', name: 'SEO / SEM & Paid Acquisition', category: 'Marketing Tools' },
      { id: 'sk-2-4', name: 'Google Analytics, HubSpot & Salesforce', category: 'Marketing Tools' },
      { id: 'sk-2-5', name: 'Team Leadership & Cross-Functional Collaboration', category: 'Leadership' },
      { id: 'sk-2-6', name: 'A/B Testing & Funnel Optimization', category: 'Core Expertise' }
    ],
    certifications: [
      { id: 'cert-2-1', name: 'Inbound Marketing Certified', issuer: 'HubSpot Academy', date: '2024-02' },
      { id: 'cert-2-2', name: 'Google Ads Search Certification', issuer: 'Google Digital Academy', date: '2025-06' }
    ],
    languages: [
      { id: 'lang-2-1', name: 'English', proficiency: 'Native' },
      { id: 'lang-2-2', name: 'French', proficiency: 'Fluent' },
      { id: 'lang-2-3', name: 'German', proficiency: 'Basic' }
    ]
  }
];

export const mockApplications: JobApplication[] = [
  {
    id: 'app-1',
    company: 'Stripe',
    position: 'Senior Frontend Engineer',
    dateApplied: '2026-07-29',
    status: 'Interview',
    resumeId: 'res-1',
    salary: '$180,000 - $210,000',
    notes: 'Had a screening call with Recruiter Sarah. Technical screen scheduled for August 10th focusing on system design & custom hook patterns.'
  },
  {
    id: 'app-2',
    company: 'OpenAI',
    position: 'Full Stack Developer - Research Products',
    dateApplied: '2026-07-15',
    status: 'Applied',
    resumeId: 'res-1',
    salary: '$200,000 - $260,000',
    notes: 'Applied via employee referral from David. Looking for React/TypeScript expertise with interest in agentic UI.'
  },
  {
    id: 'app-3',
    company: 'Netflix',
    position: 'Director of Growth Marketing',
    dateApplied: '2026-07-30',
    status: 'Applied',
    resumeId: 'res-2',
    salary: '$300,000 - $350,000',
    notes: 'Submitted customized resume tailoring marketing ROI and retention campaigns. Followed up with Hiring Manager on LinkedIn.'
  },
  {
    id: 'app-4',
    company: 'Anthropic',
    position: 'Staff Engineer - Interfaces',
    dateApplied: '2026-06-10',
    status: 'Rejected',
    resumeId: 'res-1',
    salary: '$220,000 - $280,000',
    notes: 'Went through 4 rounds. Got rejected at the final round. Feedback: Strong frontend capabilities but they went with someone with deeper compiler experience.'
  },
  {
    id: 'app-5',
    company: 'Figma',
    position: 'Senior Product Marketer',
    dateApplied: '2026-07-22',
    status: 'Offer',
    resumeId: 'res-2',
    salary: '$190,000 + Equity',
    notes: 'Offer received! Reviewing equity package and benefits. Decision needed by August 8th.'
  }
];

export const emptyResume = (id: string): Resume => ({
  id,
  title: 'Untitled Resume',
  updatedAt: new Date().toISOString().split('T')[0],
  selectedTemplate: 'minimalist',
  accentColor: '#1e293b', // Slate
  fontSize: 'base',
  personalInfo: {
    fullName: '',
    jobTitle: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
    summary: ''
  },
  experience: [],
  education: [],
  projects: [],
  skills: [],
  certifications: [],
  languages: []
});
