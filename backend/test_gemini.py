import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
print(f"Testing Gemini API with Key: {api_key[:10]}...")

client = genai.Client(api_key=api_key)

try:
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents="Say 'Gemini API is working successfully!'"
    )
    print("\nSUCCESS Response from Gemini:")
    print(response.text)
except Exception as e:
    print("\nERROR connecting to Gemini:")
    print(e)
