const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check routes for hosting platforms (Render, Cloud Run, etc.)
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'HireFlow API' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Multer setup (in-memory file storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Helper: Parse PDF text
async function parsePdf(buffer) {
  try {
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to parse PDF file');
  }
}

// Helper: Call Groq API as secondary / fallback LLM
async function callGroq(prompt, systemInstruction = 'You are an expert AI assistant that always returns strictly valid JSON.') {
  const groqApiKey = process.env.GROQ_API_KEY;
  if (!groqApiKey || !groqApiKey.trim()) {
    throw new Error('GROQ_API_KEY is not configured in .env');
  }

  // Candidate models available on user's Groq tier
  const modelsToTry = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile'];
  let lastError = null;

  for (const model of modelsToTry) {
    try {
      console.log(`Attempting Groq call with model: ${model}...`);
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqApiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.warn(`Groq model ${model} failed (${response.status}): ${errText}`);
        lastError = new Error(`Groq model ${model} returned HTTP ${response.status}: ${errText}`);
        continue;
      }

      const data = await response.json();
      const rawContent = data.choices?.[0]?.message?.content?.trim() || '{}';
      return JSON.parse(rawContent);
    } catch (err) {
      console.warn(`Groq request error with ${model}:`, err.message || err);
      lastError = err;
    }
  }

  throw lastError || new Error('All Groq candidate models failed');
}

// Fallback matching analyzer (simulation mode)
function simulateAnalysis(resumeText, jobDescription) {
  const jdLower = jobDescription.toLowerCase();
  const resumeLower = resumeText.toLowerCase();

  const keywords = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'AWS', 'GCP', 'Docker', 'Kubernetes',
    'PostgreSQL', 'MongoDB', 'Redis', 'SQL', 'GraphQL', 'REST API', 'CI/CD', 'Git', 'Agile', 'Scrum',
    'System Design', 'Microservices', 'Tailwind CSS', 'Figma', 'SEO', 'PPC', 'Growth Marketing', 
    'A/B Testing', 'HubSpot', 'Salesforce', 'Google Analytics', 'Budgeting', 'Project Management',
    'Team Leadership', 'Brand Strategy', 'Product Development', 'Data Analysis', 'HTML5', 'CSS3', 
    'Redux', 'Next.js', 'Express', 'FastAPI', 'Machine Learning', 'API Design'
  ];

  const matched = [];
  const missing = [];

  keywords.forEach(word => {
    const wordLower = word.toLowerCase();
    const isRequested = jdLower.includes(wordLower);
    const isProvided = resumeLower.includes(wordLower);

    if (isRequested) {
      if (isProvided) {
        matched.push(word);
      } else {
        missing.push(word);
      }
    }
  });

  const baseScore = jdLower.length > 20 ? 40 : 20;
  const matchPercent = matched.length / (matched.length + missing.length || 1);
  const calculatedScore = Math.min(95, Math.round(baseScore + matchPercent * 55));

  const hasLinkedin = resumeLower.includes('linkedin');
  
  const formattingWarnings = [
    'Action Verbs: Some bullet points do not start with key action verbs (e.g. "Led", "Optimized", "Architected").'
  ];
  if (!hasLinkedin) {
    formattingWarnings.unshift('LinkedIn Link: Adding a LinkedIn URL increases employer response rates by 26% (None detected).');
  }

  const achievements = [
    'Contact Info: Essential contact details are parsed correctly.',
    'ATS Compliance: Document has clean headers and simple layout structures.'
  ];
  if (hasLinkedin) {
    achievements.unshift('LinkedIn Link: Professional LinkedIn profile link detected.');
  }

  return {
    score: calculatedScore,
    matchedKeywords: matched.slice(0, 12),
    missingKeywords: missing.slice(0, 10),
    formattingWarnings,
    achievements,
    summary: '[Simulation Mode - No Gemini API Key Detected] Your profile displays solid competencies. However, you can secure a higher ATS score by explicitly writing the missing keywords (e.g. ' + (missing.slice(0, 3).join(', ') || 'specific tech skills') + ') into your summary or work experience bullet points.'
  };
}

