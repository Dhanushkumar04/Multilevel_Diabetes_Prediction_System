import requests
import json

url = "http://localhost:8000/predict"
data = {
    "FBS": 110.0,
    "PPBS": 150.0,
    "HbA1c": 6.5,
    "Gender": "Male",
    "Age": 45.0,
    "Weight": 75.0,
    "Height": 175.0,
    "BMI": 24.5
}

try:
    response = requests.post(url, json=data)
    print(f"Status Code: {response.status_code}")
    print("Response:")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
