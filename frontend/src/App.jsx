import { API_BASE_URL } from "./config";

import {
  ShieldCheck,
  Search,
  Activity,
  BrainCircuit,
  LockKeyhole,
  ArrowRight,
  Globe,
  Database,
  ScanSearch,
  X,
  RefreshCw,
  Trash2,
  History,
  Clock,
  ExternalLink,
  LogOut
} from "lucide-react";

import { useState, useEffect } from "react";
import axios from "axios";
import Login from "./pages/Login";
import QRScanner from "./QRScanner";
import "./App.css";

const API_URL = `${API_BASE_URL}/analyze`;
const HISTORY_URL = `${API_BASE_URL}/history`;
const RISK_URL = `${API_BASE_URL}/risk-analysis`;

const INFO_DETAILS = {
  urlAnalysis: {
    title: "URL Analysis",
    subtitle: "Understanding website URL structure",
    description:
      "URL Analysis examines the structure of a website address to identify suspicious patterns that may indicate phishing activity.",
    points: [
      "Checks the length of the URL.",
      "Identifies unusual special characters.",
      "Examines domain and subdomain structure.",
      "Checks whether an IP address is used instead of a domain name.",
      "Looks for suspicious URL patterns."
    ],
    example: "https://example.com/login",
    tip: "Always verify the website domain before entering passwords or personal information."
  },

  machineLearning: {
    title: "Machine Learning",
    subtitle: "Intelligent phishing website classification",
    description:
      "PhishGuard AI uses a trained Random Forest machine learning model to classify website URLs as phishing or legitimate.",
    points: [
      "Uses a labelled phishing URL dataset.",
      "Extracts 18 relevant URL features.",
      "Uses a trained Random Forest classification model.",
      "Predicts phishing or legitimate website categories.",
      "Returns prediction confidence through the FastAPI backend."
    ],
    example: "URL → 18 Features → Random Forest Model → Prediction",
    tip: "A machine learning prediction is an indication of risk, not a guarantee that a website is safe."
  },

  riskAnalysis: {
    title: "Advanced Risk Analysis",
    subtitle: "11 URL security indicators",
    description:
      "PhishGuard AI examines website URL characteristics using 11 rule-based security indicators to identify potentially suspicious patterns.",
    points: [
      "HTTPS connection verification.",
      "URL length analysis.",
      "IP address detection.",
      "At symbol identification.",
      "Known URL shortener detection.",
      "Subdomain analysis.",
      "Punycode detection.",
      "Suspicious keyword detection.",
      "Embedded credentials detection.",
      "Unusual port detection.",
      "Excessive hyphen detection."
    ],
    example: "URL → 11 Security Checks → Risk Score → Risk Level",
    tip: "These checks provide rule-based risk indicators and do not confirm whether a website is phishing or legitimate."
  },

  scanHistory: {
    title: "Scan History",
    subtitle: "Keeping track of previous website checks",
    description:
      "Scan History stores previously submitted website URLs and their available analysis information in a local SQLite database.",
    points: [
      "Store previously scanned website URLs.",
      "Display scan dates and times.",
      "Show backend response status.",
      "Display saved ML predictions.",
      "Display available risk scores and risk levels."
    ],
    example: "Website URL | Prediction | Risk Score | Scan Date",
    tip: "Previous scan records remain available until the user clears the scan history."
  },

  enterUrl: {
    title: "Step 1: Enter URL",
    subtitle: "Submit a website address",
    description:
      "The user enters the website address into the PhishGuard AI URL scanner.",
    points: [
      "Open the URL Scanner section.",
      "Enter a website address.",
      "Click the Scan URL button.",
      "The frontend validates the URL.",
      "The URL is sent to the FastAPI backend."
    ],
    example: "https://example.com",
    tip: "Do not open unknown or suspicious links just to test them. Submit the address for analysis instead."
  },

  extractFeatures: {
    title: "Step 2: Extract Features",
    subtitle: "Collecting useful URL characteristics",
    description:
      "PhishGuard AI extracts 18 URL-based features and converts website address characteristics into numerical inputs for the machine learning model.",
    points: [
      "URL length and domain length.",
      "Number of dots and special characters.",
      "Domain and subdomain information.",
      "Presence of an IP address.",
      "HTTPS and other URL structure indicators."
    ],
    example: "Website URL → 18 Extracted Features → Feature Vector",
    tip: "The extracted features are passed to the trained Random Forest model for classification."
  },

  mlPrediction: {
    title: "Step 3: ML Prediction",
    subtitle: "Classifying phishing and legitimate URLs",
    description:
      "The trained Random Forest model analyzes the extracted URL features and predicts whether a website is phishing or legitimate.",
    points: [
      "Receive 18 extracted URL features.",
      "Pass features to the trained ML model.",
      "Generate a website classification.",
      "Calculate prediction confidence.",
      "Send the prediction result to the frontend."
    ],
    example: "18 Features → Random Forest Model → Phishing / Legitimate",
    tip: "Prediction confidence does not guarantee that a website is safe."
  },

  showResults: {
    title: "Step 4: Show Results",
    subtitle: "Displaying understandable analysis information",
    description:
      "The frontend displays the machine learning prediction and URL risk analysis received from the FastAPI backend.",
    points: [
      "Display the submitted website URL.",
      "Display backend response status.",
      "Show phishing or legitimate prediction.",
      "Display prediction confidence.",
      "Present the separate URL risk score and security indicators."
    ],
    example: "URL → ML Prediction → Confidence → Risk Analysis",
    tip: "Use the prediction and risk indicators as security guidance, not as an absolute guarantee."
  }
};
function ScannerApp({ onLogout, token }) {

  const handleAuthError = (err) => {
    const status = err.response?.status;

    if (status === 401 || status === 403) {
      alert("Your session is invalid or expired. Please login again.");
      onLogout();
      return true;
    }

    return false;
  };

  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedInfo, setSelectedInfo] = useState(null);

  // Scan History states
  const [history, setHistory] = useState([]);

  const [totalScans, setTotalScans] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // Risk Analysis states
  const [riskResult, setRiskResult] = useState(null);
  const [riskError, setRiskError] = useState("");

  // Get history from backend
  const fetchHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await axios.get(HISTORY_URL, {
  headers: {
    Authorization: `Bearer ${token}`
  }
});

      setHistory(response.data.history || []);
      setTotalScans(response.data.total_scans || 0);
    } catch (err) {
      if (handleAuthError(err)) return;
      console.error("History Error:", err);

      setHistoryError(
        "Unable to load scan history. Check backend connection."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Load history when website opens
  useEffect(() => {
    fetchHistory();
  }, []);

  // Clear history from database
  const clearHistory = async () => {
    if (history.length === 0) {
      setHistoryError("There is no scan history to clear.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete all scan history?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(HISTORY_URL, {
  headers: {
    Authorization: `Bearer ${token}`
  }
});

      setHistory([]);
      setTotalScans(0);
      setHistoryError("");
      setResult(null);
      setRiskResult(null);
    } catch (err) {
      if (handleAuthError(err)) return;
      console.error("Clear History Error:", err);

      setHistoryError("Unable to clear scan history.");
    }
  };
  // Play warning sound when phishing is detected
const playWarningSound = async () => {
  try {
    const AudioContext =
      window.AudioContext || window.webkitAudioContext;

    const audioContext = new AudioContext();
    await audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.type = "square";
    oscillator.frequency.value = 880;

    const now = audioContext.currentTime;

    for (let i = 0; i < 3; i++) {
      gain.gain.setValueAtTime(0.0001, now + i * 0.4);
      gain.gain.linearRampToValueAtTime(0.2, now + i * 0.4 + 0.05);
      gain.gain.setValueAtTime(0.0001, now + i * 0.4 + 0.2);
    }

    oscillator.start(now);
    oscillator.stop(now + 1.1);

    oscillator.onended = () => audioContext.close();
  } catch (error) {
    console.warn("Warning sound could not play:", error);
  }
};

  // Send URL to backend and perform risk analysis
  const handleScan = async (urlToScan = url) => {
    // Clear previous scan results first
    setResult(null);
    setRiskResult(null);
    setError("");
    setRiskError("");

    const enteredUrl = urlToScan.trim();

    if (!enteredUrl) {
      setError("Please enter a website URL.");
      return;
    }

    // Add HTTPS when the user does not specify a protocol
    let formattedUrl = enteredUrl;

    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = "https://" + formattedUrl;
    }

    // Validate URL without rejecting embedded credentials
    try {
      const parsedUrl = new URL(formattedUrl);

      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        !parsedUrl.hostname ||
        /\s/.test(formattedUrl)
      ) {
        setError("Please enter a valid website URL.");
        return;
      }
    } catch {
      setError("Please enter a valid website URL.");
      return;
    }

    setLoading(true);

    try {
      // First: submit URL and get ML prediction

      // First: submit URL and get ML prediction
      const response = await axios.post(
        API_URL,
        {
          url: formattedUrl
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          timeout: 10000
        }
      );
      setResult(response.data);

      if (
        String(response.data.prediction || "").toUpperCase().trim() ===
        "PHISHING"
      ) {
        playWarningSound();
      }

    

      // Second: perform URL risk analysis

      // Second: perform URL risk analysis
      try {
        const riskResponse = await axios.post(
          RISK_URL,
          {
            url: formattedUrl,
            scan_id: response.data.scan_id
          },
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            timeout: 10000
          }
        );

        setRiskResult(riskResponse.data);
      } catch (riskErr) {
        if (handleAuthError(riskErr)) return;
        console.error("Risk Analysis Error:", riskErr);

        setRiskError(
          "URL was submitted successfully, but risk analysis could not be completed. Please try again."
        );
      }

      // Refresh saved scan history
      await fetchHistory();

    } catch (err) {
      if (handleAuthError(err)) return;
      console.error("PhishGuard API Error:", err);


      if (err.response) {
        setError(
          err.response.data?.detail ||
          `Backend error: ${err.response.status}`
        );
      } else if (err.code === "ECONNABORTED") {
        setError("Request timed out. Please try again.");
      } else {
        setError(
          "Cannot connect to backend. Check whether FastAPI is running on port 8001."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Reusable information button
  const InfoButton = ({ infoKey }) => (
    <button
      className="info-button"
      type="button"
      onClick={() => setSelectedInfo(infoKey)}
    >
      Learn More <ArrowRight size={16} />
    </button>
  );

  // Format saved date and time
  const formatDate = (dateValue) => {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString();
  };

  // Correct indicator appearance
  const getIndicatorClass = (indicator) => {
    const status = String(indicator.status || "").toLowerCase();

    if (
      indicator.name === "HTTPS Connection" &&
      status === "not present"
    ) {
      return "indicator-warning";
    }

    if (
      status.startsWith("no ") ||
      status.startsWith("not ") ||
      status.startsWith("normal ")
    ) {
      return "indicator-normal";
    }

    if (
      status === "present" ||
      status.includes("detected") ||
      status.includes("long url") ||
      status.includes("unusual")
    ) {
      return "indicator-warning";
    }

    return "indicator-normal";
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
          <a href="#history">History</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
  <a href="#scanner" className="nav-button">
    Scan URL
  </a>

  <button
    type="button"
    className="nav-logout-button"
    onClick={onLogout}
  >
    <LogOut size={17} />
    Logout
  </button>
</div>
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
            <span>
              <LockKeyhole size={16} /> Security focused
            </span>

            <span>
              <BrainCircuit size={16} /> ML powered
            </span>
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
          <span className="tag">
            WEBSITE SECURITY CHECK
          </span>

          <h2>Check a Website URL</h2>

          <p>
            Enter a website address to analyze its phishing risk
            using machine learning and URL security indicators.
          </p>
        </div>

        <div className="scanner-box">

          <div className="input-wrapper">
            <Globe size={20} />

            <input
              type="text"
              placeholder="https://example.com"
              value={url}
              disabled={loading}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleScan();
                }
              }}
            />
          </div>

<button
  onClick={() => handleScan(url)}
  disabled={loading}
  type="button"
>
  <Search size={18} />
  {loading ? "Scanning..." : "Scan URL"}
</button>


        </div>

        <small className="scanner-note">
          Powered by a trained Machine Learning model that analyzes
          18 URL features to identify phishing and legitimate websites.
        </small>
        <QRScanner
  onURLDetected={handleScan}
  onInvalidQR={() => {
    setResult(null);
    setRiskResult(null);
    setError("");
    setRiskError("");
    setUrl("");
  }}
/>

        {loading && (
          <div className="scan-result">
            <Activity size={22} />
            <p>Analyzing URL using PhishGuard AI...</p>
          </div>
        )}

        {error && (
          <div className="scan-result error">
            <h3>Connection / Validation Error</h3>
            <p>{error}</p>
          </div>
        )}
        {/* Phishing Security Alert */}
        {result &&
          String(result.prediction || "").toUpperCase().trim() === "PHISHING" && (
            <div
              className="scan-result"
              style={{
                background: "#fff0f0",
                border: "2px solid #dc2626",
                borderRadius: "12px",
                padding: "22px",
                marginTop: "20px",
                color: "#991b1b"
              }}
              role="alert"
              aria-live="assertive"
            >
              <h2>🚨 DANGEROUS WEBSITE DETECTED!</h2>
              <h3>DO NOT TRUST THIS LINK!</h3>

              <p>
                This website looks suspicious and may be trying to steal
                your personal information.
              </p>

              <p>
                <strong>Website:</strong>{" "}
                {result.submitted_url || result.url || url}
              </p>

              <strong>Security Warning:</strong>
              <ul>
                <li>Do not enter your password.</li>
                <li>Do not share OTP or banking details.</li>
                <li>Do not make payments through this link.</li>
              </ul>

              <button
                type="button"
                onClick={playWarningSound}
                style={{
                  background: "#dc2626",
                  color: "white",
                  border: "none",
                  padding: "12px 20px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "bold"
                }}
              >
                🔊 Play Warning Sound
              </button>
            </div>
          )}

        {/* Legitimate Website Result */}
        {result &&
          String(result.prediction || "").toUpperCase().trim() === "LEGITIMATE" && (
            <div
              className="scan-result"
              style={{
                background: "#f0fdf4",
                border: "2px solid #16a34a",
                borderRadius: "12px",
                padding: "22px",
                marginTop: "20px",
                color: "#166534"
              }}
              role="status"
              aria-live="polite"
            >
              <h2>🟢 WEBSITE LOOKS SAFE</h2>
              <h3>NO PHISHING DETECTED</h3>

              <p>
                Our Machine Learning model did not detect suspicious phishing
                patterns in this website.
              </p>

              <p>
                <strong>Website:</strong>{" "}
                {result.submitted_url || result.url || url}
              </p>

              <p>
                <strong>Prediction:</strong> LEGITIMATE
              </p>

              {result.prediction_confidence !== null &&
                result.prediction_confidence !== undefined && (
                  <p>
                    <strong>Prediction Confidence:</strong>{" "}
                    {result.prediction_confidence}%
                  </p>
                )}

              <p>
                You can continue with normal caution. Never share passwords
                or OTPs with untrusted websites.
              </p>

              <small>
                This result does not guarantee that the website is completely
                safe.
              </small>
            </div>
          )}

        {/* Unknown Prediction Result */}
        {result &&
          !["PHISHING", "LEGITIMATE"].includes(
            String(result.prediction || "").toUpperCase().trim()
          ) && (
            <div className="scan-result">
              <h3>Unable to classify this website</h3>
              <p>Please try scanning the URL again.</p>
            </div>
          )}

        {/* Risk Analysis Error */}
        {riskError && (
          <div className="scan-result error">
            <h3>Risk Analysis Error</h3>
            <p>{riskError}</p>
          </div>
        )}

        {/* Risk Analysis Dashboard */}
        {riskResult && (
          <div className="risk-dashboard">

            <div className="risk-dashboard-heading">
              <div>
                <span className="tag">SECURITY REPORT</span>
                <h2>URL Risk Analysis</h2>
                <p>
                  Security indicators detected in the submitted URL.
                </p>
              </div>

              <ShieldCheck size={38} />
            </div>

            {/* Risk Score */}
            <div className="risk-score-card">

              <div className="risk-score-number">
                <span>{riskResult.risk_score}</span>
                <small>/ 100</small>
              </div>

              <div className="risk-score-details">
                <h3>
                  Risk Level: {riskResult.risk_level}
                </h3>

                <p>
                  Rule-based URL security assessment
                </p>

                <div className="risk-progress">
                  <div
                    className={`risk-progress-fill risk-${String(
                      riskResult.risk_level
                    ).toLowerCase()}`}
                    style={{
                      width: `${riskResult.risk_score}%`
                    }}
                  />
                </div>
              </div>

            </div>

            {/* Security Indicators */}
            <h3 className="risk-indicators-title">
              Security Indicators (
              {riskResult.total_indicators ||
                riskResult.indicators?.length ||
                0}
              )
            </h3>

            <div className="risk-indicators-grid">

              {(riskResult.indicators || []).map((indicator, index) => (
                <div
                  className="risk-indicator-card"
                  key={`${indicator.name}-${index}`}
                >

                  <div className="risk-indicator-top">
                    <strong>{indicator.name}</strong>

                    <span className={getIndicatorClass(indicator)}>
                      {indicator.status}
                    </span>
                  </div>

                  <p>{indicator.description}</p>

                </div>
              ))}

            </div>

            {/* Disclaimer */}
            <div className="risk-disclaimer">
              <ShieldCheck size={18} />

              <p>
                {riskResult.notice}
              </p>
            </div>

          </div>
        )}

      </section>

      {/* Features */}
      <section className="features-section" id="features">

        <div className="section-heading">
          <span className="tag">OUR CAPABILITIES</span>

          <h2>Smart Security Features</h2>

          <p>
            Technology designed to help identify suspicious websites.
          </p>
        </div>

        <div className="feature-grid">

          <article className="feature-card">
            <ScanSearch size={32} />
            <h3>URL Analysis</h3>
            <p>
              Analyze URL characteristics to identify suspicious patterns.
            </p>
            <InfoButton infoKey="urlAnalysis" />
          </article>

          <article className="feature-card">
            <BrainCircuit size={32} />
            <h3>Machine Learning</h3>
            <p>
              Use a trained ML model to classify phishing and legitimate URLs.
            </p>
            <InfoButton infoKey="machineLearning" />
          </article>

          <article className="feature-card">
            <Activity size={32} />
            <h3>Risk Analysis</h3>
            <p>
              Present understandable indicators related to URL security risks.
            </p>
            <InfoButton infoKey="riskAnalysis" />
          </article>

          <article className="feature-card">
            <Database size={32} />
            <h3>Scan History</h3>
            <p>
              Maintain records of previous scans for review and analysis.
            </p>
            <InfoButton infoKey="scanHistory" />
          </article>

        </div>
      </section>

      {/* Scan History */}
      <section className="history-section" id="history">

        <div className="section-heading">
          <span className="tag">
            <History size={16} />
            YOUR SCAN ACTIVITY
          </span>

          <h2>Scan History Dashboard</h2>

          <p>
            Review website URLs previously submitted through PhishGuard AI.
          </p>
        </div>

        {/* Total scans card */}
        <div className="history-summary">

          <div className="history-stat-card">
            <div className="history-stat-icon">
              <Database size={27} />
            </div>

            <div>
              <span>Total Scans</span>
              <h3>{totalScans}</h3>
              <small>Recorded in database</small>
            </div>
          </div>

          <div className="history-stat-card">
            <div className="history-stat-icon">
              <Clock size={27} />
            </div>

            <div>
              <span>Latest Activity</span>
              <h3>
                {history.length > 0 ? "Available" : "No activity"}
              </h3>
              <small>Previous scan records</small>
            </div>
          </div>

        </div>

        {/* History panel */}
        <div className="history-panel">

          <div className="history-header">

            <div>
              <h3>
                <History size={20} />
                Previous Scans
              </h3>

              <p>Your saved website scan records</p>
            </div>

            <div className="history-actions">

              <button
                type="button"
                className="history-refresh-button"
                onClick={fetchHistory}
                disabled={historyLoading}
              >
                <RefreshCw
                  size={16}
                  className={historyLoading ? "refresh-spinning" : ""}
                />
                {historyLoading ? "Refreshing..." : "Refresh"}
              </button>

              <button
                type="button"
                className="history-clear-button"
                onClick={clearHistory}
                disabled={historyLoading || history.length === 0}
              >
                <Trash2 size={16} />
                Clear History
              </button>

            </div>

          </div>

          {historyError && (
            <div className="history-error">
              {historyError}
            </div>
          )}

          {historyLoading && (
            <div className="history-empty">
              <Activity size={28} />
              <p>Loading scan history...</p>
            </div>
          )}

          {!historyLoading && history.length === 0 && (
            <div className="history-empty">
              <Database size={38} />
              <h3>No Scan History Found</h3>
              <p>
                Your submitted website URLs will appear here.
                Start by scanning a website above.
              </p>
              <a href="#scanner" className="history-scan-link">
                Scan a Website <ArrowRight size={16} />
              </a>
            </div> 
          )}

          {!historyLoading && history.length > 0 && (
            <div className="history-table-wrapper">

              <table className="history-table">

                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Website URL</th>
                    <th>Backend Status</th>
                    <th>Prediction</th>
                    <th>Risk Score</th>
                    <th>Risk Level</th>
                    <th>Scan Date & Time</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>

                      <td>#{item.id}</td>

                      <td className="history-url-cell">
                        <Globe size={16} />

                        <span title={item.url}>
                          {item.url}
                        </span>
  {String(item.prediction || "").trim().toUpperCase() === "LEGITIMATE" &&
  String(item.risk_level || "").trim().toUpperCase() === "LOW" &&
  /^https?:\/\//i.test(item.url || "") && (
      <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      title="Open website with caution"
      aria-label="Open website with caution"
    >
      <ExternalLink size={15} />
    </a>
)}

                      </td>

                      <td>
                        <span className="history-status">
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <span className="history-prediction">
                          {item.prediction || "Not Available"}
                        </span>
                      </td>

                      <td>
                        {item.risk_score !== null &&
                         item.risk_score !== undefined ? (
                          <strong className="history-risk-score">
                            {item.risk_score} / 100
                          </strong>
                        ) : (
                          <span className="history-pending">
                            Pending
                          </span>
                        )}
                      </td>

                      <td>
                        {item.risk_level ? (
                          <span
                            className={`history-risk-badge history-risk-${String(
                              item.risk_level
                            ).toLowerCase()}`}
                          >
                            {item.risk_level}
                          </span>
                        ) : (
                          <span className="history-pending">
                            Pending
                          </span>
                        )}
                      </td>

                      <td>{formatDate(item.scanned_at)}</td>

                    </tr>
                  ))}
                </tbody>

              </table>

            </div>
          )}

          <div className="history-footer">
            <span>
              <ShieldCheck size={15} />
              Stored using SQLite database
            </span>

            <span>
              Total records: {totalScans}
            </span>
          </div>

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
            <InfoButton infoKey="enterUrl" />
          </div>

          <div className="step-card">
            <span>02</span>
            <h3>Extract Features</h3>
            <p>The system extracts relevant characteristics from the URL.</p>
            <InfoButton infoKey="extractFeatures" />
          </div>

          <div className="step-card">
            <span>03</span>
            <h3>ML Prediction</h3>
            <p>The trained model analyzes the extracted features.</p>
            <InfoButton infoKey="mlPrediction" />
          </div>

          <div className="step-card">
            <span>04</span>
            <h3>Show Results</h3>
            <p>The application displays the prediction and risk information.</p>
            <InfoButton infoKey="showResults" />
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
          It combines URL feature extraction, Random Forest classification
          and rule-based security risk analysis.
        </p>

      </section>

      {/* Information Popup */}
      {selectedInfo && (
        <div
          className="info-overlay"
          onClick={() => setSelectedInfo(null)}
        >
          <div
            className="info-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-title"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="close-button"
              type="button"
              onClick={() => setSelectedInfo(null)}
              aria-label="Close information"
            >
              <X size={22} />
            </button>

            <span className="tag">
              <ShieldCheck size={16} />
              PHISHGUARD AI SECURITY GUIDE
            </span>

            <h2 id="info-title">
              {INFO_DETAILS[selectedInfo].title}
            </h2>

            <h4>
              {INFO_DETAILS[selectedInfo].subtitle}
            </h4>

            <p className="info-description">
              {INFO_DETAILS[selectedInfo].description}
            </p>

            <h3>Key Information</h3>

            <ul>
              {INFO_DETAILS[selectedInfo].points.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>

            <div className="info-example">
              <strong>Example</strong>
              <p>{INFO_DETAILS[selectedInfo].example}</p>
            </div>

            <div className="info-tip">
              <strong>Security Tip</strong>
              <p>{INFO_DETAILS[selectedInfo].tip}</p>
            </div>

            <button
              className="modal-done-button"
              type="button"
              onClick={() => setSelectedInfo(null)}
            >
              Got it
            </button>

          </div>
        </div>
      )}

      {/* Footer */}
      <footer>

        <div className="logo">
          <ShieldCheck size={24} />
          <span>PhishGuard <strong>AI</strong></span>
        </div>

        <p>
          Academic Project | Machine Learning Based Phishing Detection
        </p>

        <small>
          © 2026 PhishGuard AI. All rights reserved.
        </small>

      </footer>

    </div>
  );
}

// Login page is the first screen
// Login page is the first screen
function App() {
  const [token, setToken] = useState(null);

  const handleLogin = (accessToken) => {
    setToken(accessToken);
  };

  const handleLogout = () => {
    setToken(null);
  };

  return token ? (
    <ScannerApp
      onLogout={handleLogout}
      token={token}
    />
  ) : (
    <Login onLogin={handleLogin} />
  );
}

export default App;
