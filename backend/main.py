from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.orm import Session
from database import init_db, get_db, User, ChatHistory
import numpy as np
import pandas as pd
import joblib
import shap
import json
import os
from google import genai
import re
from dotenv import load_dotenv

load_dotenv()

from fastapi.middleware.wsgi import WSGIMiddleware
import sys

app = FastAPI(title="Diabetes Prediction API", root_path="/api")

dia_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'DIA-3')
if dia_path not in sys.path:
    sys.path.append(dia_path)
from app import app as flask_app
app.mount("/tracker_api", WSGIMiddleware(flask_app))

init_db()


# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Models
rf_model = None
xgb_model = None
feature_names = None

try:
    if os.path.exists("models/xgb_model.pkl"):
        xgb_model = joblib.load("models/xgb_model.pkl")
        rf_model = joblib.load("models/rf_model.pkl")
        feature_names = joblib.load("models/feature_names.pkl")
        print("Models loaded successfully.")

except Exception as e:
    print(f"Error loading models: {e}")


# Configure Gemini API
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "YOUR_GEMINI_API_KEY")
if GEMINI_API_KEY == "YOUR_GEMINI_API_KEY" or not GEMINI_API_KEY:
    print("WARNING: GEMINI_API_KEY is not set or using placeholder. Gemini features will fail.")

client = genai.Client(api_key=GEMINI_API_KEY)

import time
import socket

def generate_content_with_retry(model, contents, max_retries=3):
    for attempt in range(max_retries):
        try:
            return client.models.generate_content(model=model, contents=contents)
        except Exception as e:
            error_str = str(e)
            # Handle rate limits, unavailability, and temporary DNS failures
            is_retryable = any(err in error_str for err in ["503", "429", "Unavailable", "ResourceExhausted"])
            is_dns_error = "getaddrinfo failed" in error_str or isinstance(e, socket.gaierror)
            
            if (is_retryable or is_dns_error) and attempt < max_retries - 1:
                sleep_time = 2 ** attempt
                print(f"Gemini API error ({error_str}). Retrying in {sleep_time} seconds (Attempt {attempt + 1}/{max_retries})...")
                time.sleep(sleep_time)
                continue
            raise e


# Load Models


class PatientData(BaseModel):
    FBS: Optional[float] = None
    PPBS: Optional[float] = None
    HbA1c: Optional[float] = None
    Gender: Optional[str] = None
    Age: Optional[float] = None
    Weight: Optional[float] = None
    Height: Optional[float] = None
    BMI: Optional[float] = None

class PlanRequest(BaseModel):
    patient_data: PatientData
    risk_level: str
    confidence_score: float
    target_language: Optional[str] = "english"

class ChatRequest(BaseModel):
    message: str
    history: Optional[str] = ""
    language: Optional[str] = "en"

class SyncUserRequest(BaseModel):
    email: str

class ChatHistoryRequest(BaseModel):
    user_email: str
    user_message: str
    bot_response: str

@app.get("/")
def read_root():
    return {"message": "Diabetes Prediction API is running"}

@app.post("/predict")
def predict_diabetes(data: PatientData):
    try:
        prompt = (
            f"You are a medical AI analyzing patient diabetes risk. "
            f"Patient Data: FBS: {data.FBS if data.FBS is not None else 'Not provided'} mg/dL, PPBS: {data.PPBS if data.PPBS is not None else 'Not provided'} mg/dL, HbA1c: {data.HbA1c if data.HbA1c is not None else 'Not provided'}%, "
            f"Gender: {data.Gender if data.Gender else 'Not provided'}, Age: {data.Age if data.Age is not None else 'Not provided'}, Weight: {data.Weight if data.Weight is not None else 'Not provided'}kg, Height: {data.Height if data.Height is not None else 'Not provided'}cm, BMI: {data.BMI if data.BMI is not None else 'Not provided'}. "
            "Analyze the available data and predict the diabetes risk. Even if some fields are missing, make your best estimation based on the provided values. "
            "Return ONLY a raw JSON object string with no markdown blocks (no ```json). The JSON must have exactly this structure:\n"
            "{\n"
            "  \"prediction_class\": 0, // 0 for Low, 1 for Moderate, 2 for High, 3 for Critical\n"
            "  \"risk_level\": \"Low\", // \"Low\", \"Moderate\", \"High\", or \"Critical\"\n"
            "  \"confidence_score\": 95.5, // float between 0 and 100\n"
            "  \"field_analysis\": [\n"
            "    {\"field\": \"FBS\", \"value\": 95, \"status\": \"normal\"}, // status is \"normal\" or \"abnormal\"\n"
            "    {\"field\": \"PPBS\", \"value\": 160, \"status\": \"abnormal\"}\n"
            "    // ... include ALL fields (FBS, PPBS, HbA1c, Age, Weight, Height, BMI)\n"
            "  ],\n"
            "  \"future_risk_simulation\": {\n"
            "    \"1_year\": 15.0,\n"
            "    \"3_years\": 20.5,\n"
            "    \"5_years\": 30.0\n"
            "  }\n"
            "}"
        )
        response = generate_content_with_retry(
            model='gemini-2.5-flash',
            contents=prompt
        )
        text = response.text.strip()
        
        # Use regex to find JSON block
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)
            
        prediction_data = json.loads(text)
        return prediction_data

    except Exception as e:
        print("Error during prediction:", e)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-plan")
