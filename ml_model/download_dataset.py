
import pandas as pd
from ucimlrepo import fetch_ucirepo
from pathlib import Path

print("Downloading UCI Phishing URL Dataset...")

dataset = fetch_ucirepo(id=967)

urls = dataset.data.features["URL"]
labels = dataset.data.targets.iloc[:, 0]

# Original: 1 = Legitimate, 0 = Phishing
# Our model: 0 = Legitimate, 1 = Phishing
data = pd.DataFrame({
    "url": urls,
    "label": 1 - labels.astype(int)
})

output_path = Path(__file__).parent / "dataset" / "urls.csv"
output_path.parent.mkdir(parents=True, exist_ok=True)

data.to_csv(output_path, index=False)

print("\nDataset downloaded successfully!")
print("Total URLs:", len(data))
print("\nLabel distribution:")
print(data["label"].value_counts().rename({
    0: "Legitimate",
    1: "Phishing"
}))
print("\nSaved at:", output_path)
