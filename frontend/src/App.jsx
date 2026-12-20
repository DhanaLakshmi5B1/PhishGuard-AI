
import {
  ShieldCheck,
  Search,
  Activity,
  BrainCircuit,
  LockKeyhole,
  ArrowRight,
  Globe,
  Database,
  ScanSearch
} from "lucide-react";

import { useState } from "react";
import "./App.css";

function App() {
  const [url, setUrl] = useState("");

  const handleScan = () => {
    if (!url.trim()) {
      alert("Please enter a website URL.");
      return;
    }

    alert("URL scanning will be connected to our Machine Learning model soon.");
  };

  return (
    <div className="app">

      {/* Navigation */}
      <nav className="navbar">
        <div className="logo">
          <ShieldCheck size={30} />
          <span>PhishGuard <strong>AI</strong></span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About</a>
        </div>

        <a href="#scanner" className="nav-button">Scan URL</a>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">

          <span className="tag">
            <ShieldCheck size={16} />
            AI-POWERED WEB SECURITY
          </span>

          <h1>
            Stay Safe From <span>Phishing</span> Websites
          </h1>

          <p>
            Detect suspicious websites using machine learning.
            Analyze website URLs and understand potential security risks
            before you trust a link.
          </p>

          <a href="#scanner" className="primary-button">
            Explore URL Scanner <ArrowRight size={18} />
          </a>

          <div className="hero-points">
            <span><LockKeyhole size={16} /> Security focused</span>
            <span><BrainCircuit size={16} /> ML powered</span>
          </div>

        </div>

        <div className="hero-visual">
          <div className="shield-circle">
            <ShieldCheck size={100} />
          </div>

          <div className="security-card">
            <Activity size={20} />
            <div>
              <strong>Intelligent Detection</strong>
              <small>Machine learning based analysis</small>
            </div>
          </div>
        </div>
      </section>

      {/* URL Scanner */}
      <section className="scanner-section" id="scanner">
        <div className="section-heading">
          <span className="tag">WEBSITE SECURITY CHECK</span>
          <h2>Check a Website URL</h2>
          <p>Enter a website address to prepare it for security analysis.</p>
        </div>

        <div className="scanner-box">
          <div className="input-wrapper">
            <Globe size={20} />

            <input
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <button onClick={handleScan}>
            <Search size={18} /> Scan URL
          </button>
        </div>

        <small className="scanner-note">
          Machine learning detection will be integrated in a later phase.
        </small>
      </section>

      {/* Features */}
      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="tag">OUR CAPABILITIES</span>
          <h2>Smart Security Features</h2>
          <p>Technology designed to help identify suspicious websites.</p>
        </div>

        <div className="feature-grid">

          <article className="feature-card">
            <ScanSearch size={32} />
            <h3>URL Analysis</h3>
            <p>Analyze URL characteristics to identify suspicious patterns.</p>
          </article>

          <article className="feature-card">
            <BrainCircuit size={32} />
            <h3>Machine Learning</h3>
            <p>Use a trained ML model to classify phishing and legitimate URLs.</p>
          </article>

          <article className="feature-card">
            <Activity size={32} />
            <h3>Risk Analysis</h3>
            <p>Present understandable indicators related to URL security risks.</p>
          </article>

          <article className="feature-card">
            <Database size={32} />
            <h3>Scan History</h3>
            <p>Maintain records of previous scans for review and analysis.</p>
          </article>

        </div>
      </section>

      {/* How It Works */}
      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <span className="tag">OUR PROCESS</span>
          <h2>How PhishGuard AI Works</h2>
        </div>

        <div className="steps-grid">

          <div className="step-card">
            <span>01</span>
            <h3>Enter URL</h3>
            <p>The user submits a website address for analysis.</p>
          </div>

          <div className="step-card">
            <span>02</span>
            <h3>Extract Features</h3>
            <p>The system extracts relevant characteristics from the URL.</p>
          </div>

          <div className="step-card">
            <span>03</span>
            <h3>ML Prediction</h3>
            <p>The trained model analyzes the extracted features.</p>
          </div>

          <div className="step-card">
            <span>04</span>
            <h3>Show Results</h3>
            <p>The application displays the prediction and risk information.</p>
          </div>

        </div>
      </section>

      {/* About */}
      <section className="about-section" id="about">
        <ShieldCheck size={38} />
        <h2>Building a Safer Digital Experience</h2>

        <p>
          PhishGuard AI is an academic project focused on intelligent
          phishing website detection and prevention using machine learning.
        </p>
      </section>

      {/* Footer */}
      <footer>
        <div className="logo">
          <ShieldCheck size={24} />
          <span>PhishGuard <strong>AI</strong></span>
        </div>

        <p>Academic Project | Machine Learning Based Phishing Detection</p>
        <small>© 2026 PhishGuard AI. All rights reserved.</small>
      </footer>

    </div>
  );
}

export default App;
