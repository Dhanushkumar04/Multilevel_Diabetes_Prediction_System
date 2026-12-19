import React, { createContext, useState, useContext } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    // Shared
    "Email": "Email",
    "Password": "Password",
    // Login & Register
    "Welcome Back": "Welcome Back",
    "Login to access your diabetes dashboard": "Login to access your diabetes dashboard",
    "Don't have an account?": "Don't have an account?",
    "Register here": "Register here",
    "Sign In": "Sign In",
    "Create Account": "Create Account",
    "Join the Diabetes Prediction System": "Join the Diabetes Prediction System",
    "Full Name": "Full Name",
    "Register": "Register",
    "Already have an account?": "Already have an account?",
    "Log in": "Log in",
    "Check your email": "Check your email",
    "Return to Login": "Return to Login",
    
    // Dashboard Header
    "Explainable Diabetes Predictor": "Explainable Diabetes Predictor",
    "History": "History",
    
    // History Sidebar
    "Chat History": "Chat History",
    "No chat history found.": "No chat history found.",
    "User:": "User:",
    "AI:": "AI:",
    "History cleared successfully.": "History cleared successfully.",
    "Failed to delete history.": "Failed to delete history.",
    
    // Chat Interface
    "AI Health Assistant": "AI Health Assistant",
    "Powered by Gemini AI & OCR": "Powered by Gemini AI & OCR",
    "Ask a question or say 'Start Diabetes Prediction'...": "Ask a question or say 'Start Diabetes Prediction'...",
    "Hello! I am your AI medical assistant. Ask me questions about diabetes, or click the mic to speak. You can also upload a medical report to auto-fill your predictive form!": "Hello! I am your AI medical assistant. Ask me questions about diabetes, or click the mic to speak. You can also upload a medical report to auto-fill your predictive form!",
    "Processing image and extracting medical values (OCR)...": "Processing image and extracting medical values (OCR)...",
    "Failed to process the document.": "Failed to process the document.",
    "I couldn't find the necessary medical values (Glucose, BMI, Age, etc.) in this document. Please fill them manually.": "I couldn't find the necessary medical values (Glucose, BMI, Age, etc.) in this document. Please fill them manually.",
    "Sorry, I am having trouble connecting to the server. Please check if the backend is running.": "Sorry, I am having trouble connecting to the server. Please check if the backend is running.",
    
    // Prediction Interface
    "Patient Biometrics Form": "Patient Biometrics Form",
    "Enter details manually or use OCR upload from the chat to auto-fill.": "Enter details manually or use OCR upload from the chat to auto-fill.",
    "Glucose Level": "Glucose Level",
    "BMI": "BMI",
    "Age": "Age",
    "Insulin": "Insulin",
    "Blood Pressure": "Blood Pressure",
    "Pedigree Function (0-2.5)": "Pedigree Function (0-2.5)",
    "Generate Prediction": "Generate Prediction",
    "Analyzing ML Models...": "Analyzing ML Models...",
    
    // Results
    "Prediction": "Prediction",
    "Low Risk": "Low Risk",
    "Moderate Risk": "Moderate Risk",
    "High Risk": "High Risk",
    "Critical Risk": "Critical Risk",
    "Low": "Low",
    "Moderate": "Moderate",
    "High": "High",
    "Critical": "Critical",
    "Diabetes Assessment Stage": "Diabetes Assessment Stage",
    "Model Confidence": "Model Confidence",
    "Download PDF Report": "Download PDF Report",
    
    "Explainable AI Analysis": "Explainable AI Analysis",
    "Feature importance driving this specific prediction (SHAP Values).": "Feature importance driving this specific prediction (SHAP Values).",
    "Increases Risk": "Increases Risk",
    "Decreases Risk": "Decreases Risk",
    
    "Future Risk Projection": "Future Risk Projection",
    "1 Year": "1 Year",
    "3 Years": "3 Years",
    "5 Years": "5 Years",
    
    "Personalized Recommendations": "Personalized Recommendations",
    "Great job maintaining healthy glucose levels!": "Great job maintaining healthy glucose levels!",
    "Continue regular physical activity (150 mins/week).": "Continue regular physical activity (150 mins/week).",
    "Consider adopting a Mediterranean or low-GI diet.": "Consider adopting a Mediterranean or low-GI diet.",
    "Reduce excessive weight if BMI > 25.": "Reduce excessive weight if BMI > 25.",
    "Please consult a healthcare professional immediately.": "Please consult a healthcare professional immediately.",
    "Focus on a diet low in refined carbohydrates and sugars.": "Focus on a diet low in refined carbohydrates and sugars.",
    "Monitor your blood glucose and blood pressure daily.": "Monitor your blood glucose and blood pressure daily.",
    
    // BMI & Translation Features
    "BMI Calculator": "BMI Calculator",
    "Translate Report": "Translate Report",
    "Weight (kg)": "Weight (kg)",
    "Height (cm)": "Height (cm)",
    "Calculate BMI": "Calculate BMI",
    "Underweight": "Underweight",
    "Normal": "Normal",
    "Overweight": "Overweight",
    "Obese": "Obese",
    "Your BMI is": "Your BMI is",
    "Upload a document or image to translate": "Upload a document or image to translate",
    "Translate": "Translate",
    "Translating...": "Translating...",
    "Download Translated Text": "Download Translated Text",
    "Translated Content": "Translated Content"
  },
  ta: {
    // Shared
    "Email": "மின்னஞ்சல்",
    "Password": "கடவுச்சொல்",
    // Login & Register
    "Welcome Back": "மீண்டும் வருக",
    "Login to access your diabetes dashboard": "உங்கள் நீரிழிவு கட்டுப்பாட்டு அறையை அணுக உள்நுழையவும்",
    "Don't have an account?": "கணக்கு இல்லையா?",
    "Register here": "இங்கே பதிவு செய்க",
    "Sign In": "உள்நுழை",
    "Create Account": "கணக்கை உருவாக்கு",
    "Join the Diabetes Prediction System": "நீரிழிவு கணிப்பு அமைப்பில் சேருங்கள்",
    "Full Name": "முழு பெயர்",
    "Register": "பதிவு செய்",
    "Already have an account?": "ஏற்கனவே கணக்கு உள்ளதா?",
    "Log in": "உள்நுழை",
    "Check your email": "உங்கள் மின்னஞ்சலை சரிபார்க்கவும்",
    "Return to Login": "உள்நுழைவுக்குத் திரும்பு",
    
    // Dashboard Header
    "Explainable Diabetes Predictor": "விளக்கக்கூடிய நீரிழிவு கணிப்பான்",
    "History": "வரலாறு",
    
    // History Sidebar
    "Chat History": "உரையாடல் வரலாறு",
    "No chat history found.": "உரையாடல் வரலாறு காணப்படவில்லை.",
    "User:": "பயனர்:",
    "AI:": "செயற்கை நுண்ணறிவு:",
    "History cleared successfully.": "வரலாறு வெற்றிகரமாக அழிக்கப்பட்டது.",
    "Failed to delete history.": "வரலாற்றை நீக்க முடியவில்லை.",
    
    // Chat Interface
    "AI Health Assistant": "AI சுகாதார உதவியாளர்",
    "Powered by Gemini AI & OCR": "Gemini AI மற்றும் OCR ஆல் இயக்கப்படுகிறது",
    "Ask a question or say 'Start Diabetes Prediction'...": "ஒரு கேள்வி கேளுங்கள் அல்லது 'Start' என்று சொல்லுங்கள்...",
    "Hello! I am your AI medical assistant. Ask me questions about diabetes, or click the mic to speak. You can also upload a medical report to auto-fill your predictive form!": "வணக்கம்! நான் உங்கள் AI மருத்துவ உதவியாளர். நோயை பற்றி சந்தேகங்களை கேளுங்கள், அல்லது மைக் பொத்தானை அழுத்தவும்.",
    "Processing image and extracting medical values (OCR)...": "புகைப்படத்தை ஆராய்ந்து மருத்துவ விவரங்களைப் பிரித்தெடுக்கிறது...",
    "Failed to process the document.": "ஆவணத்தை சரிபார்க்க முடியவில்லை.",
    "I couldn't find the necessary medical values (Glucose, BMI, Age, etc.) in this document. Please fill them manually.": "இந்த ஆவணத்தில் மருத்துவ மதிப்புகளை (இரத்த சர்க்கரை, BMI, வயது) கண்டறிய முடியவில்லை. தயவுசெய்து அவற்றை படிவத்தில் தட்டச்சு செய்யவும்.",
    "Sorry, I am having trouble connecting to the server. Please check if the backend is running.": "சர்வரில் இணைப்பதில் சிக்கல் உள்ளது. தயவுசெய்து backend இயங்குகிறதா என்று சரிபார்க்கவும்.",

    // Prediction Interface
    "Patient Biometrics Form": "நோயாளி உயிரியளவு படிவம்",
    "Enter details manually or use OCR upload from the chat to auto-fill.": "விவரங்களை கைமுறையாக உள்ளிடவும் அல்லது தானாக நிரப்ப OCR பதிவேற்றத்தைப் பயன்படுத்தவும்.",
    "Glucose Level": "குளுக்கோஸ் அளவு",
    "BMI": "பி.எம்.ஐ (BMI)",
    "Age": "வயது",
    "Insulin": "இன்சுலின்",
    "Blood Pressure": "இரத்த அழுத்தம்",
    "Pedigree Function (0-2.5)": "பரம்பரை செயல்பாடு (0-2.5)",
    "Generate Prediction": "கணிப்பை உருவாக்கு",
    "Analyzing ML Models...": "ஆராய்கிறது...",
    
    // Results
    "Prediction": "கணிப்பு",
    "Low Risk": "குறைந்த ஆபத்து",
    "Moderate Risk": "மிதமான ஆபத்து",
    "High Risk": "அதிக ஆபத்து",
    "Critical Risk": "கடுமையான ஆபத்து",
    "Low": "குறைந்த",
    "Moderate": "மிதமான",
    "High": "அதிக",
    "Critical": "கடுமையான",
    "Diabetes Assessment Stage": "நீரிழிவு மதிப்பீடு நிலை",
    "Model Confidence": "மாதிரி நம்பிக்கை",
    "Download PDF Report": "PDF அறிக்கை பதிவிறக்குக",
    
    "Explainable AI Analysis": "விளக்கக்கூடிய AI பகுப்பாய்வு",
    "Feature importance driving this specific prediction (SHAP Values).": "இந்த கணிப்பை இயக்கும் அம்சங்களின் முக்கியத்துவம் (SHAP Values).",
    "Increases Risk": "ஆபத்தை அதிகரிக்கிறது",
    "Decreases Risk": "ஆபத்தை குறைக்கிறது",
    
    "Future Risk Projection": "எதிர்கால ஆபத்து கணிப்பு",
    "1 Year": "1 வருடம்",
    "3 Years": "3 வருடங்கள்",
    "5 Years": "5 வருடங்கள்",
    
    "Personalized Recommendations": "தனிப்பயனாக்கப்பட்ட பரிந்துரைகள்",
    "Great job maintaining healthy glucose levels!": "நல்லது! ஆரோக்கியமான குளுக்கோஸ் அளவை பராமரிக்கிறீர்கள்!",
    "Continue regular physical activity (150 mins/week).": "தொடர்ந்து உடற்பயிற்சி செய்யுங்கள் (வாரம் 150 நிமிடம்).",
    "Consider adopting a Mediterranean or low-GI diet.": "ஆரோக்கியமான உணவுகளை எடுத்துக் கொள்ளுங்கள்.",
    "Reduce excessive weight if BMI > 25.": "பி.எம்.ஐ (BMI) 25-க்கு மேல் இருந்தால் உடல் எடையை குறைக்கவும்.",
    "Please consult a healthcare professional immediately.": "தயவுசெய்து உடனடியாக ஒரு மருத்துவரை அணுகவும்.",
    "Focus on a diet low in refined carbohydrates and sugars.": "சர்க்கரை உணவுகளை குறைத்துக்கொள்ளுங்கள்.",
    "Monitor your blood glucose and blood pressure daily.": "இரத்த சர்க்கரை மற்றும் இரத்த அழுத்தத்தை தினமும் கண்காணிக்கவும்.",
    
    // BMI & Translation Features
    "BMI Calculator": "பி.எம்.ஐ கணிப்பான்",
    "Translate Report": "அறிக்கையை மொழிபெயர்",
    "Weight (kg)": "எடை (கிலோ)",
    "Height (cm)": "உயரம் (செ.மீ)",
    "Calculate BMI": "பி.எம்.ஐ கணக்கிடு",
    "Underweight": "குறைவான எடை",
    "Normal": "சாதாரண",
    "Overweight": "அதிக எடை",
    "Obese": "உடல் பருமன்",
    "Your BMI is": "உங்கள் பி.எம்.ஐ அளவு",
    "Upload a document or image to translate": "மொழிபெயர்க்க ஆவணத்தை அல்லது படத்தை பதிவேற்றவும்",
    "Translate": "மொழிபெயர்",
    "Translating...": "மொழிபெயர்க்கப்படுகிறது...",
    "Download Translated Text": "மொழிபெயர்க்கப்பட்ட உரையை பதிவிறக்கு",
    "Translated Content": "மொழிபெயர்க்கப்பட்ட உள்ளடக்கம்"
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ta' : 'en');
  };

  const t = (key) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
