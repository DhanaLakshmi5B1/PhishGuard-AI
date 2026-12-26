
import joblib
import pandas as pd

from pathlib import Path
from feature_extraction import extract_features, normalize_url


# Project paths
BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "model.pkl"


# Load trained model
print("Loading trained PhishGuard AI model...")

saved_data = joblib.load(MODEL_PATH)

model = saved_data["model"]
feature_names = saved_data["feature_names"]

print("Model loaded successfully!")
print("Model type:", type(model).__name__)
print("Number of features:", len(feature_names))


# Test URLs
test_urls = [
    # GitHub URLs
    "https://github.com/",
    "https://github.com/DhanaLakshmi5B1",
    "https://github.com/DhanaLakshmi",
    "https://github.com/openai",

    # Legitimate websites
    "https://www.google.com/",
    "https://www.wikipedia.org/",
    "https://example.com/",

    # Suspicious URLs
    "https://example.com/login",
    "http://192.0.2.1/login",
    "https://paypal-login-security-check.example.invalid/"
]


print("\nStarting URL prediction tests...")


# Test each URL
for url in test_urls:

    normalized_url = normalize_url(url)

    features = extract_features(normalized_url)

    input_data = pd.DataFrame(
        [features],
        columns=feature_names
    )

    prediction = int(model.predict(input_data)[0])

    probabilities = model.predict_proba(input_data)[0]

    confidence = probabilities[prediction] * 100

    if prediction == 1:
        result = "PHISHING"
    else:
        result = "LEGITIMATE"

    print("\n----------------------------------------")
    print("URL:", url)
    print("Prediction:", result)
    print(f"Confidence: {confidence:.2f}%")
    print("----------------------------------------")


print("\n========================================")
print("PHISHGUARD AI TESTING COMPLETED")
print("========================================")
