import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
import xgboost as xgb
import joblib
import os

def generate_synthetic_data(n_samples=2000):
    np.random.seed(42)
    
    # Feature generation with some realistic distributions
    age = np.random.randint(20, 80, n_samples)
    bmi = np.random.normal(28, 6, n_samples).clip(15, 55)
    glucose = np.random.normal(120, 30, n_samples).clip(70, 250)
    blood_pressure = np.random.normal(70, 15, n_samples).clip(40, 130)
    insulin = np.random.normal(80, 40, n_samples).clip(15, 300)
    pedigree = np.random.uniform(0.1, 2.0, n_samples)
    
    df = pd.DataFrame({
        'Glucose': glucose,
        'BMI': bmi,
        'Age': age,
        'Insulin': insulin,
        'BloodPressure': blood_pressure,
        'DiabetesPedigreeFunction': pedigree
    })
    
    # Calculate a risk score based on medical logic
    risk_score = (
        (df['Glucose'] - 100) * 0.4 + 
        (df['BMI'] - 25) * 1.5 + 
        (df['Age'] - 40) * 0.2 + 
        (df['Insulin'] - 50) * 0.1 + 
        df['DiabetesPedigreeFunction'] * 20
    )
    
    # Define thresholds for 4 classes (0: Low, 1: Moderate, 2: High, 3: Critical)
    conditions = [
        risk_score < 10,
        (risk_score >= 10) & (risk_score < 35),
        (risk_score >= 35) & (risk_score < 60),
        risk_score >= 60
    ]
    choices = [0, 1, 2, 3]
    df['Outcome'] = np.select(conditions, choices, default=1)
    
    return df

def train_and_save():
    print("Generating synthetic data...")
    df = generate_synthetic_data()
    
    X = df.drop('Outcome', axis=1)
    y = df['Outcome']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Random Forest
    print("Training Random Forest...")
    rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
    rf_model.fit(X_train, y_train)
    rf_acc = rf_model.score(X_test, y_test)
    print(f"Random Forest Accuracy: {rf_acc:.4f}")
    
    # XGBoost
    print("Training XGBoost...")
    xgb_model = xgb.XGBClassifier(objective='multi:softprob', num_class=4, random_state=42)
    xgb_model.fit(X_train, y_train)
    xgb_acc = xgb_model.score(X_test, y_test)
    print(f"XGBoost Accuracy: {xgb_acc:.4f}")
    
    # Save models
    os.makedirs('models', exist_ok=True)
    joblib.dump(rf_model, 'models/rf_model.pkl')
    joblib.dump(xgb_model, 'models/xgb_model.pkl')
    joblib.dump(list(X.columns), 'models/feature_names.pkl')
    print("Models saved in backend/ml/models/")

if __name__ == "__main__":
    train_and_save()