def generate_weekly_plan(req: PlanRequest):
    try:
        prompt = (
            f"You are an expert nutritionist and fitness coach specializing in diabetes management. "
            f"A patient has been predicted to have a {req.risk_level} risk of diabetes with a confidence of {req.confidence_score:.1f}%. "
            f"Patient Details: FBS: {req.patient_data.FBS if req.patient_data.FBS else 'Not provided'}, PPBS: {req.patient_data.PPBS if req.patient_data.PPBS else 'Not provided'}, HbA1c: {req.patient_data.HbA1c if req.patient_data.HbA1c else 'Not provided'}, Gender: {req.patient_data.Gender if req.patient_data.Gender else 'Not provided'}, BMI: {req.patient_data.BMI if req.patient_data.BMI else 'Not provided'}, Age: {req.patient_data.Age if req.patient_data.Age else 'Not provided'}. "
            f"Generate prevention measures based on the risk level. Even if some patient details are missing, provide the best plan possible. "
            f"Also generate a structured 7-day personalized Diet Plan (breakfast, lunch, dinner) and Exercise Chart for them. "
            f"The exercise plan must have different unique exercises for 7 days with specific duration and sets/reps tailored to their {req.risk_level} risk level. "
            f"CRITICAL: ALL text values in your response MUST be translated into {req.target_language}. The JSON keys must remain in English as requested below, but the values for meals, exercises, measures, durations, etc. must be in {req.target_language}. "
            "Return ONLY a raw JSON object string (do not use markdown formatting or ```json, just raw {...}) with the exact structure: "
            "{"
            "  \"prevention_measures\": [\"measure 1\", \"measure 2\", \"measure 3\"],"
            "  \"diet_plan\": {"
            "    \"Monday\": { \"breakfast\": \"...\", \"lunch\": \"...\", \"dinner\": \"...\" },"
            "    ... (Tuesday to Sunday)"
            "  },"
            "  \"exercise_plan\": {"
            "    \"Monday\": { \"exercise\": \"...\", \"duration\": \"...\", \"sets\": \"...\" },"
            "    ... (Tuesday to Sunday)"
            "  }"
            "}"
        )
        response = generate_content_with_retry(
            model='gemini-2.5-flash',
            contents=prompt
        )
        text = response.text.strip()
        
        # Use regex to find JSON block
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)
            
        plan_data = json.loads(text)
        return plan_data
    except Exception as e:
        print("Error generating plan:", e)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/translate-document")
async def translate_document(file: UploadFile = File(...), target_language: str = Form(...)):
    file_location = ""
    gemini_file = None
    try:
        file_location = f"temp_trans_{file.filename}"
        with open(file_location, "wb") as f:
            f.write(await file.read())
            
        gemini_file = client.files.upload(file=file_location)
        
        import time
        while True:
            file_info = client.files.get(name=gemini_file.name)
            if file_info.state.name == "ACTIVE":
                break
            elif file_info.state.name == "FAILED":
                raise Exception("File processing failed in Gemini")
            time.sleep(1)
        
        prompt = (
            f"Extract all the text from this document and translate it entirely into {target_language}. "
            f"Maintain the original formatting and paragraphs as much as possible. "
            f"Return ONLY the translated text. Do not add any conversational filler."
        )
        response = generate_content_with_retry(
            model='gemini-2.5-flash',
            contents=[prompt, gemini_file]
        )
        
        return {"translated_text": response.text.strip()}
    except Exception as e:
        print("Error during translation:", e)
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if file_location and os.path.exists(file_location):
            os.remove(file_location)
        if gemini_file:
            try:
                client.files.delete(name=gemini_file.name)
            except:
                pass

