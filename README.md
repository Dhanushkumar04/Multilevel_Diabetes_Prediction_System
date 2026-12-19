# Multilevel Diabetes Prediction System

An AI-powered healthcare web application for diabetes risk assessment, medical report analysis, explainable predictions, and health tracking. Built with React, FastAPI, Machine Learning, SHAP, EasyOCR, Google Gemini, and Supabase, the platform combines intelligent health insights with a bilingual English and Tamil user experience.

## Overview

The **Multilevel Diabetes Prediction System** helps users assess diabetes risk using clinical parameters and trained machine learning models. Beyond prediction, it provides interpretable results, medical report data extraction, AI-powered health assistance, report translation, and wellness tracking through an integrated web platform.

The application is designed to make health information easier to understand through explainable AI, automated report processing, and multilingual support.

## Key Features

### 1. Multilevel Diabetes Risk Prediction
- Predicts diabetes risk using clinical health parameters.
- Integrates trained Random Forest and XGBoost models.
- Provides risk assessment results based on model predictions.
- Uses serialized models (`rf_model.pkl` and `xgb_model.pkl`).

### 2. Explainable AI with SHAP
- Generates SHAP-based feature importance explanations.
- Highlights the clinical parameters influencing predictions.
- Makes machine learning results more interpretable for users.

### 3. Medical Report Analysis with OCR
- Extracts clinical information from uploaded medical reports and images.
- Uses EasyOCR for text recognition and data extraction.
- Reduces the need for manual entry of laboratory values.

### 4. AI Health Assistant
- Integrates Google Gemini for conversational health assistance.
- Provides an interactive chat interface for health-related questions.
- Helps users understand health information in a more accessible way.

### 5. Medical Report Translation
- Includes a dedicated report translation workflow.
- Uses Google Gemini to help translate medical report content.
- Makes medical information easier to understand.

### 6. Bilingual Language Support
- Supports English and Tamil.
- Uses a centralized `LanguageContext` for language management.
- Provides a floating language toggle (`த / A`).
- Enables a more accessible experience for Tamil-speaking users.

### 7. Health and Wellness Tools

| Feature | Description |
|---|---|
| BMI Calculator | Calculates Body Mass Index and provides its category. |
| Health Tracker | Helps users monitor ongoing health metrics. |
| Prediction History | Allows users to review previous diabetes assessments. |

### 8. Authentication and Admin Portal
- User registration and login using Supabase Authentication.
- Dedicated admin login and dashboard.
- Separate user-facing and administrative routes.

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- JavaScript
- React Context API

### Backend
- Python
- FastAPI

### Machine Learning and Explainable AI
- Scikit-learn
- XGBoost
- Random Forest
- SHAP
- Pandas
- NumPy

### OCR and Generative AI
- EasyOCR
- Google Gemini API
- `google-generativeai`

### Database and Authentication
- Supabase
- Supabase Authentication

## System Architecture

```text
                 USER
                  |
                  v
       React + Vite Frontend
          (Tailwind CSS)
                  |
                  v
           FastAPI Backend
                  |
       +----------+-----------+
       |          |           |
       v          v           v
   ML Models     EasyOCR    Google Gemini
       |          |           |
       v          v           v
  Risk Prediction Report    AI Assistant
  (RF / XGBoost) Extraction Translation
       |
       v
   SHAP Explainability
       |
       v
   Prediction Results

       Supabase
       |
       +-- Authentication
       +-- User Access
       +-- Admin Access
```

## Application Routes

| Route | Description |
|---|---|
| `/` | Main application interface |
| `/login` | User login |
| `/register` | User registration |
| `/bmi` | BMI calculator |
| `/tracker` | Health tracking |
| `/translate-report` | Medical report translation |
| `/admin` | Admin login |
| `/admin/dashboard` | Administrative dashboard |

*Routes are based on the current application structure.*

## Project Structure

The project uses a React frontend and FastAPI backend architecture.

```text
Multilevel-Diabetes-Prediction-System/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── ...
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── main.py
│   ├── rf_model.pkl
│   ├── xgb_model.pkl
│   └── ...
│
├── README.md
└── ...
```

*Adjust the directory names above if your actual GitHub repository uses a different structure.*

## Getting Started

### Prerequisites

Install the following before running the application:

- Node.js and npm
- Python 3.10+
- pip
- Supabase account
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Multilevel-Diabetes-Prediction-System
```

### 2. Set Up the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the backend directory and configure the required environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
```

Run the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables in `.env` according to your application configuration.

For example:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Machine Learning Models

The system integrates two trained machine learning models:

| Model | Purpose |
|---|---|
| Random Forest | Diabetes risk prediction |
| XGBoost | Diabetes risk prediction |

SHAP is used to explain the contribution of input features to model predictions.

## Security and Responsible Use

- Keep API keys and Supabase credentials in environment variables.
- Never commit `.env` files or private credentials.
- Validate uploaded medical files before processing.
- Restrict administrative access appropriately.
- Protect sensitive health information.

**Medical Disclaimer:** This application is developed for educational and informational purposes. Its predictions and AI-generated responses are not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional for medical decisions.

## Future Enhancements

- Advanced health analytics and visualization.
- Improved medical report extraction and validation.
- Additional language support.
- Enhanced prediction monitoring and reporting.
- Expanded administrative and user management capabilities.

## Contributing

Contributions, suggestions, and feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push the branch.
5. Submit a pull request.

## Author

**Dhanush Kumar S.**

Computer Science and Engineering Graduate | Full Stack Developer | AI/ML Enthusiast

- **GitHub:** [Dhanushkumar04](https://github.com/Dhanushkumar04)
- **Portfolio:** [View Portfolio](https://dhanushkumar-cyan.vercel.app)

---

If you find this project useful, consider giving the repository a ⭐ on GitHub.
