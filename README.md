
# 🛡️ PhishGuard AI

### Intelligent Phishing Website Detection and Prevention System Using Machine Learning

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-Random%20Forest-orange?style=for-the-badge)

## 📌 Project Overview

PhishGuard AI is an intelligent cybersecurity web application designed to detect potentially malicious and phishing websites using Machine Learning, URL-based security analysis, and Google Safe Browsing API integration.

The system analyzes website URLs and QR codes, identifies suspicious patterns, and provides security warnings along with detailed risk assessments. It also incorporates secure user authentication, email-based password recovery, and personalized scan history.

The primary objective of this project is to improve cybersecurity awareness and help users make informed decisions before accessing suspicious websites.

## 🎯 Objectives

- Detect phishing websites using Machine Learning.
- Identify suspicious URLs embedded within QR codes.
- Provide real-time security alerts and risk assessments.
- Integrate external threat intelligence for enhanced detection.
- Implement secure authentication and personalized scan history.
- Promote safer browsing and cybersecurity awareness.

## ✨ Key Features

- **AI-Powered URL Detection:** Classifies URLs as legitimate or phishing using a Random Forest model.
- **Google Safe Browsing:** Checks URLs against available threat intelligence.
- **Risk Analysis Dashboard:** Displays security indicators, risk scores, and risk levels.
- **QR Code Scanner:** Supports camera scanning and QR image uploads.
- **Phishing Alerts:** Provides visual warnings and audible security alerts.
- **Secure Authentication:** Supports user registration, login, logout, and JWT authentication.
- **Password Recovery:** Enables secure password resetting through email OTP verification.
- **Scan History:** Maintains personalized website analysis records.
- **Password Protection:** Uses Argon2id password hashing.
- **Navigation Protection:** Restricts external links for unsafe scan results.

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[URL and QR Scanner]
    C --> D[FastAPI Backend]
    D --> E[Google Safe Browsing]
    D --> F[URL Feature Extraction]
    F --> G[Random Forest Model]
    E --> H[Detection Decision]
    G --> H
    H --> I[Risk Analysis]
    I --> J[Security Results and Alerts]
    D --> K[(SQLite Database)]
    J --> B
```

## 💻 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, HTML, CSS, JavaScript |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Random Forest, Scikit-learn |
| Data Processing | Pandas, NumPy, Joblib |
| Database | SQLite |
| Authentication | JWT, Argon2id |
| Threat Intelligence | Google Safe Browsing API |
| QR Scanner | HTML5 QR Code |
| Email Service | Gmail SMTP |
| Development Tools | VS Code, Git, GitHub |

## 🤖 Machine Learning Model

The system uses a Random Forest classifier to identify phishing and legitimate websites based on structural and lexical URL characteristics.

| Parameter | Details |
|---|---|
| Algorithm | Random Forest Classifier |
| Dataset | PhiUSIIL Phishing URL Dataset |
| Dataset Source | UCI Machine Learning Repository |
| Total URLs | 235,795 |
| Legitimate URLs | 134,850 |
| Phishing URLs | 100,945 |
| Extracted Features | 18 |
| Number of Trees | 100 |
| Maximum Depth | 18 |
| Validation Method | Hostname-wise splitting |
| Validation Accuracy | Approximately 97% |

Dataset: https://archive.ics.uci.edu/dataset/967

The model analyzes features such as URL length, hostname structure, HTTPS usage, IP addresses, special characters, suspicious keywords, subdomains, and URL shortening services.

The reported accuracy represents validation performance and does not guarantee detection of every phishing website.

## 📊 Security Risk Analysis

The application evaluates URL security indicators and generates a risk score between 0 and 100.

| Risk Score | Risk Level |
|---|---|
| 0–19 | 🟢 Low Risk |
| 20–44 | 🟡 Medium Risk |
| 45–100 | 🔴 High Risk |

The risk analysis dashboard provides understandable security indicators to help users identify potentially suspicious website characteristics.

## 🔐 Security Implementation

- JWT-based authentication with 60-minute token expiration.
- Argon2id password hashing.
- Email OTP-based password recovery.
- Secure OTP generation, hashing, and expiration.
- Protected REST API endpoints.
- User-specific scan history and access control.
- Environment-based secret management.
- QR code analysis without automatically opening website links.

## 📁 Project Structure

```text
PhishGuard-AI/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   └── Login.css
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── QRScanner.jsx
│   │   └── QRScanner.css
│   └── package.json
├── ml_model/
│   ├── download_dataset.py
│   ├── feature_extraction.py
│   ├── train_model.py
│   └── test_model.py
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/DhanaLakshmi5B1/PhishGuard-AI.git
cd PhishGuard-AI
```

### 2. Install Backend Dependencies

```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
```

### 3. Configure Environment Variables

For a fresh installation:

```powershell
Copy-Item backend/.env.example backend/.env
```

Configure the following variables with your own credentials:

```env
PHISHGUARD_SECRET_KEY=your_generated_secret_key
SMTP_EMAIL=your_email@gmail.com
SMTP_APP_PASSWORD=your_gmail_app_password
SAFE_BROWSING_API_KEY=your_google_api_key
```

Generate a secure JWT secret using Python:

```powershell
.\backend\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_hex(32))"
```

### 4. Download Dataset and Train Model

```powershell
.\backend\.venv\Scripts\python.exe ml_model/download_dataset.py
.\backend\.venv\Scripts\python.exe ml_model/train_model.py
```

### 5. Run Backend

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8001
```

