
import os
import re
import sqlite3
from database import (
    get_connection,
    execute_query,
    IS_POSTGRES,
    INTEGRITY_ERRORS
)
import smtplib
import secrets
import hashlib
import hmac
import ipaddress
import sys
import socket

import joblib
import pandas as pd
import jwt
import requests

from dotenv import load_dotenv
from email.message import EmailMessage
from pathlib import Path
from datetime import datetime, timezone, timedelta
from urllib.parse import urlsplit

from pwdlib import PasswordHash
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl


# =====================================
# FASTAPI APPLICATION
# =====================================

app = FastAPI(
    title="PhishGuard AI",
    description="Advanced Intelligent Phishing Website Detection System",
    version="2.2.0"
)


# =====================================
# CORS CONFIGURATION
# =====================================

load_dotenv(Path(__file__).resolve().parent / ".env")

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

ALLOWED_ORIGINS.extend(
    origin.strip().rstrip("/")
    for origin in os.getenv("FRONTEND_ORIGINS", "").split(",")
    if origin.strip()
)



# =====================================
# BASIC API RATE LIMITING
# =====================================

from collections import OrderedDict, deque
from threading import Lock
from time import monotonic
from fastapi import Request
from fastapi.responses import JSONResponse

RATE_LIMIT_RULES = {
    "/auth/login": (10, 60),
    "/auth/register": (5, 60),
    "/auth/forgot-password": (3, 60),
    "/auth/reset-password": (5, 60),
    "/analyze": (20, 60),
    "/risk-analysis": (30, 60),
    "/history": (60, 60)
}

RATE_LIMIT_BUCKETS = OrderedDict()
RATE_LIMIT_LOCK = Lock()
RATE_LIMIT_MAX_BUCKETS = 10000


@app.middleware("http")
async def api_rate_limit(request: Request, call_next):

    rule = RATE_LIMIT_RULES.get(request.url.path.rstrip("/"))

    if (
        os.getenv("PHISHGUARD_RATE_LIMIT", "false").lower() != "true"
        or request.method == "OPTIONS"
        or rule is None
    ):
        return await call_next(request)

    limit, window = rule

    client = request.client.host if request.client else "unknown"
    key = (client, request.url.path.rstrip("/"))
    now = monotonic()

    with RATE_LIMIT_LOCK:

        if key not in RATE_LIMIT_BUCKETS:

            if len(RATE_LIMIT_BUCKETS) >= RATE_LIMIT_MAX_BUCKETS:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Server busy. Please try again later."},
                    headers={"Retry-After": "60"}
                )

            RATE_LIMIT_BUCKETS[key] = deque()

        bucket = RATE_LIMIT_BUCKETS[key]

        while bucket and now - bucket[0] >= window:
            bucket.popleft()

        if len(bucket) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please try again later."},
                headers={"Retry-After": str(window)}
            )

        bucket.append(now)
        RATE_LIMIT_BUCKETS.move_to_end(key)

        while RATE_LIMIT_BUCKETS:
            oldest = next(iter(RATE_LIMIT_BUCKETS))
            timestamps = RATE_LIMIT_BUCKETS[oldest]

            if timestamps and now - timestamps[-1] < 60:
                break

            RATE_LIMIT_BUCKETS.popitem(last=False)

    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================
# FILE PATHS AND ENVIRONMENT
# =====================================

BASE_DIR = Path(__file__).resolve().parent
DATABASE = os.getenv(
    "PHISHGUARD_DB_PATH",
    str(BASE_DIR / "phishguard.db")
)

DATABASE = str(Path(DATABASE).expanduser().resolve())
Path(DATABASE).parent.mkdir(parents=True, exist_ok=True)



SMTP_EMAIL = os.getenv("SMTP_EMAIL")
SMTP_APP_PASSWORD = os.getenv("SMTP_APP_PASSWORD")
SAFE_BROWSING_API_KEY = os.getenv("SAFE_BROWSING_API_KEY")

OTP_EXPIRE_MINUTES = 5
OTP_MAX_ATTEMPTS = 5