// Analyze Endpoint
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  try {
    const { jobDescription } = req.body;
    
    if (!jobDescription || !jobDescription.trim()) {
      return res.status(400).json({ error: 'Job description is required' });
    }

    let resumeText = '';

    if (req.file) {
      const mime = req.file.mimetype;
      const buffer = req.file.buffer;

      if (mime === 'application/pdf') {
        resumeText = await parsePdf(buffer);
      } else if (mime === 'text/plain') {
        resumeText = buffer.toString('utf-8');
      } else {
        return res.status(400).json({ error: 'Unsupported file type. Please upload a PDF or TXT file.' });
      }
    } else {
      resumeText = req.body.resumeText || '';
      if (!resumeText.trim()) {
        return res.status(400).json({ error: 'Resume file or resume text is required' });
      }
    }

    const systemPrompt = `
You are an expert ATS (Applicant Tracking System) optimization specialist and senior technical recruiter.
Thoroughly analyze the candidate's resume text against the provided job description.

Candidate Resume:
"""
${resumeText}
"""

Target Job Description:
"""
${jobDescription}
"""

Evaluate compatibility, keyword alignment, formatting standards, and role relevance.
Return strictly valid JSON adhering exactly to this structure:
{
  "score": (integer between 0 and 100 representing realistic ATS match percentage),
  "matchedKeywords": (array of strings, matching hard skills, frameworks, competencies present in both),
  "missingKeywords": (array of strings, high-priority skills or qualifications from JD absent from resume),
  "formattingWarnings": (array of strings, actionable feedback on layout, bullet structures, readability, or metrics),
  "achievements": (array of strings, strong achievements and highlights identified in candidate profile),
  "summary": (string, 2 to 3 well-written paragraphs providing clear, prioritized advice on how to improve this resume for this job)
}
`;

    // Call Gemini API if Key is present
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.log('No GEMINI_API_KEY found. Running in simulation mode...');
      const fallbackResult = simulateAnalysis(resumeText, jobDescription);
      return res.json(fallbackResult);
    }

    try {
      console.log('Querying Gemini LLM (gemini-3.5-flash)...');
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash',
        generationConfig: {
          responseMimeType: 'application/json'
        }
      });

      const result = await model.generateContent(systemPrompt);
      let rawText = result.response.text().trim();

      // Strip markdown formatting if the model returned it
      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      const parsedAnalysis = JSON.parse(rawText);
      return res.json({ ...parsedAnalysis, resumeText, provider: 'gemini' });

    } catch (apiErr) {
      console.warn('Gemini API call failed:', apiErr.message || apiErr);

      // 2. Try Groq (Llama 3.3 70B) if configured
      if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) {
        try {
          console.log('Falling back to Groq (llama-3.3-70b-versatile)...');
          const groqAnalysis = await callGroq(
            systemPrompt,
            'You are an expert ATS optimization specialist and senior technical recruiter. Return strictly valid JSON.'
          );
          return res.json({ ...groqAnalysis, resumeText, provider: 'groq' });
        } catch (groqErr) {
          console.warn('Groq fallback also failed:', groqErr.message || groqErr);
        }
      }

      // 3. Fallback to Simulation Mode if all network LLMs fail
      const fallbackResult = simulateAnalysis(resumeText, jobDescription);
      
      let friendlyError = 'An unexpected API error occurred.';
      const errMsg = (apiErr.message || '').toLowerCase();
      if (errMsg.includes('quota') || errMsg.includes('rate limit') || errMsg.includes('429')) {
        friendlyError = 'Gemini API free tier quota or rate limit has been exceeded. Please wait a moment and retry.';
      } else if (errMsg.includes('api key') || errMsg.includes('key not found') || errMsg.includes('400')) {
        friendlyError = 'API key validation failed. Please check the backend .env configuration.';
      } else {
        friendlyError = apiErr.message || String(apiErr);
      }
      
      fallbackResult.summary = `[AI Simulation Fallback Mode] ${fallbackResult.summary}\n\n(Notice: ${friendlyError})`;
      return res.json({ ...fallbackResult, resumeText, provider: 'simulation' });
    }

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Server error during analysis process' });
  }
});

// --- Interview Section Code ---

