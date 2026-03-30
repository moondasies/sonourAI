# Sonour AI — AI Medical Appointment Assistant

An AI-powered hospital appointment assistant simulation that performs intelligent patient triage, routes to appropriate departments, and books appointments automatically.

## 🏗️ Project Structure

```
sonar-ai/
├── backend/     # Python FastAPI backend
└── frontend/    # React + TypeScript + Tailwind frontend
```

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd backend

# Copy and configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY or OPENAI_API_KEY + MongoDB URI

# Install dependencies
pip install -r requirements.txt

# Run backend
uvicorn app.main:app --reload --port 8000
```

Backend API docs: http://localhost:8000/docs

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies (already done if you cloned)
npm install

# Run frontend
npm run dev
```

Frontend: http://localhost:5173

### 3. MongoDB

Either:
- Use **MongoDB Atlas**: Set `MONGODB_URI` in `backend/.env` to your Atlas connection string
- Use **local MongoDB**: Install MongoDB Community and use `mongodb://localhost:27017`

## 🔑 API Keys

Go to **Settings** in the app and enter your API key there, OR set it in `backend/.env`:

- **Groq** (recommended, free): Get key at https://console.groq.com
- **OpenAI**: Get key at https://platform.openai.com

## 📋 Features

- 🤖 **AI Triage** — Multi-turn conversation to identify symptoms and urgency
- 🏥 **Department Routing** — Intelligent mapping of symptoms to departments
- 📅 **Slot Booking** — Real-time slot availability and double-booking prevention
- 👨‍⚕️ **Doctor Management** — Full CRUD with schedule configuration
- 📚 **Knowledge Base** — Custom FAQ and policy injection into AI context
- 🧙 **Setup Wizard** — 7-step guided onboarding for admins
- 📊 **Dashboard** — Live stats and recent conversation feed

## 🎯 AI Flow

1. Patient describes symptoms
2. AI extracts structured data (symptoms, urgency, confidence)
3. If confidence < threshold → ask follow-up questions
4. Once confident → suggest department + doctor + slots
5. Patient selects slot → appointment booked
6. Confirmation sent, logs stored

## 🔧 Environment Variables (backend/.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017` |
| `DATABASE_NAME` | Database name | `sonar_ai` |
| `GROQ_API_KEY` | Groq API key | — |
| `OPENAI_API_KEY` | OpenAI API key | — |
| `AI_PROVIDER` | `groq` or `openai` | `groq` |
| `AI_MODEL` | Model name | `llama-3.3-70b-versatile` |
| `CONFIDENCE_THRESHOLD` | Min confidence before booking | `0.7` |