ML_MODEL_DIR = BASE_DIR.parent / "ml_model"
MODEL_PATH = ML_MODEL_DIR / "model.pkl"

sys.path.insert(0, str(ML_MODEL_DIR))

from feature_extraction import extract_features, normalize_url


# =====================================
# AUTHENTICATION CONFIGURATION
# =====================================

SECRET_KEY = os.getenv("PHISHGUARD_SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError(
        "PHISHGUARD_SECRET_KEY is missing. "
        "Set the environment variable before starting the backend."
    )

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        email = payload.get("sub")

        if not email:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token."
            )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token."
        )

    connection = get_connection()

    try:
        user = execute_query(connection,
            "SELECT id, email FROM users WHERE email = ?",
            (email,)
        ).fetchone()
    finally:
        connection.close()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found."
        )

    return {"id": user["id"], "email": user["email"]}

password_hash = PasswordHash.recommended()


def create_access_token(email: str):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": email,
        "exp": expire
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# =====================================
# LOAD TRAINED ML MODEL
# =====================================

model = None
feature_names = []
ML_MODEL_ERROR = None


def load_ml_model():

    global model, feature_names, ML_MODEL_ERROR

    try:

        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Trained model not found: {MODEL_PATH}"
            )

        saved_data = joblib.load(MODEL_PATH)

        model = saved_data["model"]
        feature_names = saved_data["feature_names"]

        ML_MODEL_ERROR = None

        print("PhishGuard AI ML model loaded successfully!")
        print("Model features:", len(feature_names))

    except Exception as error:

        model = None
        feature_names = []
        ML_MODEL_ERROR = str(error)

        print("ML MODEL LOADING FAILED:", error)


load_ml_model()


# =====================================
# DATABASE CONFIGURATION
# =====================================

