import asyncio
from main import PatientData, predict_diabetes, generate_weekly_plan, PlanRequest

data = PatientData(
    FBS=140.0,
    PPBS=None,
    HbA1c=None,
    Gender="Male",
    Age=None,
    Weight=None,
    Height=None,
    BMI=None
)

try:
    print("Testing /predict...")
    res1 = predict_diabetes(data)
    print("Predict result keys:", res1.keys())

    print("\nTesting /generate-plan...")
    req = PlanRequest(
        patient_data=data,
        risk_level="Moderate",
        confidence_score=85.5
    )
    res2 = generate_weekly_plan(req)
    print("Plan result keys:", res2.keys())
except Exception as e:
    print("Error:", e)
