import { useState } from 'react';
import AboutSection from './components/AboutSection';
import Capabilities from './components/Capabilities';
import Footer from './components/Footer';
import Hero from './components/Hero';
import HowItWorks from './components/HowItWorks';
import Navbar from './components/Navbar';
import Workspace from './components/Workspace';

/**
 * Root BriefReady application shell coordinating in-memory BYOK session state
 * and Hero-to-Workspace sample trigger actions.
 */
export default function App() {
  // Temporary in-memory API key (never written to localStorage or cookies)
  const [apiKey, setApiKey] = useState('');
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
    <div className="min-h-screen bg-[#F1EDE3] text-[#142139]">
      <Navbar apiKey={apiKey} onSaveApiKey={setApiKey} />
      <main>
        <Hero onLoadSampleAndScroll={handleLoadSampleAndScroll} />
        <Workspace key={sampleTriggerCount} apiKey={apiKey} />
        <HowItWorks />
        <Capabilities />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
}
