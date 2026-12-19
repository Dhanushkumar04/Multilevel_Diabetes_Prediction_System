import os
import time
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

with open("dummy.pdf", "wb") as f:
    f.write(b"%PDF-1.4\n%...\n") # dummy pdf

try:
    gemini_file = client.files.upload(file="dummy.pdf")
    print("Initial state:", getattr(gemini_file, 'state', 'No state attribute'))
    
    file_info = client.files.get(name=gemini_file.name)
    print("Fetched state:", getattr(file_info, 'state', 'No state attribute'))
except Exception as e:
    print("Error:", e)
