import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AboutSection from './components/AboutSection';
import AccessPortalModal from './components/AccessPortalModal';
import ApiKeyModal from './components/ApiKeyModal';
import Capabilities from './components/Capabilities';
import Footer from './components/Footer';
import Hero from './components/Hero';
import HistoryDrawer from './components/HistoryDrawer';
import HowItWorks from './components/HowItWorks';
import Navbar from './components/Navbar';
import PageTransition from './components/PageTransition';
import Workspace from './components/Workspace';
import { MOCK_TESTER_BRIEFS } from './data/mockSavedBriefs';

/**
 * Normalizes pathname to either '/' (Homepage) or '/workspace' (Dedicated Workbench).
 */
function normalizeRoute(pathname) {
  return pathname === '/workspace' ? '/workspace' : '/';
}

/**
 * Root BriefReady application shell coordinating:
 *  - Distinct `/` Homepage and `/workspace` Workbench routes
 *  - Kinetic 3-strip editorial page transition (`PageTransition`)
 *  - 4-mode Access Portal (`AccessPortalModal`: Tester, Sign In, Sign Up, Guest)
 *  - Saved Briefs slide-over history (`HistoryDrawer`)
 *  - In-memory BYOK Gemini API key (`ApiKeyModal`)
 */
export default function App() {
  // Active route synced with History API
  const [route, setRoute] = useState(() => normalizeRoute(window.location.pathname));

  // Kinetic curtain transition state
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const transitionTimersRef = useRef([]);

  // Active 4-mode session (`null` before choosing a mode on landing)
  const [session, setSession] = useState(null);
  const [savedBriefs, setSavedBriefs] = useState([]);
  const [loadedBriefEntry, setLoadedBriefEntry] = useState(null);
  const [workspaceLoadKey, setWorkspaceLoadKey] = useState(0);

  // Shared modals & drawers
  const [isPortalOpen, setIsPortalOpen] = useState(
    () => normalizeRoute(window.location.pathname) === '/workspace'
  );
  const [portalInitialTab, setPortalInitialTab] = useState('signin');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Temporary in-memory BYOK Gemini API key (never written to localStorage or cookies)
  const [apiKey, setApiKey] = useState('');

  // Keep route synced with browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      setIsHistoryOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Clear pending curtain timers on unmount
  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  /**
   * Navigates between '/' and '/workspace' behind the 3-strip editorial curtain wipe.
   */
  const navigateWithTransition = useCallback((targetRoute) => {
    const normalized = normalizeRoute(targetRoute);
    if (normalized === route) return;

    transitionTimersRef.current.forEach((t) => clearTimeout(t));
    transitionTimersRef.current = [];

    setTransitionKey((k) => k + 1);
    setIsTransitioning(true);

    const swapTimer = setTimeout(() => {
      window.history.pushState({}, '', normalized);
      setRoute(normalized);
      setIsHistoryOpen(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 210);

    const endTimer = setTimeout(() => {
      setIsTransitioning(false);
    }, 520);

    transitionTimersRef.current.push(swapTimer, endTimer);
  }, [route]);

  /**
   * Opens `/workspace` directly if user already has a session, or opens the Access Portal.
   */
  const handleWorkspaceEntryRequest = (preferredTab = 'signin') => {
    if (session) {
      navigateWithTransition('/workspace');
      return;
    }
    setPortalInitialTab(preferredTab);
    setIsPortalOpen(true);
  };

  /**
   * 4-Mode Access Portal Handlers
   */
  const handleSelectTester = () => {
    setSession({
      mode: 'tester',
      username: 'BriefReady Demo',
      email: 'tester@briefready.demo',
      label: 'TESTER',
    });
    setSavedBriefs(structuredClone(MOCK_TESTER_BRIEFS));
    setLoadedBriefEntry(structuredClone(MOCK_TESTER_BRIEFS[0]));
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);
    navigateWithTransition('/workspace');
  };

  const handleSignIn = ({ email }) => {
    const handle = email.split('@')[0]?.replace(/[^a-zA-Z0-9_.-]/g, '') || 'builder';
    setSession({
      mode: 'user',
      username: handle,
      email,
      label: `@${handle.toUpperCase()}`,
    });
    setSavedBriefs([]);
    setLoadedBriefEntry(null);
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);
    navigateWithTransition('/workspace');
  };

  const handleCreateAccount = ({ username, email }) => {
    setSession({
      mode: 'user',
      username,
      email,
      label: `@${username.toUpperCase()}`,
    });
    setSavedBriefs([]);
    setLoadedBriefEntry(null);
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);
    navigateWithTransition('/workspace');
  };

  const handleContinueGuest = () => {
    setSession({
      mode: 'guest',
      username: 'Guest',
      email: '',
      label: 'GUEST',
    });
    setSavedBriefs([]);
    setLoadedBriefEntry(null);
    setWorkspaceLoadKey((k) => k + 1);
    setIsPortalOpen(false);
    navigateWithTransition('/workspace');
  };

  /**
   * Loads a saved brief snapshot from HistoryDrawer into the live Workbench.
   */
  const handleLoadBriefFromHistory = (entry) => {
    setLoadedBriefEntry(structuredClone(entry));
    setWorkspaceLoadKey((k) => k + 1);
  };

  /**
   * Appends or versions a brief snapshot in session history (Tester / User modes only).
   */
  const handleSaveBriefSnapshot = ({ title, requestText, responsePayload }) => {
    if (!session || session.mode === 'guest') return;

    const reqs = responsePayload?.analysis?.requirements || [];
    const confirmedCount = reqs.filter((r) => r.status === 'Confirmed').length;
    const unclearCount = reqs.filter((r) => r.status === 'Unclear').length;
    const missingCount = reqs.filter((r) => r.status === 'Missing').length;
    const nowLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }) +
      ' · ' +
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setSavedBriefs((prev) => {
      const existingIndex = prev.findIndex(
        (b) => b.title.toLowerCase() === String(title || '').toLowerCase()
      );
      if (existingIndex >= 0) {
        const current = prev[existingIndex];
        const nextVersionNum = Number(current.version.replace(/[^0-9]/g, '') || 1) + 1;
        const updated = {
          ...current,
          updatedAt: nowLabel,
          version: `v${nextVersionNum}`,
          confirmedCount,
          unclearCount,
          missingCount,
          requestText,
          responsePayload: structuredClone(responsePayload),
        };
        const copy = [...prev];
        copy.splice(existingIndex, 1);
        return [updated, ...copy];
      }

      return [
        {
          id: `brief-${Date.now()}`,
          title: title || 'Untitled Brief',
          updatedAt: nowLabel,
          version: 'v1',
          confirmedCount,
          unclearCount,
          missingCount,
          requestText,
          responsePayload: structuredClone(responsePayload),
        },
        ...prev,
      ];
    });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F1EDE3] text-[#142139]">
      {/* Kinetic 3-Strip Editorial Page Curtain */}
      <PageTransition isTransitioning={isTransitioning} transitionKey={transitionKey} />

      <AnimatePresence mode="wait">
        {route === '/' ? (
          <motion.div
            key="route-home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Navbar
              apiKey={apiKey}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onOpenWorkspace={() => handleWorkspaceEntryRequest('signin')}
            />
            <main>
              <Hero
                onEnterWorkspace={() => handleWorkspaceEntryRequest('signin')}
                onDemoTesterAccess={() => handleWorkspaceEntryRequest('signin')}
              />
              <HowItWorks />
              <Capabilities />
              <AboutSection />
            </main>
            <Footer />
          </motion.div>
        ) : (
          <motion.div
            key="route-workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Workspace
              key={workspaceLoadKey}
              apiKey={apiKey}
              session={session}
              savedBriefsCount={savedBriefs.length}
              initialBriefEntry={loadedBriefEntry}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              onOpenHistory={() => setIsHistoryOpen(true)}
              onSwitchAccount={() => setIsPortalOpen(true)}
              onBackToHome={() => navigateWithTransition('/')}
              onSaveBriefSnapshot={handleSaveBriefSnapshot}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4-Mode Access Portal Modal */}
      <AccessPortalModal
        isOpen={isPortalOpen}
        initialTab={portalInitialTab}
        onSelectTester={handleSelectTester}
        onSignIn={handleSignIn}
        onCreateAccount={handleCreateAccount}
        onContinueGuest={handleContinueGuest}
        onClose={() => setIsPortalOpen(false)}
      />

      {/* Saved History Slide-Over Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        session={session}
        savedBriefs={savedBriefs}
        onLoadBrief={handleLoadBriefFromHistory}
        onSwitchToTester={handleSelectTester}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* In-Memory BYOK Gemini API Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        apiKey={apiKey}
        onSaveApiKey={setApiKey}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
    </div>
  );
}