// Fallback: Generate mock questions in simulation mode
function simulateQuestions(resumeText, jobDescription, interviewType, difficulty) {
  const techKeywords = ['react', 'typescript', 'javascript', 'node.js', 'python', 'aws', 'docker', 'system design', 'sql', 'mongodb', 'redux', 'next.js', 'tailwind'];
  const resumeLower = (resumeText || '').toLowerCase();
  const jdLower = (jobDescription || '').toLowerCase();
  
  const foundTech = techKeywords.filter(k => resumeLower.includes(k) && jdLower.includes(k));
  const tech1 = foundTech[0] || 'software development';
  const tech2 = foundTech[1] || 'system design';

  const levelStr = difficulty ? difficulty.charAt(0).toUpperCase() + difficulty.slice(1) : 'Mid';

  const defaultTechQuestions = [
    {
      id: 1,
      question: `As a ${levelStr}-level candidate, how do you handle state management and performance optimization when using tools like ${tech1}? Please explain based on your experience.`,
      type: 'technical'
    },
    {
      id: 2,
      question: `In the job description, there is a strong focus on building scalable systems. Can you describe a time when you designed an architecture or used ${tech2} to solve a complex engineering bottleneck?`,
      type: 'technical'
    },
    {
      id: 3,
      question: `How do you approach debugging difficult asynchronous memory leaks or race conditions in a production environment?`,
      type: 'technical'
    },
    {
      id: 4,
      question: `How do you ensure your code matches quality standards, write comprehensive unit and integration tests, and fit into a CI/CD workflow?`,
      type: 'technical'
    },
    {
      id: 5,
      question: `Can you explain the differences between monolithic and microservice architectures, and when you would recommend migrating to the latter?`,
      type: 'technical'
    },
    {
      id: 6,
      question: `How do you secure web applications and API endpoints against top vulnerabilities (like OWASP Top 10, CSRF, and XSS)?`,
      type: 'technical'
    },
    {
      id: 7,
      question: `What are your database optimization strategies (indexing, query refactoring) when handling slow write or read queries?`,
      type: 'technical'
    },
    {
      id: 8,
      question: `How do you implement caching strategies (e.g. using Redis or browser storage) to scale client and server operations?`,
      type: 'technical'
    },
    {
      id: 9,
      question: `What is your approach to containerization (e.g., Docker) and what are the deployment advantages of Infrastructure as Code?`,
      type: 'technical'
    },
    {
      id: 10,
      question: `How do you design a real-time bi-directional messaging or notification architecture using technologies like WebSockets or SSE?`,
      type: 'technical'
    }
  ];

  const defaultHrQuestions = [
    {
      id: 1,
      question: "What is your leadership style when mentoring junior developers or collaborating with cross-functional stakeholders?",
      type: 'hr'
    },
    {
      id: 2,
      question: "How do you handle constructive criticism and feedback on your code reviews or design documents?",
      type: 'hr'
    },
    {
      id: 3,
      question: "Describe a situation where you had to work under a tight deadline with incomplete requirements. How did you manage it?",
      type: 'hr'
    },
    {
      id: 4,
      question: "Tell me about a time you had a significant disagreement with a product manager or team member regarding technical implementation. How did you resolve it?",
      type: 'hr'
    },
    {
      id: 5,
      question: `Based on your resume and this job description, why do you believe you are the ideal fit for this role, and what are you looking for in your next team?`,
      type: 'hr'
    },
    {
      id: 6,
      question: "Describe a failure you experienced in a past engineering project. What did you learn and how did you recover?",
      type: 'hr'
    },
    {
      id: 7,
      question: "How do you prioritize your daily tasks and backlog tickets when you are assigned multiple urgent items?",
      type: 'hr'
    },
    {
      id: 8,
      question: "How do you keep yourself updated with the fast-evolving tech ecosystem, frameworks, and security advisories?",
      type: 'hr'
    },
    {
      id: 9,
      question: "Tell me about a time you had to learn a completely new tool or programming language very quickly to solve a team problem.",
      type: 'hr'
    },
    {
      id: 10,
      question: "How do you foster an inclusive, supportive, and highly collaborative environment within your engineering team?",
      type: 'hr'
    }
  ];

  if (interviewType === 'technical') {
    return { questions: defaultTechQuestions };
  } else if (interviewType === 'hr') {
    return { questions: defaultHrQuestions };
  } else {
    // hybrid (5 technical, 5 behavioral)
    return {
      questions: [
        defaultTechQuestions[0],
        defaultTechQuestions[1],
        defaultTechQuestions[2],
        defaultTechQuestions[6],
        defaultTechQuestions[4],
        defaultHrQuestions[2],
        defaultHrQuestions[3],
        defaultHrQuestions[4],
        defaultHrQuestions[5],
        { id: 10, question: `How do you balance technical debt against the pressure to deliver new business features rapidly in a high-growth environment?`, type: 'hybrid' }
      ]
    };
  }
}

// Fallback: Generate mock evaluation in simulation mode
function generateContextualModelAnswer(questionText) {
  const q = (questionText || '').toLowerCase();

  if (q.includes('jwt') || q.includes('token') || q.includes('auth')) {
    return 'In my project, I implemented JWT authentication by signing tokens upon login using jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: "1h" }). On the client side, the token is stored in HttpOnly, Secure cookies to protect against XSS attacks. For protected endpoints, an Express authorization middleware extracts the token from req.headers.authorization, verifies it with jwt.verify(), and attaches the decoded payload to req.user before passing execution to next().';
  }
  if (q.includes('state') || q.includes('redux') || q.includes('context')) {
    return 'I manage state based on scope and update frequency. Local component state (like modals and form inputs) is handled with useState or useReducer. For shared application data, I use Redux Toolkit slices with memoized selectors to avoid unnecessary re-renders. For server-state caching and synchronization, I utilize RTK Query or TanStack Query, isolating asynchronous API caching from client UI state.';
  }
  if (q.includes('api') || q.includes('rest') || q.includes('endpoint') || q.includes('node') || q.includes('express')) {
    return 'I architect Node/Express APIs following a layered Controller-Service-Repository pattern. Routes handle schema validation with tools like Zod, controllers extract request parameters, services execute core business logic, and repositories interact with the database. I implement centralized error middleware and rate limiting to ensure reliability and security.';
  }
  if (q.includes('database') || q.includes('sql') || q.includes('query') || q.includes('mongo') || q.includes('postgres')) {
    return 'To optimize database performance, I profile slow queries with EXPLAIN ANALYZE and apply composite or b-tree indexes on high-cardinality filter columns. In relational databases, I mitigate N+1 query issues using eager joins and connection pooling via PgBouncer. For high-read traffic, I add Redis caching to offload database pressure.';
  }
  if (q.includes('docker') || q.includes('deploy') || q.includes('ci/cd') || q.includes('cloud') || q.includes('aws')) {
    return 'I containerize applications using multi-stage Dockerfiles to minimize production image size and exclude development dependencies. In GitHub Actions CI/CD pipelines, automated tests and linting run on every pull request. Once merged, the image is tagged with the git commit SHA and deployed using rolling updates to ensure zero downtime.';
  }
  if (q.includes('conflict') || q.includes('disagreement') || q.includes('feedback')) {
    return 'When handling technical disagreements, I prioritize data and user impact over personal preference. For example, during a debate on whether to use React Context vs Redux Toolkit, I created a lightweight benchmark demonstrating component re-render frequency. The objective data helped our team align quickly on using Context for themes and Redux for high-frequency application data.';
  }
  return 'In my previous experience, I approached this by first clarifying requirements with stakeholders, architecting a modular solution using our team’s core stack, and implementing comprehensive unit and integration tests. This ensured seamless delivery, high maintainability, and measurable performance gains.';
}

