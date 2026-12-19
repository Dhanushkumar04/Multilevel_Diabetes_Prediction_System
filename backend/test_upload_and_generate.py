import os
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Create a dummy text file to act as a document
with open("dummy.txt", "w") as f:
    f.write("This is a test document with Glucose: 120, BMI: 25.5")

try:
    gemini_file = client.files.upload(file="dummy.txt")
    print("File uploaded successfully. Name:", gemini_file.name)
    
    prompt = "Extract values."
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=[prompt, gemini_file]
    )
    print("Response:", response.text)
except Exception as e:
    print("Error:", e)
finally:
    try:
        if gemini_file:
            client.files.delete(name=gemini_file.name)
    except:
        pass
