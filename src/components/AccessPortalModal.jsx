import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';

const SESSION_STORAGE_KEY = 'briefready_session';

/**
 * 4-Mode Access Portal Modal (`AccessPortalModal`).
 * Wired to `POST /api/auth` for:
 *   1. Judge / Demo Tester 1-click login (`action: "tester"`)
 *   2. Sign In (`action: "login"`)
 *   3. Create Account (`action: "signup"`)
 *   4. Use as Guest (clears stored session and enters stateless Guest Mode)
 */
function AccessPortalContent({
  initialTab,
  onAuthSuccess,
  onContinueGuest,
  onClose,
}) {
  const [authTab, setAuthTab] = useState(initialTab === 'signup' ? 'signup' : 'signin');

  // Sign In form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Create Account form state
  const [signUpUsername, setSignUpUsername] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');

  // Async submission & inline error state
  const [pendingAction, setPendingAction] = useState('');
  const [formError, setFormError] = useState('');

  const submitAuthRequest = async (payload, actionName) => {
    setFormError('');
    setPendingAction(actionName);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(data?.error || `Authentication failed (HTTP ${response.status}).`);
        return;
      }

      if (!data?.token || !data?.user) {
        setFormError('Authentication endpoint returned an incomplete session response.');
        return;
      }

      const authSession = { token: data.token, user: data.user };
      try {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(authSession));
      } catch {
        // Ignore storage errors in restricted browser contexts
      }

      onAuthSuccess(authSession);
    } catch (err) {
      setFormError(err?.message || 'Network error connecting to /api/auth.');
    } finally {
      setPendingAction('');
    }
  };

  const handleTesterClick = () => {
    submitAuthRequest({ action: 'tester' }, 'tester');
  };

  const handleSignInSubmit = (e) => {
    e.preventDefault();
    const email = signInEmail.trim();
    const password = signInPassword;

    if (!email || !password) {
      setFormError('Enter both email and password, or use 1-Click Demo Tester / Guest Mode.');
      return;
    }

    submitAuthRequest({ action: 'login', email, password }, 'login');
  };

  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    const username = signUpUsername.trim().replace(/^@+/, '');
    const email = signUpEmail.trim();
    const password = signUpPassword;

    if (!username || !email || password.length < 6) {
      setFormError('Username, valid email, and password (minimum 6 characters) are required.');
      return;
    }

    submitAuthRequest({ action: 'signup', username, email, password }, 'signup');
  };

  const handleGuestClick = () => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    onContinueGuest();
  };

  const isBusy = Boolean(pendingAction);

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
          disabled={isBusy}
          className="rounded-[2px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-1.5 text-[#142139] hover:bg-[#F0A0B0] disabled:opacity-50"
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
            AUTO-SEEDED IN MONGODB
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1 text-xs text-[#142139]">
            <p className="font-medium text-[#142139]/85">
              Instant evaluation profile pre-seeded with 3 realistic saved client audits:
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
            onClick={handleTesterClick}
            disabled={isBusy}
            className="brutal-btn inline-flex shrink-0 items-center justify-center gap-2 bg-[#E91C25] px-4 py-3 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] disabled:opacity-65"
          >
            {pendingAction === 'tester' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>SIGNING IN...</span>
              </>
            ) : (
              <>
                <span>1-CLICK LOGIN AS TESTER</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2 & 3. SIGN IN / CREATE ACCOUNT TABS */}
      <div className="mt-5 rounded-[3px] border-[1.5px] border-[#142139] bg-[#FFFFFF] p-4">
        <div className="grid grid-cols-2 gap-2 border-b-[1.5px] border-[#142139] pb-3">
          <button
            type="button"
            disabled={isBusy}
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
            disabled={isBusy}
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
          <div
            role="alert"
            className="mt-3 rounded-[2px] border-[1.5px] border-[#142139] bg-[#E91C25] px-3 py-2 font-mono-tech text-[11px] font-bold normal-case text-[#FFFFFF]"
          >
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
              disabled={isBusy}
              className="brutal-btn flex w-full items-center justify-center gap-2 bg-[#142139] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] hover:bg-[#1D2E4D] disabled:opacity-65"
            >
              {pendingAction === 'login' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>SIGNING IN...</span>
                </>
              ) : (
                <span>SIGN IN &amp; ENTER WORKSPACE →</span>
              )}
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
              disabled={isBusy}
              className="brutal-btn flex w-full items-center justify-center gap-2 bg-[#142139] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#FFFFFF] hover:bg-[#1D2E4D] disabled:opacity-65"
            >
              {pendingAction === 'signup' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>CREATING ACCOUNT...</span>
                </>
              ) : (
                <span>CREATE ACCOUNT &amp; ENTER →</span>
              )}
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
          onClick={handleGuestClick}
          disabled={isBusy}
          className="brutal-btn shrink-0 bg-[#FFFFFF] px-4 py-2.5 font-mono-tech text-xs font-bold tracking-[0.08em] text-[#142139] hover:bg-[#D4E96F] disabled:opacity-65"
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
  onAuthSuccess,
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
            onAuthSuccess={onAuthSuccess}
            onContinueGuest={onContinueGuest}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
