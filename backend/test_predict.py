import pandas as pd
import joblib
import shap
import json
import numpy as np

print("Loading models...")
xgb_model = joblib.load("models/xgb_model.pkl")
feature_names = joblib.load("models/feature_names.pkl")

data = {
    "Glucose": 120.0,
    "BMI": 25.0,
    "Age": 45.0,
    "Insulin": 80.0,
    "BloodPressure": 70.0,
    "DiabetesPedigreeFunction": 0.5
}
df = pd.DataFrame([data])

print("Predicting...")
prediction = xgb_model.predict(df)[0]
probabilities = xgb_model.predict_proba(df)[0]
confidence = float(np.max(probabilities) * 100)
    
print(f"Prediction: {prediction}, Confidence: {confidence}")

print("Running SHAP...")
explainer = shap.TreeExplainer(xgb_model)
shap_values = explainer.shap_values(df)

print(f"Type of shap_values: {type(shap_values)}")
if isinstance(shap_values, np.ndarray):
    print(f"Shape of shap_values: {shap_values.shape}")
elif isinstance(shap_values, list):
    print(f"List length: {len(shap_values)}, First element shape: {shap_values[0].shape}")

print("Done.")