function generateContextualSuggestions(questionText) {
  const q = (questionText || '').toLowerCase();

  if (q.includes('jwt') || q.includes('auth')) {
    return 'Explicitly mention token signing (jwt.sign), expiration policies, storing tokens in HttpOnly cookies, and how authorization middleware verifies headers.';
  }
  if (q.includes('state') || q.includes('react')) {
    return 'Discuss performance considerations: explain how to avoid excessive re-renders using memoized selectors and separating server state from local UI state.';
  }
  if (q.includes('api') || q.includes('node')) {
    return 'Highlight architecture best practices: request validation, separating route controllers from business services, and centralized error handling.';
  }
  if (q.includes('database') || q.includes('sql')) {
    return 'Include specific optimization techniques: query indexing, analyzing execution plans with EXPLAIN, and connection pooling.';
  }
  return 'Structure your answer using the STAR method (Situation, Task, Action, Result) and include specific technical tools and measurable outcomes.';
}

function simulateEvaluation(answers) {
  let totalWords = 0;
  const feedback = answers.map((ans) => {
    const wordCount = (ans.answer || '').trim().split(/\s+/).filter(Boolean).length;
    totalWords += wordCount;

    let score = 50;
    let critique = '';
    let suggestions = generateContextualSuggestions(ans.question);
    let modelAnswer = generateContextualModelAnswer(ans.question);

    if (wordCount === 0) {
      score = 0;
      critique = 'This question was left unanswered.';
    } else if (wordCount < 10) {
      score = 40;
      critique = 'Your answer is extremely brief and lacks technical depth or context.';
    } else if (wordCount < 30) {
      score = 70;
      critique = 'Solid response, but incorporating more specific implementation details or quantifiable results would make it stronger.';
    } else {
      score = Math.min(95, 78 + Math.floor(Math.random() * 15));
      critique = 'Excellent response! You demonstrated clear domain knowledge, structured articulation, and relevant technical concepts.';
    }

    return {
      questionId: ans.id,
      question: ans.question,
      userAnswer: ans.answer || '[No Answer Provided]',
      score: score,
      critique: critique,
      suggestions: suggestions,
      modelAnswer: modelAnswer
    };
  });

  const totalQuestions = feedback.length || 1;
  const answeredList = feedback.filter(f => f.score > 0);
  const sumScores = feedback.reduce((acc, curr) => acc + curr.score, 0);
  const overallScore = Math.round(sumScores / totalQuestions);

  if (answeredList.length === 0 || overallScore === 0) {
    return {
      overallScore: 0,
      breakdown: {
        technicalScore: 0,
        communicationScore: 0,
        alignmentScore: 0
      },
      strengths: [
        'No responses provided. Complete the questions to receive an assessment of your strengths.'
      ],
      weaknesses: [
        'All questions were left blank. Please provide written answers using the STAR method (Situation, Task, Action, Result) to receive scoring and AI critique.'
      ],
      feedback
    };
  }

  const technicalScore = Math.max(5, Math.min(98, overallScore - 2 + Math.floor(Math.random() * 5)));
  const communicationScore = Math.max(5, Math.min(98, overallScore - 1 + Math.floor(Math.random() * 4)));
  const alignmentScore = Math.max(5, Math.min(98, overallScore + 1 - Math.floor(Math.random() * 4)));

  const strengths = [
    'Structured thinking: You structure your answers well using developer terminology.',
    'Core concepts: You show familiarity with key modern concepts.'
  ];

  const weaknesses = [
    'Quantifiable impact: You should include more metrics (%, $, time saved) to prove your achievements.',
    'STAR method completeness: Some answers miss explaining the exact business outcome or metrics.'
  ];

  return {
    overallScore,
    breakdown: {
      technicalScore,
      communicationScore,
      alignmentScore
    },
    strengths,
    weaknesses,
    feedback
  };
}

