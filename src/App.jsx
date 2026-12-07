import { useState } from 'react';
import AboutSection from './components/AboutSection';
import ApiKeyModal from './components/ApiKeyModal';
import Capabilities from './components/Capabilities';
import Footer from './components/Footer';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import Navbar from './components/Navbar';
import Workspace from './components/Workspace';

/**
 * Root BriefReady application shell coordinating in-memory BYOK session state,
 * shared modal visibility, and Hero-to-Workspace sample trigger actions.
 */
export default function App() {
  // Temporary in-memory API key (never written to localStorage or cookies)
  const [apiKey, setApiKey] = useState('');
  // Shared modal state triggered by Navbar, Workspace status strip, or error banners
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  // Counter incremented when Hero's "LOAD VAGUE SAMPLE" button is clicked
  const [sampleTriggerCount, setSampleTriggerCount] = useState(0);

  const handleLoadSampleAndScroll = () => {
    setSampleTriggerCount((prev) => prev + 1);
    const el = document.getElementById('workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F1EDE3] text-[#142139]">
      <Navbar
        apiKey={apiKey}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
      />

      <main>
        <Hero onLoadSampleAndScroll={handleLoadSampleAndScroll} />
        <Workspace
          key={sampleTriggerCount}
          apiKey={apiKey}
          onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        />
        <HowItWorks />
        <Capabilities />
        <AboutSection />
      </main>

      <Footer />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        apiKey={apiKey}
        onSaveApiKey={setApiKey}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
    </div>
  );
}