def create_database():

    if IS_POSTGRES:
        return

    connection = get_connection()

    try:

        execute_query(connection, """
            CREATE TABLE IF NOT EXISTS scan_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                url TEXT NOT NULL,
                status TEXT NOT NULL,
                message TEXT NOT NULL,
                prediction TEXT NOT NULL,
                scanned_at TEXT NOT NULL,
                risk_score INTEGER,
                risk_level TEXT
            )
        """)

        execute_query(connection, """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        execute_query(connection, """
            CREATE TABLE IF NOT EXISTS password_reset_otps (
                email TEXT PRIMARY KEY,
                otp_hash TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)

        columns = [
            row[1]
            for row in execute_query(connection,
                "PRAGMA table_info(scan_history)"
            ).fetchall()
        ]

        if "risk_score" not in columns:
            execute_query(connection,
                "ALTER TABLE scan_history ADD COLUMN risk_score INTEGER"
            )

        if "risk_level" not in columns:
            execute_query(connection,
                "ALTER TABLE scan_history ADD COLUMN risk_level TEXT"
            )

        if "user_id" not in columns:
            execute_query(connection,
                "ALTER TABLE scan_history ADD COLUMN user_id INTEGER"
            )

        connection.commit()

    finally:
        connection.close()


create_database()


# =====================================
# SEND PASSWORD RESET OTP EMAIL
# =====================================

def send_reset_otp_email(receiver_email, otp):

    if not SMTP_EMAIL or not SMTP_APP_PASSWORD:
        raise RuntimeError(
            "Gmail SMTP configuration is missing."
        )

    message = EmailMessage()

    message["Subject"] = "PhishGuard AI - Password Reset OTP"
    message["From"] = SMTP_EMAIL
    message["To"] = receiver_email

    message.set_content(
        f"""
Hello,

Your PhishGuard AI password reset OTP is:

{otp}

This OTP is valid for 5 minutes.

Do not share this OTP with anyone.

If you did not request a password reset, please ignore this email.

Regards,
PhishGuard AI Security Team
"""
    )

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(SMTP_EMAIL, SMTP_APP_PASSWORD)
        server.send_message(message)


# =====================================
# REQUEST MODELS
# =====================================

class URLRequest(BaseModel):
    url: HttpUrl


class RegisterRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str


class RiskRequest(BaseModel):
    url: HttpUrl
    scan_id: int


# =====================================
# EMAIL VALIDATION
# =====================================

def validate_email(email: str):

    email = email.strip().lower()

    pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

    if not re.match(pattern, email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    return email


# =====================================
# USER REGISTRATION
# =====================================

@app.post("/auth/register", status_code=201)
def register_user(request: RegisterRequest):

    email = validate_email(request.email)

    if len(request.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters."
        )

    hashed_password = password_hash.hash(request.password)

    connection = get_connection()

    try:

        execute_query(connection,
            """
            INSERT INTO users
            (email, password_hash, created_at)
            VALUES (?, ?, ?)
            """,
            (
                email,
                hashed_password,
                datetime.now(timezone.utc).isoformat()
            )
        )

        connection.commit()

    except INTEGRITY_ERRORS:

        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    finally:
        connection.close()

    return {
        "status": "success",
        "message": "User registered successfully.",
        "email": email
    }


# =====================================
# USER LOGIN
# =====================================

@app.post("/auth/login")
def login_user(request: LoginRequest):

    email = validate_email(request.email)

    connection = get_connection()

    try:

        user = execute_query(connection,
            """
            SELECT id, email, password_hash
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

    finally:
        connection.close()

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    try:

        password_is_valid = password_hash.verify(
            request.password,
            user["password_hash"]
        )

    except Exception:
        password_is_valid = False

    if not password_is_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    access_token = create_access_token(email)

    return {
        "status": "success",
        "message": "Login successful.",
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user["id"],
            "email": user["email"]
        }
    }


# =====================================
# FORGOT PASSWORD - SEND OTP
# =====================================

@app.post("/auth/forgot-password")
def forgot_password(request: ForgotPasswordRequest):

    if os.getenv("PHISHGUARD_ENABLE_OTP", "true").lower() != "true":
        raise HTTPException(
            status_code=503,
            detail="Password reset is temporarily unavailable."
        )


    email = validate_email(request.email)

    connection = get_connection()

    try:

        user = execute_query(connection,
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if user is None:
            return {
                "status": "success",
                "message": "If the account exists, an OTP will be sent."
            }

        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = hashlib.sha256(
            otp.encode()
        ).hexdigest()

        expires_at = (
            datetime.now(timezone.utc)
            + timedelta(minutes=OTP_EXPIRE_MINUTES)
        ).isoformat()

        execute_query(connection,
            """
            INSERT INTO password_reset_otps
            (email, otp_hash, expires_at, attempts, created_at)
            VALUES (?, ?, ?, 0, ?)
            ON CONFLICT(email) DO UPDATE SET
                otp_hash = excluded.otp_hash,
                expires_at = excluded.expires_at,
                attempts = 0,
                created_at = excluded.created_at
            """,
            (
                email,
                otp_hash,
                expires_at,
                datetime.now(timezone.utc).isoformat()
            )
        )

        connection.commit()

    finally:
        connection.close()

    try:

        send_reset_otp_email(email, otp)

    except Exception as error:

        print("OTP EMAIL ERROR:", error)

        connection = get_connection()

        try:
            execute_query(connection,
                "DELETE FROM password_reset_otps WHERE email = ?",
                (email,)
            )
            connection.commit()

        finally:
            connection.close()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to send OTP email. "
                "Please check Gmail configuration."
            )
        )

    return {
        "status": "success",
        "message": "OTP sent to your registered email address.",
        "expires_in": OTP_EXPIRE_MINUTES * 60
    }


# =====================================
# RESET PASSWORD - VERIFY OTP
# =====================================

@app.post("/auth/reset-password")
def reset_password(request: ResetPasswordRequest):

    if os.getenv("PHISHGUARD_ENABLE_OTP", "true").lower() != "true":
        raise HTTPException(
            status_code=503,
            detail="Password reset is temporarily unavailable."
        )


    email = validate_email(request.email)

    if len(request.new_password) < 8:
        raise HTTPException(
            status_code=400,
            detail="New password must contain at least 8 characters."
        )

    if (
        len(request.otp) != 6
        or not request.otp.isdigit()
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid 6-digit OTP."
        )

    connection = get_connection()

    try:

        record = execute_query(connection,
            """
            SELECT otp_hash, expires_at, attempts
            FROM password_reset_otps
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if record is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired OTP. Request a new OTP."
            )

        if record["attempts"] >= OTP_MAX_ATTEMPTS:

            execute_query(connection,
                "DELETE FROM password_reset_otps WHERE email = ?",
                (email,)
            )

            connection.commit()

            raise HTTPException(
                status_code=400,
                detail="Too many incorrect attempts. Request a new OTP."
            )

        expiry_time = datetime.fromisoformat(
            record["expires_at"]
        )

        if datetime.now(timezone.utc) >= expiry_time:

            execute_query(connection,
                "DELETE FROM password_reset_otps WHERE email = ?",
                (email,)
            )

            connection.commit()

            raise HTTPException(
                status_code=400,
                detail="OTP has expired. Request a new OTP."
            )

        supplied_hash = hashlib.sha256(
            request.otp.encode()
        ).hexdigest()

        if not hmac.compare_digest(
            supplied_hash,
            record["otp_hash"]
        ):

            new_attempts = record["attempts"] + 1

            if new_attempts >= OTP_MAX_ATTEMPTS:

                execute_query(connection,
                    "DELETE FROM password_reset_otps WHERE email = ?",
                    (email,)
                )

            else:

                execute_query(connection,
                    """
                    UPDATE password_reset_otps
                    SET attempts = ?
                    WHERE email = ?
                    """,
                    (new_attempts, email)
                )

            connection.commit()

            raise HTTPException(
                status_code=400,
                detail="Incorrect OTP. Please try again."
            )

        hashed_password = password_hash.hash(
            request.new_password
        )

        execute_query(connection,
            """
            UPDATE users
            SET password_hash = ?
            WHERE email = ?
            """,
            (hashed_password, email)
        )

        execute_query(connection,
            "DELETE FROM password_reset_otps WHERE email = ?",
            (email,)
        )

        connection.commit()

    finally:
        connection.close()

    return {
        "status": "success",
        "message": "Password reset successfully. Please sign in."
    }


# =====================================
# DOMAIN DNS VALIDATION
# =====================================

def check_domain_exists(url):

    parsed_url = urlsplit(str(url))
    hostname = parsed_url.hostname

    if not hostname:
        return False

    try:
        ipaddress.ip_address(hostname)
        return True

    except ValueError:
        pass

    if hostname.endswith(".invalid"):
        return False

    try:

        socket.getaddrinfo(
            hostname,
            None,
            type=socket.SOCK_STREAM
        )

        return True

    except (socket.gaierror, OSError):

        return False


# =====================================
# GOOGLE SAFE BROWSING CHECK
# =====================================

def check_google_safe_browsing(url):

    if not SAFE_BROWSING_API_KEY:
        print("Safe Browsing API key is missing.")
        return None

    endpoint = (
        "https://safebrowsing.googleapis.com/"
        "v5alpha1/urls:search"
    )

    params = [
        ("key", SAFE_BROWSING_API_KEY),
        ("urls", str(url)),
        ("alt", "json")
    ]

    try:

        response = requests.get(
            endpoint,
            params=params,
            timeout=10
        )

        response.raise_for_status()

        result = response.json()

        threats = result.get("threats", [])

        if threats:
            print("Google Safe Browsing: Threat detected.")
            return True

        print("Google Safe Browsing: No known threat match.")
        return False

    except requests.RequestException as error:

        print("Google Safe Browsing API error:", error)
        return None

    except ValueError as error:

        print("Google Safe Browsing response error:", error)
        return None


# =====================================
# ML PREDICTION + GOOGLE SAFE BROWSING
# =====================================

def predict_url(submitted_url):

    if model is None:
        raise RuntimeError(
            "ML model is unavailable. Check model.pkl and backend logs."
        )

    normalized_url = normalize_url(submitted_url)

    safe_browsing_result = check_google_safe_browsing(
        normalized_url
    )

    # Google Safe Browsing reports a known threat.
    if safe_browsing_result is True:
        return "PHISHING", 99.0

    # Recognize the exact official GitHub hostname.
    parsed_url = urlsplit(normalized_url)
    hostname = (parsed_url.hostname or "").lower()

    if (
        safe_browsing_result is False
        and hostname == "github.com"
    ):
        print("GitHub domain recognized. No known threat found.")
        return "LEGITIMATE", 95.0

    # Use the ML model when Safe Browsing has no match
    # or when the API is unavailable.
    extracted_features = extract_features(normalized_url)

    input_data = pd.DataFrame(
        [extracted_features],
        columns=feature_names
    )

    prediction_value = int(
        model.predict(input_data)[0]
    )

    probabilities = model.predict_proba(input_data)[0]

    class_probabilities = {
        int(class_label): float(probability)
        for class_label, probability in zip(
            model.classes_,
            probabilities
        )
    }

    prediction = (
        "PHISHING" if prediction_value == 1
        else "LEGITIMATE"
    )

    confidence = (
        class_probabilities[prediction_value] * 100
    )

    return prediction, round(confidence, 2)


# =====================================
# HOME ROUTE
# =====================================

@app.get("/")
def home():

    return {
        "message": "Welcome to PhishGuard AI Backend!",
        "status": "Running successfully",
        "version": "2.2.0",
        "ml_model_loaded": model is not None
    }


# =====================================
# HEALTH CHECK
# =====================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "project": "PhishGuard AI",
        "version": "2.2.0",
        "ml_model_loaded": model is not None
    }


# =====================================
# URL ANALYSIS + DNS + ML PREDICTION
# =====================================

@app.post("/analyze")
def analyze_url(
    request: URLRequest,
    current_user: dict = Depends(get_current_user)
):

    submitted_url = str(request.url)

    # DNS validation is informational only.
    domain_resolved = check_domain_exists(submitted_url)

    scanned_at = datetime.now(timezone.utc).isoformat()

    try:

        prediction, confidence = predict_url(submitted_url)

        status = "Analysis completed"

        if domain_resolved:
            message = (
                "Domain DNS validation passed. "
                "Google Safe Browsing and Machine Learning "
                "URL prediction completed."
            )
            domain_status = "DNS resolved"

        else:
            message = (
                "Domain DNS resolution failed. "
                "Google Safe Browsing and URL feature analysis "
                "were attempted without DNS verification."
            )
            domain_status = "DNS not resolved"

        ml_status = "success"

    except Exception as error:

        print("URL ANALYSIS ERROR:", error)

        prediction = "Not available"
        confidence = None

        status = "ML model unavailable"
        message = str(error)

        ml_status = "error"

        domain_status = (
            "DNS resolved" if domain_resolved
            else "DNS not resolved"
        )

    connection = get_connection()

    try:
        cursor = execute_query(connection,
            """
            INSERT INTO scan_history
            (url, status, message, prediction, scanned_at, user_id)
            VALUES (?, ?, ?, ?, ?, ?)
            RETURNING id
            """,
            (
                submitted_url,
                status,
                message,
                prediction,
                scanned_at,
                current_user["id"]
            )
        )


        scan_id = cursor.fetchone()["id"]

        connection.commit()

    finally:
        connection.close()

    return {
        "scan_id": scan_id,
        "submitted_url": submitted_url,
        "message": message,
        "status": status,
        "prediction": prediction,
        "prediction_confidence": confidence,
        "ml_status": ml_status,
        "domain_status": domain_status,
        "scanned_at": scanned_at
    }


# =====================================
# ADVANCED URL RISK ANALYSIS
# =====================================

@app.post("/risk-analysis")
def risk_analysis(
    request: RiskRequest,
    current_user: dict = Depends(get_current_user)
):

    submitted_url = str(request.url)
    scan_id = request.scan_id

    parsed_url = urlsplit(submitted_url)
    hostname = (parsed_url.hostname or "").lower()

    score = 0
    indicators = []

    # 1. HTTPS CHECK

    if parsed_url.scheme == "https":
        https_status = "Present"

    else:
        score += 15
        https_status = "Not present"

    indicators.append({
        "name": "HTTPS Connection",
        "status": https_status,
        "description": (
            "The URL uses HTTPS encryption."
            if parsed_url.scheme == "https"
            else "The URL does not use HTTPS."
        )
    })

    # 2. URL LENGTH CHECK

    if len(submitted_url) > 75:
        score += 10
        length_status = "Long URL"

    else:
        length_status = "Normal URL length"

    indicators.append({
        "name": "URL Length",
        "status": length_status,
        "description": (
            f"The URL contains {len(submitted_url)} characters."
        )
    })

    # 3. IP ADDRESS CHECK

    try:
        ipaddress.ip_address(hostname)
        score += 25
        ip_status = "IP address detected"

    except ValueError:
        ip_status = "No IP address detected"

    indicators.append({
        "name": "IP Address Usage",
        "status": ip_status,
        "description": (
            "Checks whether the website uses an IP address "
            "instead of a domain name."
        )
    })

    # 4. AT SYMBOL CHECK

    if "@" in submitted_url:
        score += 20
        at_status = "Present"

    else:
        at_status = "Not present"

    indicators.append({
        "name": "At Symbol",
        "status": at_status,
        "description": "Checks for the @ symbol in the URL."
    })

    # 5. URL SHORTENER CHECK

    shorteners = [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "is.gd",
        "cutt.ly",
        "shorturl.at"
    ]

    if hostname in shorteners:
        score += 15
        shortener_status = "Shortener detected"

    else:
        shortener_status = "No known shortener detected"

    indicators.append({
        "name": "URL Shortener",
        "status": shortener_status,
        "description": (
            "Checks whether the URL uses a known shortening service."
        )
    })

    # 6. SUBDOMAIN CHECK

    try:
        ipaddress.ip_address(hostname)
        subdomain_count = 0

    except ValueError:
        domain_parts = hostname.split(".")
        subdomain_count = max(0, len(domain_parts) - 2)

    if subdomain_count > 1:
        score += 10
        subdomain_status = "Many subdomains detected"

    else:
        subdomain_status = "Normal subdomain count"

    indicators.append({
        "name": "Subdomain Check",
        "status": subdomain_status,
        "description": (
            f"The hostname contains {subdomain_count} "
            "subdomain part(s)."
        )
    })

    # 7. PUNYCODE CHECK

    if "xn--" in hostname:
        score += 15
        punycode_status = "Punycode detected"

    else:
        punycode_status = "Not detected"

    indicators.append({
        "name": "Punycode Check",
        "status": punycode_status,
        "description": (
            "Checks for encoded international domain name patterns."
        )
    })

    # 8. SUSPICIOUS KEYWORD DETECTION

    suspicious_keywords = [
        "verify-account",
        "account-verification",
        "password-reset",
        "secure-login",
        "wallet-connect",
        "billing-update",
        "confirm-identity",
        "account-suspended",
        "bank-verification",
        "paypal-login",
        "login-security",
        "security-check",
        "account-verify",
        "signin-verify"
    ]

    url_content = (
        hostname + " " +
        parsed_url.path + " " +
        parsed_url.query
    ).lower()

    detected_keywords = [
        keyword
        for keyword in suspicious_keywords
        if keyword in url_content
    ]

    if detected_keywords:
        score += 10
        keyword_status = "Suspicious keywords detected"

    else:
        keyword_status = "No suspicious keywords detected"

    indicators.append({
        "name": "Suspicious Keyword Detection",
        "status": keyword_status,
        "description": (
            "Detected keywords: "
            + ", ".join(detected_keywords)
            if detected_keywords
            else "No configured suspicious keyword patterns found."
        )
    })

    # 9. EMBEDDED CREDENTIALS CHECK

    has_credentials = (
        parsed_url.username is not None
        or parsed_url.password is not None
    )

    if has_credentials:
        score += 15
        credentials_status = "Embedded credentials detected"

    else:
        credentials_status = "No embedded credentials detected"

    indicators.append({
        "name": "Embedded Credentials",
        "status": credentials_status,
        "description": (
            "Checks whether username or password information "
            "is embedded in the URL."
        )
    })

    # 10. UNUSUAL PORT DETECTION

    try:
        port = parsed_url.port

    except ValueError:
        port = None

    normal_ports = {
        "http": 80,
        "https": 443
    }

    expected_port = normal_ports.get(parsed_url.scheme)

    if port is not None and port != expected_port:
        score += 10
        port_status = f"Unusual port detected: {port}"

    else:
        port_status = "Normal port usage"

    indicators.append({
        "name": "Unusual Port Detection",
        "status": port_status,
        "description": (
            f"The URL uses port {port}."
            if port is not None
            else "No unusual explicit port detected."
        )
    })

    # 11. EXCESSIVE HYPHEN DETECTION

    hyphen_count = hostname.count("-")

    if hyphen_count >= 3:
        score += 10
        hyphen_status = "Excessive hyphens detected"

    else:
        hyphen_status = "Normal hyphen usage"

    indicators.append({
        "name": "Hyphen Detection",
        "status": hyphen_status,
        "description": (
            f"The hostname contains {hyphen_count} hyphen(s)."
        )
    })

    # =====================================
    # FINAL RISK SCORE + ML PREDICTION
    # =====================================

    connection = get_connection()

    try:

        record = execute_query(connection,
            """
            SELECT prediction
            FROM scan_history
            WHERE id = ? AND url = ? AND user_id = ?
            """,
            (scan_id, submitted_url, current_user["id"])
        ).fetchone()

        if record is None:
            raise HTTPException(
                status_code=404,
                detail=(
                    "Scan record not found. "
                    "Please scan the URL again."
                )
            )

        ml_prediction = str(
            record["prediction"]
        ).upper().strip()

        if ml_prediction == "PHISHING":

            indicators.append({
                "name": "Machine Learning Prediction",
                "status": "PHISHING",
                "description": (
                    "The machine learning model detected "
                    "phishing indicators."
                )
            })

            score = max(score, 85)

        elif ml_prediction == "LEGITIMATE":

            indicators.append({
                "name": "Machine Learning Prediction",
                "status": "LEGITIMATE",
                "description": (
                    "The machine learning model classified "
                    "this URL as legitimate. This does not "
                    "guarantee that the website is safe."
                )
            })

        else:

            indicators.append({
                "name": "Machine Learning Prediction",
                "status": "Not available",
                "description": (
                    "A valid ML prediction was not available "
                    "for this scan."
                )
            })

        score = min(score, 100)

        if score < 20:
            risk_level = "Low"

        elif score < 45:
            risk_level = "Medium"

        else:
            risk_level = "High"
        cursor = execute_query(connection,
            """
            UPDATE scan_history
            SET risk_score = ?, risk_level = ?
            WHERE id = ? AND url = ? AND user_id = ?
            """,
            (
                score,
                risk_level,
                scan_id,
                submitted_url,
                current_user["id"]
            )
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Scan record not found."
            )

        connection.commit()

    finally:
        connection.close()

    return {
        "scan_id": scan_id,
        "url": submitted_url,
        "risk_score": score,
        "risk_level": risk_level,
        "total_indicators": len(indicators),
        "indicators": indicators,
        "notice": (
            "Risk score combines rule-based URL indicators "
            "and the machine learning prediction. "
            "Neither result guarantees website safety."
        )
    }


# =====================================
# SCAN HISTORY
# =====================================

@app.get("/history")
def get_scan_history(
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:

        records = execute_query(connection,
            """
            SELECT *
            FROM scan_history
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (current_user["id"],)
        ).fetchall()

    finally:
        connection.close()

    return {
        "total_scans": len(records),
        "history": [
            dict(record)
            for record in records
        ]
    }

# =====================================
# CLEAR SCAN HISTORY
# =====================================

@app.delete("/history")
def clear_scan_history(
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:

        execute_query(connection,
            "DELETE FROM scan_history WHERE user_id = ?",
            (current_user["id"],)
        )

        connection.commit()

    finally:
        connection.close()

    return {
        "message": "Scan history cleared successfully",
        "status": "success"
    }