// Generate interview questions
app.post('/api/interview/generate', upload.single('resume'), async (req, res) => {
  try {
    const { jobDescription, interviewType = 'hybrid', difficulty = 'mid' } = req.body;

    if (!jobDescription || !jobDescription.trim()) {
      return res.status(400).json({ error: 'Job description is required' });
    }

    let resumeText = '';

    if (req.file) {
      const mime = req.file.mimetype;
      const buffer = req.file.buffer;

      if (mime === 'application/pdf') {
        resumeText = await parsePdf(buffer);
      } else if (mime === 'text/plain') {
        resumeText = buffer.toString('utf-8');
      } else {
        return res.status(400).json({ error: 'Unsupported file type. Please upload a PDF or TXT file.' });
      }
    } else {
      // Allow fallback to body text resume if they didn't upload a file (e.g. selected saved resume)
      resumeText = req.body.resumeText || '';
      if (!resumeText.trim()) {
        return res.status(400).json({ error: 'Resume file or resume text is required' });
      }
    }

    const systemPrompt = `
You are an elite hiring manager and interviewer. Your goal is to analyze the candidate's resume and the job description, and generate EXACTLY 10 highly realistic interview questions.
The questions must be customized based on:
- Candidate's experience, achievements, and specific projects from their resume.
- Responsibilities, tech stack, and qualifications mentioned in the job description.
- The requested interview type: "${interviewType}" (technical, hr, or hybrid).
- The difficulty level: "${difficulty}" (entry, mid, or senior).

Interview Type Guidance:
- 'technical': Focus on practical architectural choices, problem-solving, tech stack nuances, debugging, and framework knowledge based on both their resume and JD.
- 'hr': Focus on behavioral questions, team collaboration, leadership, conflicts, and culture alignment relative to the role.
- 'hybrid': Exactly 5 technical and 5 behavioral questions.

CRITICAL RULES:
1. Ground each question directly in real projects and technologies found in the resume. Never ask generic questions or awkward phrases like "tools like software development".
2. You MUST return EXACTLY 10 questions numbered with ids 1 through 10.

Resume Text:
"""
${resumeText}
"""

Job Description:
"""
${jobDescription}
"""

Return strictly valid JSON in this exact structure:
{
  "questions": [
    {
      "id": 1,
      "question": "The question text here...",
      "type": "technical"
    }
  ]
}
`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.log('No GEMINI_API_KEY found. Generating questions in simulation mode...');
      const fallbackQuestions = simulateQuestions(resumeText, jobDescription, interviewType, difficulty);
      return res.json({ ...fallbackQuestions, resumeText });
    }

    try {
      console.log('Generating questions via Gemini (gemini-3.5-flash)...');
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash',
        generationConfig: {
          responseMimeType: 'application/json'
        }
      });

      const result = await model.generateContent(systemPrompt);
      let rawText = result.response.text().trim();

      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      let parsedQuestions = JSON.parse(rawText);
      if (!parsedQuestions.questions || !Array.isArray(parsedQuestions.questions)) {
        parsedQuestions = { questions: [] };
      }

      // Re-index questions cleanly to ensure consecutive IDs 1 to N
      parsedQuestions.questions = parsedQuestions.questions.map((q, idx) => ({
        id: idx + 1,
        question: q.question,
        type: q.type || 'technical'
      }));

      return res.json({ ...parsedQuestions, resumeText, provider: 'gemini' });

    } catch (apiErr) {
      console.warn('Gemini API call failed for question generation:', apiErr.message || apiErr);

      // 2. Try Groq (Llama 3.3 70B) if configured
      if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) {
        try {
          console.log('Falling back to Groq for question generation...');
          const groqQuestions = await callGroq(
            systemPrompt,
            'You are an elite hiring manager and technical interviewer. Return strictly valid JSON.'
          );
          if (groqQuestions.questions && Array.isArray(groqQuestions.questions) && groqQuestions.questions.length > 0) {
            return res.json({ ...groqQuestions, resumeText, provider: 'groq' });
          }
        } catch (groqErr) {
          console.warn('Groq question generation fallback failed:', groqErr.message || groqErr);
        }
      }

      // 3. Fallback to simulation mode
      const fallbackQuestions = simulateQuestions(resumeText, jobDescription, interviewType, difficulty);
      return res.json({ ...fallbackQuestions, resumeText, errorMsg: apiErr.message, provider: 'simulation' });
    }

  } catch (error) {
    console.error('Question generation error:', error);
    res.status(500).json({ error: 'Server error during question generation' });
  }
});

