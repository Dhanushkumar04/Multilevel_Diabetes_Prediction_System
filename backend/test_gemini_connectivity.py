import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
print(f"API Key found: {'Yes' if api_key else 'No'}")

try:
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(model='gemini-1.5-flash', contents="Say hello")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Gemini Error: {e}")