@app.post("/chat")
def chat_with_bot(req: ChatRequest):
    try:
        # Construct prompt
        system_instruction = "You are a helpful and knowledgeable medical AI assistant specializing in Diabetes. If the user says 'Start Diabetes Prediction', instruct them to fill the form on the right. Keep your answers concise, empathetic, and evidence-based."
        if req.language == "ta":
            system_instruction += " IMPORTANT: You must respond ENTIRELY in Tamil."
            
        prompt = system_instruction + "\n\nHistory: " + req.history + "\n\nUser: " + req.message
        
        response = generate_content_with_retry(
            model='gemini-2.5-flash',
            contents=prompt
        )
        return {"response": response.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload/image")
async def extract_text_from_image(file: UploadFile = File(...)):
    file_location = ""
    gemini_file = None
    try:
        # Save file temporarily
        file_location = f"temp_{file.filename}"
        with open(file_location, "wb") as f:
            f.write(await file.read())
            
        # Upload to Gemini
        gemini_file = client.files.upload(file=file_location)
        
        import time
        while True:
            file_info = client.files.get(name=gemini_file.name)
            if file_info.state.name == "ACTIVE":
                break
            elif file_info.state.name == "FAILED":
                raise Exception("File processing failed in Gemini")
            time.sleep(1)
        
        # Ask Gemini to extract data as JSON
        prompt = (
            "You are a medical data extractor. Extract the following metabolic values from this document: "
            "FBS (Fasting Blood Sugar), PPBS (Postprandial Blood Sugar), HbA1c, Gender, Age, Weight, Height.\n\n"
            "IMPORTANT: Different labs use different names for the same test. Treat the following synonyms as their corresponding keys:\n"
            "- For 'FBS', look for: Fasting Blood Sugar, Fasting Blood Glucose (FBG), Fasting Plasma Glucose (FPG), Fasting Sugar, Blood Sugar - Fasting, Estimated Average Glucose.\n"
            "- For 'PPBS', look for: Postprandial Blood Sugar, Postprandial Glucose (PPG), 2-Hour Post Meal Sugar, Post Meal Blood Sugar, Blood Sugar - PP, PP 2 hrs.\n"
            "- For 'HbA1c', look for: Glycated Hemoglobin, Glycosylated Hemoglobin, HbA1c Test, A1c, Hemoglobin A1c.\n\n"
            "Return ONLY a raw JSON object string with the exact keys (FBS, PPBS, HbA1c, Gender, Age, Weight, Height) mapped to numbers (floats/integers), except Gender which should be a string ('Male', 'Female', or 'Other'). "
            "If a value is completely missing or cannot be inferred natively, omit the key entirely. "
            "Do not use markdown formatting (no ```json or similar). Just a raw { ... }."
        )
        response = generate_content_with_retry(
            model='gemini-2.5-flash',
            contents=[prompt, gemini_file]
        )
        
        text = response.text.strip()
        
        # Use regex to find JSON block
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)

        extracted_data = json.loads(text)
            
        return {"extracted_text": text, "extracted_values": extracted_data}
    except Exception as e:
        print("Error during extraction:", e)
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Clean up local file
        if file_location and os.path.exists(file_location):
            os.remove(file_location)
        # Clean up Gemini file
        if gemini_file:
            try:
                client.files.delete(name=gemini_file.name)
            except:
                pass


@app.post("/sync-user")
def sync_user(req: SyncUserRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        user = User(email=req.email)
        db.add(user)
        db.commit()
    return {"status": "success"}

@app.post("/chat-history")
def save_chat_history(req: ChatHistoryRequest, db: Session = Depends(get_db)):
    chat = ChatHistory(user_email=req.user_email, user_message=req.user_message, bot_response=req.bot_response)
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return {"status": "success", "id": chat.id}

@app.get("/chat-history/{email}")
def get_chat_history(email: str, db: Session = Depends(get_db)):
    chats = db.query(ChatHistory).filter(ChatHistory.user_email == email).order_by(ChatHistory.created_at.asc()).all()
    return [
       {"id": c.id, "user_email": c.user_email, "user_message": c.user_message, "bot_response": c.bot_response, "created_at": c.created_at} for c in chats
    ]

@app.delete("/chat-history/{chat_id}")
def delete_chat_history(chat_id: int, db: Session = Depends(get_db)):
    chat = db.query(ChatHistory).filter(ChatHistory.id == chat_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    db.delete(chat)
    db.commit()
    return {"status": "deleted"}

@app.get("/admin/users")
def get_admin_users(db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.registered_at.desc()).all()
    return [
        {"id": u.id, "email": u.email, "registered_at": u.registered_at} for u in users
    ]