// Evaluate interview answers
app.post('/api/interview/evaluate', async (req, res) => {
  try {
    const { resumeText, jobDescription, interviewType = 'hybrid', difficulty = 'mid', answers } = req.body;

    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: 'Interview answers are required' });
    }

    // If candidate provided 0 answers, immediately return 0-score evaluation without calling LLM
    const answeredCount = answers.filter(a => (a.answer || '').trim().length > 0).length;
    if (answeredCount === 0) {
      console.log('Candidate submitted 0 answers. Returning zero-score evaluation.');
      return res.json(simulateEvaluation(answers));
    }

    const systemPrompt = `
You are an expert executive recruiter and technical interviewer. Evaluate the candidate's responses to the interview questions.
Evaluate them based on:
- The context of their Resume.
- The requirements in the Job Description.
- The questions asked and their written responses.
- Difficulty level of "${difficulty}" and interview type of "${interviewType}".

Resume:
"""
${resumeText || 'No Resume text provided'}
"""

Job Description:
"""
${jobDescription || 'No Job description provided'}
"""

Interview Session Questions and Answers:
${JSON.stringify(answers, null, 2)}

CRITICAL SCORING AND GRADING RULES:
1. If a candidate's answer is blank, empty, whitespace, or '[No Answer Provided]', its individual score MUST be 0.
2. The overallScore MUST be the true mathematical average across all ${answers.length} questions (sum of individual question scores divided by ${answers.length}). Unanswered questions count as 0 and directly lower the average.
3. The breakdown scores (technicalScore, communicationScore, alignmentScore) must accurately reflect the answered content and be heavily penalized if questions were skipped.
4. If some answers are blank, critique must note: "This question was left unanswered."

CRITICAL RULES FOR "modelAnswer" AND "suggestions":
1. 'modelAnswer' MUST be a comprehensive, technically complete answer specifically answering the question asked (e.g. if the question is about JWT authentication, token generation, and middleware, explain the exact APIs like jwt.sign, jwt.verify, Authorization Bearer header, and HttpOnly cookies). Write the actual ideal answer as if an elite senior engineer is answering. NEVER give generic filler like "A model answer should explain...".
2. 'suggestions' MUST be concrete, pointing out the exact technical details, security considerations, or architectural steps that were omitted or could be improved for THAT specific question.

Please perform a rigorous review. Assess the quality of responses, technical depth, communication clarity, and alignment with the job description.
For each question, provide a score (0 to 100), a constructive critique, suggestions for improvement, and a model answer demonstrating how a top candidate would respond.

You MUST return ONLY a JSON object. Do not include markdown fences like \`\`\`json or explanations outside the JSON. Return exactly this format:
{
  "overallScore": (integer 0-100),
  "breakdown": {
    "technicalScore": (integer 0-100),
    "communicationScore": (integer 0-100),
    "alignmentScore": (integer 0-100)
  },
  "strengths": [
    "strength 1",
    "strength 2"
  ],
  "weaknesses": [
    "weakness 1",
    "weakness 2"
  ],
  "feedback": [
    {
      "questionId": (integer corresponding to question ID),
      "question": "The original question asked",
      "userAnswer": "The candidate's response",
      "score": (integer 0-100 for this answer),
      "critique": "Constructive feedback on what they said well",
      "suggestions": "Specific, actionable technical suggestions for this exact question",
      "modelAnswer": "A full, professional, highly technical sample response specifically answering this question"
    }
  ]
}
`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.log('No GEMINI_API_KEY found. Evaluating answers in simulation mode...');
      const fallbackEval = simulateEvaluation(answers);
      return res.json(fallbackEval);
    }

    try {
      console.log('Evaluating interview answers via Gemini (gemini-3.5-flash)...');
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash',
        generationConfig: {
          responseMimeType: 'application/json'
        }
      });

      const result = await model.generateContent(systemPrompt);
      let rawText = result.response.text().trim();

      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      const parsedEval = JSON.parse(rawText);
      if (Array.isArray(parsedEval.feedback)) {
        parsedEval.feedback = parsedEval.feedback.map((f, i) => ({
          ...f,
          question: answers[i]?.question || f.question,
          userAnswer: (answers[i]?.answer || '').trim() || f.userAnswer || '[No Answer Provided]'
        }));
      }
      return res.json({ ...parsedEval, provider: 'gemini' });

    } catch (apiErr) {
      console.warn('Gemini API call failed for evaluation:', apiErr.message || apiErr);

      // 2. Try Groq if configured
      if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) {
        try {
          console.log('Falling back to Groq for interview evaluation...');
          const groqEval = await callGroq(
            systemPrompt,
            'You are an expert executive recruiter and technical interviewer. Return strictly valid JSON.'
          );
          if (groqEval.overallScore !== undefined) {
            if (Array.isArray(groqEval.feedback)) {
              groqEval.feedback = groqEval.feedback.map((f, i) => ({
                ...f,
                question: answers[i]?.question || f.question,
                userAnswer: (answers[i]?.answer || '').trim() || f.userAnswer || '[No Answer Provided]'
              }));
            }
            return res.json({ ...groqEval, provider: 'groq' });
          }
        } catch (groqErr) {
          console.warn('Groq interview evaluation fallback failed:', groqErr.message || groqErr);
        }
      }

      // 3. Fallback to simulation mode
      const fallbackEval = simulateEvaluation(answers);
      return res.json({ ...fallbackEval, errorMsg: apiErr.message || String(apiErr), provider: 'simulation' });
    }

  } catch (error) {
    console.error('Interview evaluation error:', error);
    res.status(500).json({ error: 'Server error during interview evaluation' });
  }
});

