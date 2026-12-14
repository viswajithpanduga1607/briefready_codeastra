import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  KeyRound,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';

/**
 * 4-Mode Access Portal Modal (`AccessPortalModal`).
 * Offers:
 *   1. Judge / Demo Tester 1-click login card with visible credentials
 *   2. Sign In tab (Email + Password)
 *   3. Create Account tab (Username + Email + Password)
 *   4. Use as Guest bar with clear no-persistence caution
 */
function AccessPortalContent({ initialTab, onSelectTester, onSignIn, onCreateAccount, onContinueGuest, onClose }) {
  // Active auth tab between "signin" and "signup"
  const [authTab, setAuthTab] = useState(initialTab === 'signup' ? 'signup' : 'signin');

  // Sign In form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Create Account form state
  const [signUpUsername, setSignUpUsername] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');

  const [formError, setFormError] = useState('');

  const handleSignInSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const email = signInEmail.trim();
    const password = signInPassword.trim();

    if (!email || !password) {
      setFormError('Enter both email and password, or use 1-Click Demo Tester / Guest Mode.');
      return;
    }

    // If judge manually types the demo credentials, route into the preloaded Tester session
    if (email.toLowerCase() === 'tester@briefready.demo' && password === 'BriefReady@2026') {
      onSelectTester();
      return;
    }

    onSignIn({ email });
  };

  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const username = signUpUsername.trim().replace(/^@+/, '');
    const email = signUpEmail.trim();
    const password = signUpPassword.trim();

    if (!username || !email || !password) {
      setFormError('Fill in username, email (Gmail), and password to create your workspace session.');
      return;
    }

    onCreateAccount({ username, email });
  };

  return (
    <motion.div
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 12, opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="brutal-border brutal-shadow max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[4px] bg-[#F1EDE3] p-5 sm:p-6"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-[#142139] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] bg-[#142139] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#D4E96F]">
            <ShieldCheck className="h-3 w-3" />
            BRIEFREADY // 4-MODE ACCESS PORTAL
          </span>
          <h2
            id="access-portal-title"
            className="font-syne mt-2 text-xl tracking-tight text-[#142139] sm:text-2xl"
          >
            ENTER VERIFICATION WORKSPACE
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#142139] hover:bg-[#F0A0B0]"
          aria-label="Close Access Portal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 1. JUDGE / DEMO TESTER CARD (Highlighted in #D4E96F Lime) */}
      <div className="mt-4 rounded-[3px] border-[1.5px] border-[#142139] bg-[#FFFFFF] shadow-[3px_3px_0px_#142139]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#142139] bg-[#D4E96F] px-4 py-2.5">
          <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold tracking-[0.06em] text-[#142139]">
            <UserCheck className="h-4 w-4" />
            JUDGE / DEMO TESTER ACCOUNT
          </span>
          <span className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-[#142139]">
            3 PRELOADED BRIEFS
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1 text-xs text-[#142139]">
            <p className="font-medium text-[#142139]/85">
              Instant evaluation profile preloaded with 3 realistic saved client audits:
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 font-mono-tech text-[11px] normal-case">
              <span>
                <strong>Email:</strong> tester@briefready.demo
              </span>
              <span>
                <strong>Password:</strong> BriefReady@2026
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelectTester}
            className="brutal-btn inline-flex shrink-0 items-center justify-center gap-2 bg-[#E91C25] px-4 py-3 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF]"
          >
            <span>1-CLICK LOGIN AS TESTER</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 2 & 3. SIGN IN / CREATE ACCOUNT TABS */}
      <div className="mt-5 rounded-[3px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-4">
        <div className="grid grid-cols-2 gap-2 border-b-[1.5px] border-[#142139] pb-3">
          <button
            type="button"
            onClick={() => {
              setAuthTab('signin');
              setFormError('');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-2 font-mono-tech text-xs font-bold transition-colors ${
              authTab === 'signin'
                ? 'bg-[#142139] text-[#F1EDE3]'
                : 'bg-[#F1EDE3] text-[#142139] hover:bg-[#D4E96F]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            SIGN IN
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signup');
              setFormError('');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border-[1.5px] border-[#142139] px-3 py-2 font-mono-tech text-xs font-bold transition-colors ${
              authTab === 'signup'
                ? 'bg-[#142139] text-[#F1EDE3]'
                : 'bg-[#F1EDE3] text-[#142139] hover:bg-[#D4E96F]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            CREATE ACCOUNT
          </button>
        </div>

        {formError && (
          <div className="mt-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#F0A0B0] px-3 py-2 font-mono-tech text-[11px] font-bold text-[#142139]">
            {formError}
          </div>
        )}

        {authTab === 'signin' ? (
          <form onSubmit={handleSignInSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="portal-signin-email"
                  className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  EMAIL
                </label>
                <input
                  id="portal-signin-email"
                  type="email"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="builder@gmail.com"
                  className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="portal-signin-password"
                  className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  PASSWORD
                </label>
                <input
                  id="portal-signin-password"
                  type="password"
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="brutal-btn flex w-full items-center justify-center gap-2 bg-[#142139] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] hover:bg-[#1D2E4D]"
            >
              <span>SIGN IN &amp; ENTER WORKSPACE →</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUpSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="portal-signup-username"
                  className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  USERNAME
                </label>
                <input
                  id="portal-signup-username"
                  type="text"
                  value={signUpUsername}
                  onChange={(e) => setSignUpUsername(e.target.value)}
                  placeholder="vamshi_dev"
                  className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="portal-signup-email"
                  className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  EMAIL (GMAIL)
                </label>
                <input
                  id="portal-signup-email"
                  type="email"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="portal-signup-password"
                  className="block font-mono-tech text-[10px] font-bold tracking-[0.06em] text-[#142139]"
                >
                  PASSWORD
                </label>
                <input
                  id="portal-signup-password"
                  type="password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="mt-1 w-full rounded-[2px] border-[1.5px] border-[#142139] bg-[#F1EDE3] px-3 py-2 text-xs text-[#142139] placeholder:text-[#142139]/45 focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="brutal-btn flex w-full items-center justify-center gap-2 bg-[#142139] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] hover:bg-[#1D2E4D]"
            >
              <span>CREATE ACCOUNT &amp; ENTER →</span>
            </button>
          </form>
        )}
      </div>

      {/* 4. USE AS GUEST BAR */}
      <div className="mt-5 flex flex-col justify-between gap-3 rounded-[3px] border-[1.5px] border-[#142139] bg-[#F0A0B0]/45 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-[#142139]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E91C25]" />
          <p className="leading-snug">
            No account needed. Caution: Guest sessions do not save brief history across page
            refreshes.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueGuest}
          className="brutal-btn shrink-0 bg-[#FFFFFF] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] hover:bg-[#D4E96F]"
        >
          CONTINUE AS GUEST →
        </button>
      </div>
    </motion.div>
  );
}

export default function AccessPortalModal({
  isOpen,
  initialTab = 'signin',
  onSelectTester,
  onSignIn,
  onCreateAccount,
  onContinueGuest,
  onClose,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#142139]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="access-portal-title"
        >
          <AccessPortalContent
            initialTab={initialTab}
            onSelectTester={onSelectTester}
            onSignIn={onSignIn}
            onCreateAccount={onCreateAccount}
            onContinueGuest={onContinueGuest}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
