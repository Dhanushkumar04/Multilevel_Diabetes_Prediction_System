import os
import json
import re
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

prompt = (
    f"You are an expert nutritionist and fitness coach specializing in diabetes management. "
    f"A patient has been predicted to have a High risk of diabetes with a confidence of 85.0%. "
    f"Patient Details: Glucose: 150, BMI: 28, Age: 45. "
    f"Generate a structured 7-day personalized Diet Plan and Exercise Chart for them. "
    f"CRITICAL: ALL text values in your response MUST be translated into english. The JSON keys must remain in English as requested below, but the values for meals, exercises, durations, etc. must be in english. "
    "Return ONLY a raw JSON object string (do not use markdown formatting or ```json, just raw {...}) with the exact structure: "
    "{"
    "  \"diet_plan\": {"
    "    \"Monday\": { \"breakfast\": \"...\", \"lunch\": \"...\", \"dinner\": \"...\" },"
    "    \"Tuesday\": { \"breakfast\": \"...\", \"lunch\": \"...\", \"dinner\": \"...\" }"
    "  },"
    "  \"exercise_plan\": {"
    "    \"Monday\": { \"exercise\": \"...\", \"duration\": \"...\", \"sets\": \"...\" },"
    "    \"Tuesday\": { \"exercise\": \"...\", \"duration\": \"...\", \"sets\": \"...\" }"
    "  }"
    "}"
)

try:
    response = client.models.generate_content(
        model='gemini-2.0-flash',
        contents=prompt
    )
    text = response.text.strip()
    print("RAW TEXT:")
    print(text)
    
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        text = match.group(0)
        
    plan_data = json.loads(text)
    print("JSON PARSED SUCCESSFULLY")
except Exception as e:
    print("ERROR:", e)