function sanitizeMarkdown(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '')
    .replace(/\\t/g, '  ');
}

// --- AI Career Assistant (Copilot) Chat Endpoint ---
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [], context = {} } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Build context-aware prompt
    const currentTab = (context.currentScreen || 'dashboard').toUpperCase();
    const contextPrompt = `
You are "HireFlow Career Assistant" — a world-class AI career strategist, resume optimizer, and technical hiring coach.
You provide encouraging, insightful, and highly actionable career advice.

Candidate Profile & App State:
- Currently Active Screen / Tab: ${currentTab}
- Target Role: ${context.targetRole || 'Software Professional'}
- ATS Match Score: ${context.latestScore !== undefined ? `${context.latestScore}%` : 'Not analyzed yet'}
- Recent Mock Interview Score: ${context.latestInterviewScore !== undefined ? `${context.latestInterviewScore}/100 (${context.latestInterviewRole || 'Technical'})` : 'No mock interview taken yet'}
- Active Job Applications Count: ${context.activeApplicationsCount !== undefined ? context.activeApplicationsCount : '0'}
- Missing Keywords from JD: ${context.missingKeywords && context.missingKeywords.length > 0 ? context.missingKeywords.join(', ') : 'None identified'}
- Resume Summary / Text Extract:
"""
${(context.resumeText || '').slice(0, 3000) || 'No resume uploaded yet'}
"""
- Target Job Requirements Extract:
"""
${(context.jobDescription || '').slice(0, 2000) || 'No job description provided'}
"""

Recent Conversation History:
${history.slice(-6).map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n')}

User's Latest Question:
"${message}"

Instructions:
1. Screen Awareness: The candidate is currently viewing the "${currentTab}" tab.
   - If on "INTERVIEW": Prioritize mock interview readiness, STAR method framing, answering tricky questions, and verbal communication.
   - If on "ANALYZER": Prioritize keyword alignment, measurable impact verbs, formatting fixes, and ATS score improvement.
   - If on "DASHBOARD": Prioritize application pipeline strategy, recruiter follow-ups, and career growth trajectories.
2. Directly answer the user's question, anchoring your answer in their actual resume and target role whenever relevant.
3. When asked to rewrite bullet points, projects, or summaries, use the STAR framework (Situation, Task, Action, Result) with strong action verbs and realistic metrics.
4. Keep your advice concise, structured, and easy to read (use standard markdown headings and lists; do not double-escape newlines).
5. If they ask about learning paths, recommend high-value skills that bridge the gap between their current resume and the target role.

Return strictly valid JSON in this format:
{
  "reply": "Your markdown-formatted, helpful, and concise response here."
}
`;

    if (!apiKey) {
      console.log('No GEMINI_API_KEY found. Generating assistant reply in simulation mode...');
      return res.json({
        reply: `Based on your target role (${context.targetRole || 'Developer'}), focus on adding measurable impact to your bullet points (e.g. performance gains, latency reduction) and incorporating relevant keywords like ${context.missingKeywords?.slice(0, 3).join(', ') || 'modern cloud and testing tools'}.`,
        provider: 'simulation'
      });
    }

    // 1. Try Gemini
    try {
      console.log('Generating Career Assistant response via Gemini (gemini-3.5-flash)...');
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash',
        generationConfig: {
          responseMimeType: 'application/json'
        }
      });

      const result = await model.generateContent(contextPrompt);
      let rawText = result.response.text().trim();

      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      let replyContent = rawText;
      try {
        const parsed = JSON.parse(rawText);
        replyContent = parsed.reply || rawText;
      } catch (parseErr) {
        replyContent = rawText;
      }

      const cleanReply = sanitizeMarkdown(replyContent);
      return res.json({ reply: cleanReply, provider: 'gemini' });

    } catch (apiErr) {
      console.warn('Gemini chat failed, trying Groq fallback:', apiErr.message || apiErr);

      // 2. Try Groq fallback
      if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) {
        try {
          console.log('Falling back to Groq for Career Assistant chat...');
          const groqRes = await callGroq(
            contextPrompt,
            'You are an expert AI Career Assistant and Resume Coach. Return strictly valid JSON with a "reply" field containing clean markdown without double-escaped newlines.'
          );
          if (groqRes && groqRes.reply) {
            const cleanReply = sanitizeMarkdown(groqRes.reply);
            return res.json({ reply: cleanReply, provider: 'groq' });
          }
        } catch (groqErr) {
          console.warn('Groq chat fallback failed:', groqErr.message || groqErr);
        }
      }

      // 3. Simulation fallback
      return res.json({
        reply: `I see you are targeting **${context.targetRole || 'Software Development'}** with an ATS score of **${context.latestScore || 45}%**. To quickly boost your profile, incorporate missing keywords like **${context.missingKeywords?.slice(0, 3).join(', ') || 'Docker, AWS, and PostgreSQL'}** into quantifiable bullet points.`,
        provider: 'simulation'
      });
    }

  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: 'Server error during assistant chat' });
  }
});

