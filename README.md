# MAY – Personal AI Companion

**MAY** is a calm, steady, and supportive local AI companion built to reduce conversational friction and provide clarity instead of noise.

She runs entirely on your machine, powered by a **FastAPI backend**, a **React frontend**, and the **personaGPT model (GPT-2 based)**. No cloud dependency. No mystery behavior. What you see is what you get. 🧠✨

---

## 🌟 Project Overview

This project embeds a **persistent personality profile** into a generative language model. Unlike generic chatbots, MAY is deliberately engineered to be:

* **Steady**
  Low-temperature generation keeps responses predictable and grounded.

* **Concise**
  Context trimming and penalties prevent rambling and repetition.

* **Supportive**
  System-level persona injection ensures calm, honest, and helpful replies.

MAY doesn’t try to be clever. She tries to be useful.

---

## 🛠️ Tech Stack

### Backend

* **Framework:** FastAPI (Python)
* **ML Engine:** PyTorch + Hugging Face Transformers
* **Model:** `af1tang/personaGPT` (GPT-2 Small)
* **Server:** Uvicorn

### Frontend

* **Framework:** React
* **Styling:** Tailwind CSS + DaisyUI
* **Icons:** Lucide React

---

## 🚀 Installation & Setup

### 1. Backend Setup (Python)

**Requirements:** Python 3.8+

Using a virtual environment is strongly recommended.

```bash
# Clone the repository
git clone <repository-url>
cd backend

# Install dependencies
pip install fastapi uvicorn torch transformers

# Run the server
# First run will download ~500MB model weights
python main.py
```

Backend runs at:
**[http://localhost:8000](http://localhost:8000)**

---

### 2. Frontend Setup (React)

Open a new terminal:

```bash
cd frontend

# Install dependencies
npm install
npm install lucide-react

# Start the dev server
npm run dev
```

Frontend usually runs at:
**[http://localhost:5173](http://localhost:5173)** or **[http://localhost:3000](http://localhost:3000)**

---

## 🧠 How It Works

### Persona Injection

MAY’s personality is not a one-off prompt. It is **persistently embedded** into every session.

Each conversation initializes with fixed persona tokens such as:

> *“I am May, a calm, supportive, and intelligent AI companion. I speak concisely, honestly, and with a warm tone…”*

These tokens are always preserved to prevent drift.

---

### Context Management

GPT-2 has a **1024-token limit**, so the backend implements a **Sliding Window Strategy**:

* **Persona Preservation:** First ~60 tokens are always kept.
* **Selective Trimming:** When limits are reached, the *middle* of the conversation is dropped.
* **Recency Bias:** The most recent ~300 tokens are retained.

This avoids crashes while keeping conversations coherent.

---

### Stability Tuning

MAY is tuned for consistency over creativity:

* `temperature = 0.6`
  Prevents hallucinations and chaotic outputs.

* `repetition_penalty = 1.1`
  Reduces looping phrases.

* `clean_response()`
  Post-processing to fix capitalization and punctuation quirks common in small models.

The goal is calm intelligence, not fireworks. 🔧

---

## 📂 Project Structure

```text
├── backend/
│   ├── main.py            # API, model loading, inference logic
│   └── requirements.txt   # Python dependencies
│
└── frontend/
    ├── src/
    │   ├── App.jsx        # Chat UI and interaction logic
    │   └── index.css      # Tailwind setup
    └── package.json
```

---

## ⚠️ Requirements

* **RAM:** Minimum 4GB recommended
* **GPU (Optional):**
  NVIDIA GPU with CUDA will be used automatically if available
  CPU fallback works but is slower

This is local AI. Your hardware matters.

---

## 🔮 Future Improvements

* **Persistent Memory**
  Current sessions are stored in-memory (`memory_db`). Restarting the backend wipes history.
  Planned: SQLite or Redis integration.

* **Model Upgrade**
  Moving to larger models (GPT-Neo, LLaMA-2 quantized) would improve reasoning but demands more hardware.

Trade-offs are intentional. Stability comes first.