### 6. Run Frontend

Open another terminal from the project root:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:8001 |
| API Documentation | http://127.0.0.1:8001/docs |

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | Backend health check |
| POST | /auth/register | User registration |
| POST | /auth/login | User authentication |
| POST | /auth/forgot-password | Request OTP |
| POST | /auth/reset-password | Reset password |
| POST | /analyze | Website URL analysis |
| POST | /risk-analysis | Security risk assessment |
| GET | /history | Retrieve scan history |
| DELETE | /history | Clear scan history |

Scan, risk analysis, and history endpoints require JWT authentication.

## 📈 Experimental Results

| Test Website | Prediction | Risk Score |
|---|---|---|
| wikipedia.org | Legitimate | 0/100 |
| github.com | Legitimate | 0/100 |
| paypal-login-security-check.example.invalid | Phishing | 85/100 |

The phishing example uses a reserved, non-live domain for safe testing.

Functional testing included URL detection, QR scanning, warning sounds, authentication, password recovery, unauthorized access rejection, and user-specific history isolation.

## 🚀 Future Enhancements

- Hybrid Machine Learning using XGBoost and LightGBM.
- Explainable Artificial Intelligence.
- Browser extension for real-time phishing protection.
- Advanced domain reputation analysis.
- Multilingual security alerts.
- Enhanced authentication and rate limiting.
- Cloud deployment and mobile application integration.

## 👥 Development Team

| Name | Role |
|---|---|
| Kandepu Dhana Lakshmi | Team Leader |
| Kandimalla Niharika | Team Member |
| Gongati Venkata Sai Prakash Reddy | Team Member |
| Kojja Sai Gopi Bhaskar | Team Member |

**Department of Computer Science and Engineering**  
**Tirumala Engineering College, Narasaraopet**  
**Final Year B.Tech Project**

## 📚 References

- [UCI Phishing URL Dataset](https://archive.ics.uci.edu/dataset/967)
- [Phishing Detection System Through Hybrid Machine Learning — Academic Reference](https://github.com/Dhivyashri-26/PHISHING-DETECTION-SYSTEM-THROUGH-HYBRID-MACHINE-LEARNING-BASED-ON-URL)
- [Scikit-learn](https://scikit-learn.org/)
- [Google Safe Browsing](https://developers.google.com/safe-browsing)
- [FastAPI](https://fastapi.tiangolo.com/)
- [React.js](https://react.dev/)

## ⚠️ Disclaimer

PhishGuard AI is developed for academic and cybersecurity awareness purposes. Detection results may contain false positives or false negatives. The application provides security warnings and interface-level protection, not browser-wide blocking.

The current implementation has been tested locally. Comprehensive production security auditing and cloud deployment remain future work.

---

<div align="center">

### 🛡️ PhishGuard AI

**Detect Threats • Protect Users • Promote Safer Browsing**

⭐ Thank you for visiting our repository!

</div>