// --- 1-Click Resume Bullet Generator Endpoint ---
app.post('/api/generate-bullet', async (req, res) => {
  try {
    const { keyword, targetRole = 'Software Engineer', jobDescription = '' } = req.body;

    if (!keyword || !keyword.trim()) {
      return res.status(400).json({ error: 'Keyword is required' });
    }

    const cleanKeyword = keyword.trim();
    const cleanRole = targetRole.trim() || 'Software Engineer';

    const prompt = `
You are an expert Executive Resume Writer and Technical Hiring Manager.
The candidate is applying for the role: "${cleanRole}".
Their resume currently lacks the following essential skill or keyword: "${cleanKeyword}".
Relevant Job Context:
"""
${(jobDescription || '').slice(0, 1500) || 'Standard industry requirements'}
"""

Generate EXACTLY 3 powerful, authentic, high-impact resume bullet points that incorporate the keyword "${cleanKeyword}".
Follow these strict rules:
1. Every bullet MUST start with a strong action verb (e.g. Engineered, Architected, Automated, Spearheaded, Optimized, Deployed).
2. Follow the Google X-Y-Z formula: "Accomplished [X], as measured by [Y], by doing [Z]" or STAR framework with realistic, believable metrics (e.g., % latency reduction, % throughput gain, hours saved, % test coverage).
3. Do NOT make the bullet sound exaggerated or robotic. It must read like an impressive senior engineer's contribution.
4. Bold or emphasize natural integration of "${cleanKeyword}".

Return strictly valid JSON in this exact structure:
{
  "keyword": "${cleanKeyword}",
  "bullets": [
    {
      "actionVerb": "Strong Action Verb",
      "text": "Full high-impact resume bullet point string",
      "category": "Short category (e.g. Performance & Scale, Reliability, Architecture)"
    },
    {
      "actionVerb": "Strong Action Verb",
      "text": "Full high-impact resume bullet point string",
      "category": "Short category"
    },
    {
      "actionVerb": "Strong Action Verb",
      "text": "Full high-impact resume bullet point string",
      "category": "Short category"
    }
  ]
}
`;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.log('No GEMINI_API_KEY found, providing simulation bullets...');
      return res.json(getSimulatedBullets(cleanKeyword, cleanRole));
    }

    // 1. Try Gemini
    try {
      console.log(`Generating resume bullets for "${cleanKeyword}" via Gemini...`);
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash',
        generationConfig: {
          responseMimeType: 'application/json'
        }
      });

      const result = await model.generateContent(prompt);
      let rawText = result.response.text().trim();
      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      const parsed = JSON.parse(rawText);
      if (parsed && Array.isArray(parsed.bullets) && parsed.bullets.length > 0) {
        return res.json({
          keyword: cleanKeyword,
          bullets: parsed.bullets,
          provider: 'gemini'
        });
      }
    } catch (apiErr) {
      console.warn('Gemini bullet generator failed, trying Groq fallback:', apiErr.message || apiErr);

      // 2. Try Groq fallback
      if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) {
        try {
          const groqRes = await callGroq(
            prompt,
            'You are an executive resume writer. Output strictly valid JSON matching the schema.'
          );
          if (groqRes && Array.isArray(groqRes.bullets) && groqRes.bullets.length > 0) {
            return res.json({
              keyword: cleanKeyword,
              bullets: groqRes.bullets,
              provider: 'groq'
            });
          }
        } catch (groqErr) {
          console.warn('Groq fallback failed:', groqErr.message || groqErr);
        }
      }
    }

    // 3. Fallback simulation
    return res.json(getSimulatedBullets(cleanKeyword, cleanRole));

  } catch (err) {
    console.error('Bullet generator endpoint error:', err);
    res.status(500).json({ error: 'Server error generating bullet points' });
  }
});

function getSimulatedBullets(keyword, role) {
  return {
    keyword,
    bullets: [
      {
        actionVerb: 'Architected',
        text: `Architected and integrated a production-ready ${keyword} solution for ${role} workflows, boosting system throughput by 35% and minimizing query overhead.`,
        category: 'Performance & Architecture'
      },
      {
        actionVerb: 'Engineered',
        text: `Engineered end-to-end service pipelines utilizing ${keyword}, slashing processing latency by 40% and enhancing overall platform reliability under peak loads.`,
        category: 'Scalability & Optimization'
      },
      {
        actionVerb: 'Automated',
        text: `Automated key operational workflows leveraging ${keyword} best practices, eliminating recurring developer toil by 6+ hours weekly and standardizing delivery quality.`,
        category: 'Automation & Productivity'
      }
    ],
    provider: 'simulation'
  };
}

// Start Server
app.listen(port, () => {
  console.log(`HireFlow backend server running on port ${port}`);
});
