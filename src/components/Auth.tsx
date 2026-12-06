import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { 
  auth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  googleProvider, 
  githubProvider 
} from '../firebase';

interface AuthProps {
  onAuthSuccess: (user: { email: string; name: string }) => void;
  initialMode?: 'login' | 'signup';
}

export const Auth: React.FC<AuthProps> = ({ onAuthSuccess, initialMode = 'login' }) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validation
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'signup' && !acceptTerms) {
      setError('You must accept the terms & conditions.');
      return;
    }

    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        setSuccessMsg('Account created successfully! Synchronizing cloud data...');
        setTimeout(() => {
          onAuthSuccess({ email: userCredential.user.email || email, name });
        }, 1000);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const inferredName = (userCredential.user.displayName || email.split('@')[0])
          .split('.').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        setSuccessMsg('Signed in successfully! Opening workspace...');
        setTimeout(() => {
          onAuthSuccess({ email: userCredential.user.email || email, name: inferredName || 'User' });
        }, 1000);
      }
    } catch (err: any) {
      setIsLoading(false);
      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Please sign in instead.');
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError('Invalid email or password. Please try again.');
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
      }
    }
  };

  const handleSocialAuth = async (providerName: 'Google' | 'GitHub') => {
    setError('');
    setIsLoading(true);
    const provider = providerName === 'Google' ? googleProvider : githubProvider;
    try {
      const result = await signInWithPopup(auth, provider);
      setSuccessMsg(`Successfully authenticated via ${providerName}!`);
      setTimeout(() => {
        onAuthSuccess({ 
          email: result.user.email || '', 
          name: result.user.displayName || providerName + ' User' 
        });
      }, 1000);
    } catch (err: any) {
      setIsLoading(false);
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        // User closed popup window before completing login
        return;
      }
      setError(err.message?.replace('Firebase: ', '') || `Failed to sign in with ${providerName}.`);
    }
  };

  return (
    <div className="relative min-h-[80vh] flex items-center justify-center px-4 py-16 text-zinc-900">
      {/* Background blobs specific to Auth */}
      <div className="absolute top-[20%] left-[20%] w-[350px] h-[350px] rounded-full bg-zinc-300/20 blur-[90px] animate-pulse-glow -z-10"></div>
      <div className="absolute bottom-[20%] right-[20%] w-[350px] h-[350px] rounded-full bg-zinc-400/20 blur-[90px] animate-pulse-glow -z-10"></div>

      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white/80 p-8 shadow-xl relative overflow-hidden text-left">
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-zinc-900"></div>

        {/* Heading */}
        <div className="text-center mb-8 mt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 text-white text-[10px] font-extrabold uppercase tracking-wider mb-3 shadow-sm">
            <Sparkles className="w-3 h-3 text-white" />
            <span>Secure Authentication</span>
          </div>
          <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-xs text-zinc-600 font-medium mt-1">
            {mode === 'login' 
              ? 'Access your resume dashboards and ATS tracking statistics.' 
              : 'Start designing job-tailored profiles and optimizing your details.'}
          </p>
        </div>

        {/* Alert Logs */}
        {error && (
          <div className="p-3.5 mb-5 rounded-xl bg-red-50 text-red-800 border border-red-200 text-xs font-bold flex items-start gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 mb-5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 animate-bounce" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs font-medium">
          {mode === 'signup' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-zinc-800 font-black uppercase tracking-wide text-[10px]">Full Name</label>
              <div className="relative flex items-center">
                <User className="absolute left-3 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 text-zinc-900 placeholder:text-zinc-400 font-medium"
                  placeholder="Jane Doe"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-zinc-800 font-black uppercase tracking-wide text-[10px]">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3 w-4 h-4 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 text-zinc-900 placeholder:text-zinc-400 font-medium"
                placeholder="jane@email.com"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-zinc-800 font-black uppercase tracking-wide text-[10px]">Password</label>
              {mode === 'login' && (
                <a href="#" className="text-[10px] text-zinc-800 font-bold hover:underline" onClick={(e) => e.preventDefault()}>Forgot Password?</a>
              )}
            </div>
            <div className="relative flex items-center">
              <Lock className="absolute left-3 w-4 h-4 text-zinc-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 text-zinc-900 placeholder:text-zinc-400 font-medium"
                placeholder="••••••••"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="flex items-start gap-2 mt-1 cursor-pointer">
              <input
                type="checkbox"
                id="terms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="rounded text-zinc-900 focus:ring-zinc-900 w-4 h-4 mt-0.5 cursor-pointer accent-zinc-900"
              />
              <label htmlFor="terms" className="text-[11px] text-zinc-700 font-semibold cursor-pointer select-none leading-relaxed">
                I agree to the <a href="#" className="text-zinc-900 font-black hover:underline">Terms of Service</a> and <a href="#" className="text-zinc-900 font-black hover:underline">Privacy Policy</a>.
              </label>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-3 py-3.5 font-extrabold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 shadow-md"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                Processing Account Details...
              </>
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In to HireFlow' : 'Create Free Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Separator */}
        <div className="relative flex py-4 items-center mt-3 text-zinc-600 text-[10px] uppercase font-black tracking-wider">
          <div className="flex-grow border-t border-zinc-300"></div>
          <span className="flex-shrink mx-3">Or Auth With</span>
          <div className="flex-grow border-t border-zinc-300"></div>
        </div>

        {/* Social Platforms */}
        <div className="grid grid-cols-2 gap-3 text-xs font-bold">
          <button
            onClick={() => handleSocialAuth('Google')}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-900 cursor-pointer disabled:opacity-40 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            <span>Google</span>
          </button>
          <button
            onClick={() => handleSocialAuth('GitHub')}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-900 cursor-pointer disabled:opacity-40 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4 text-zinc-900" viewBox="0 0 24 24" fill="currentColor">
              <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482C19.138 20.197 22 16.44 22 12.017 22 6.484 17.522 2 12 2z"/>
            </svg>
            <span>GitHub</span>
          </button>
        </div>

        {/* Toggle Mode Footer */}
        <div className="text-center mt-6 text-xs text-zinc-600 font-medium border-t border-zinc-200 pt-4">
          {mode === 'login' ? (
            <>
              Don't have an account?{' '}
              <button
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-black dark:text-white dark:text-zinc-600 dark:text-zinc-400 font-bold hover:underline cursor-pointer"
              >
                Sign up free
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-zinc-800 dark:text-zinc-200 font-bold hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
