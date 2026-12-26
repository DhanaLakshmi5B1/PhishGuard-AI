
import pandas as pd
import joblib

from pathlib import Path
from urllib.parse import urlparse, urlsplit
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

from feature_extraction import extract_features, normalize_url


BASE_DIR = Path(__file__).parent
DATASET_PATH = BASE_DIR / "dataset" / "urls.csv"
MODEL_PATH = BASE_DIR / "model.pkl"

print("Loading dataset...")
data = pd.read_csv(DATASET_PATH)
data = data.dropna(subset=["url", "label"]).copy()
data["label"] = data["label"].astype(int)

print("Total records:", len(data))

print("\nBalancing dataset...")
sample_size = min(60000, data["label"].value_counts().min())

data = data.groupby("label", group_keys=False).sample(
    n=sample_size,
    random_state=42
).copy()

print("Selected records:", len(data))

print("\nNormalizing URLs...")
data["normalized_url"] = data["url"].apply(normalize_url)
data["hostname"] = data["normalized_url"].apply(
    lambda url: (urlsplit(url).hostname or "").lower()
)

print("\nExtracting features...")
feature_data = pd.DataFrame(
    data["normalized_url"].apply(extract_features).tolist()
)
labels = data["label"]

print("Features:", feature_data.shape[1])

print("\nPreparing hostname-wise validation...")
splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_idx, test_idx = next(
    splitter.split(feature_data, labels, groups=data["hostname"])
)

X_train = feature_data.iloc[train_idx]
X_test = feature_data.iloc[test_idx]
y_train = labels.iloc[train_idx]
y_test = labels.iloc[test_idx]

print("\nTraining validation model...")
model = RandomForestClassifier(
    n_estimators=100,
    max_depth=18,
    min_samples_leaf=2,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

model.fit(X_train, y_train)
predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)

print("\nHOSTNAME-WISE VALIDATION RESULTS")
print("Accuracy:", round(accuracy * 100, 2), "%")

print(classification_report(
    y_test,
    predictions,
    labels=[0, 1],
    target_names=["Legitimate", "Phishing"]
))

print("Confusion Matrix:")
print(confusion_matrix(y_test, predictions, labels=[0, 1]))

print("\nTraining final model on complete dataset...")
final_model = RandomForestClassifier(
    n_estimators=100,
    max_depth=18,
    min_samples_leaf=2,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

final_model.fit(feature_data, labels)

print("\nSaving normalized model...")
joblib.dump(
    {
        "model": final_model,
        "feature_names": list(feature_data.columns),
        "normalization": "www_prefix_removed"
    },
    MODEL_PATH
)

print("\n================================")
print("FINAL MODEL SAVED SUCCESSFULLY")
print("================================")
print("Model location:", MODEL_PATH)
print("Validation accuracy:", round(accuracy * 100, 2), "%")
print("Normalization: www prefix removed")
