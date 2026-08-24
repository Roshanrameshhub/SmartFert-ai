# 🌿 SmartFert-AI
> **AI-Powered Precision Agriculture & Smart Fertilizer Dispenser**

![SmartFert-AI Banner](https://img.shields.io/badge/Status-Active-brightgreen) ![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-blue) ![Python](https://img.shields.io/badge/Backend-FastAPI%20%2F%20ML-yellow) ![Hardware](https://img.shields.io/badge/Hardware-ESP32-lightgrey)

## 📖 Overview
SmartFert-AI is an end-to-end intelligent agricultural solution designed to optimize fertilizer usage, boost crop yields, and prevent soil degradation. By combining physical hardware sensors with Machine Learning and a modern web dashboard, SmartFert-AI analyzes real-time soil data and environmental conditions to deliver precise fertilizer recommendations.

Instead of generic application rates, our ML models predict the exact NPK (Nitrogen, Phosphorus, Potassium) requirements and application rates needed for specific crops based on live ESP32 soil sensor telemetry.

## ✨ Key Features
- **Real-Time Soil Monitoring:** Live ingestion of soil moisture, NPK levels, and environmental data via ESP32 microcontrollers.
- **AI-Driven Predictions:** Uses Scikit-Learn models to predict optimal fertilizer application rates and required NPK adjustments based on current soil health and selected crops.
- **Smart Dispenser Control:** A dedicated UI to monitor and control the automated fertilizer dispensing hardware.
- **Multi-Language Support:** Full i18n support including English, Tamil, and Hindi for accessibility.
- **Responsive Web Dashboard:** Built with React & TailwindCSS, offering dynamic charts, history logs, and instant farm insights.

## 🛠️ Tech Stack & Architecture

- **Frontend:** React, TypeScript, Vite, TailwindCSS
- **Backend:** Python (FastAPI/Flask), Pandas, Scikit-Learn
- **Database & Auth:** Supabase (PostgreSQL)
- **Hardware:** ESP32 Microcontroller, Soil Moisture Sensors, NPK Sensors

```mermaid
graph LR
    A[ESP32 Sensors] -->|Telemetry| B(Python Backend)
    B -->|Logs| C[(Supabase DB)]
    B <-->|Inference| D[ML Models]
    B <-->|REST/WS| E[React Dashboard]
    E -->|Commands| A
```

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Python 3.9+](https://www.python.org/)
- [Git LFS](https://git-lfs.com/) (Required for downloading ML models)
- A Supabase Account

### 1. Clone the Repository
Because the Machine Learning models are tracked using Git Large File Storage (LFS), ensure you have Git LFS installed before cloning.
```bash
git lfs install
git clone https://github.com/Roshanrameshhub/SmartFert-ai.git
cd SmartFert-ai
```

### 2. Frontend Setup
Navigate to the `smartfert-ai` directory to run the React dashboard.
```bash
cd smartfert-ai
npm install
npm run dev
```

### 3. Backend Setup
Navigate to the `backend` directory to set up the Python environment.
```bash
cd backend
python -m venv venv
# On Windows: venv\Scripts\activate
# On Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
# Start your backend server (e.g., uvicorn, flask run, etc.)
```

## 🔑 Environment Variables
You will need to configure environment variables for both the frontend and backend.

**Frontend (`smartfert-ai/.env`)**
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=http://localhost:8000
```

**Backend (`backend/.env`)**
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_service_role_key
```

## 🧠 Machine Learning Models
SmartFert-AI uses customized models trained on agricultural datasets to provide predictions.
- **`model_application_rate.pkl`**: Determines the required amount of fertilizer per hectare.
- **`model_npk.pkl`**: Predicts the ideal NPK ratio deficit.
*Note: These models are over 100MB in size and are tracked using Git LFS to keep the repository optimized.*

## 🤝 Contributing
Contributions make the open-source community an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License
Distributed under the MIT License. See `LICENSE` for more information.
