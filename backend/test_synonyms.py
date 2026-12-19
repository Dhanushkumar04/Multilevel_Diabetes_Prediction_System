import os
import json
import re
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

test_report_text = """
Patient: John Doe
Date: 2026-04-26

TEST RESULTS:
Post Meal Blood Sugar: 145 mg/dl
Glycosylated Hemoglobin: 7.1 %
Weight: 75 kg
Height: 180 cm
Gender: Male
Age: 45
"""

with open("test_report.txt", "w") as f:
    f.write(test_report_text)

try:
    gemini_file = client.files.upload(file="test_report.txt")
    print("File uploaded:", gemini_file.name)
    
    prompt = (
        "You are a medical data extractor. Extract the following metabolic values from this document: "
        "FBS (Fasting Blood Sugar), PPBS (Postprandial Blood Sugar), HbA1c, Gender, Age, Weight, Height.\n\n"
        "IMPORTANT: Different labs use different names for the same test. Treat the following synonyms as their corresponding keys:\n"
        "- For 'FBS', look for: Fasting Blood Sugar, Fasting Blood Glucose (FBG), Fasting Plasma Glucose (FPG), Fasting Sugar, Blood Sugar - Fasting, Estimated Average Glucose, Average Blood Glucose, Random Blood Sugar.\n"
        "- For 'PPBS', look for: Postprandial Blood Sugar, Postprandial Glucose (PPG), 2-Hour Post Meal Sugar, Post Meal Blood Sugar, Blood Sugar - PP, PP 2 hrs.\n"
        "- For 'HbA1c', look for: Glycated Hemoglobin, Glycosylated Hemoglobin, HbA1c Test, A1c, Hemoglobin A1c.\n\n"
        "Return ONLY a raw JSON object string with the exact keys (FBS, PPBS, HbA1c, Gender, Age, Weight, Height) mapped to numbers (floats/integers), except Gender which should be a string ('Male', 'Female', or 'Other'). "
        "If a value is completely missing or cannot be inferred natively, omit the key entirely. "
        "Do not use markdown formatting (no ```json or similar). Just a raw { ... }."
    )
    
    import time
    while True:
        file_info = client.files.get(name=gemini_file.name)
        if file_info.state.name == "ACTIVE":
            break
        elif file_info.state.name == "FAILED":
            raise Exception("File processing failed")
        time.sleep(1)

    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=[prompt, gemini_file]
    )
    text = response.text.strip()
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        text = match.group(0)
    print("Extracted Data:", text)
except Exception as e:
    print("Error:", e)
finally:
    try:
        if gemini_file:
            client.files.delete(name=gemini_file.name)
    except:
        pass
    if os.path.exists("test_report.txt"):
        os.remove("test_report.txt")
