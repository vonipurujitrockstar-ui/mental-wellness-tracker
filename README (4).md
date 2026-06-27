# 🧠 MindPrep – AI Mental Wellness Tracker

> **Built for Google for Developers × H2S PromptWars Hackathon**  
> *Challenge: Mental Wellness Tracker using Generative AI*

![MindPrep Banner](https://img.shields.io/badge/MindPrep-Mental%20Wellness%20Tracker-2d8a6e?style=for-the-badge&logo=google&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Powered%20by-Gemini%202.5%20Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)
![GCP](https://img.shields.io/badge/Deployed%20on-Google%20Cloud%20Run-FF6F00?style=for-the-badge&logo=googlecloud&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?style=for-the-badge&logo=node.js&logoColor=white)

---

## 🎯 Problem Statement

Students preparing for high-stakes exams like **NEET, JEE, UPSC, CAT, GATE, and CUET** face extreme stress, burnout, and self-doubt. Standard wellness tools give generic advice — they miss the hidden emotional triggers unique to competitive exam pressure.

**MindPrep** uses Google's **Gemini 2.5 Flash** to deeply analyse daily journal entries and detect stress patterns that standard trackers miss — delivering hyper-personalised, exam-specific mental wellness support.

---

## ✨ Features

### 🤖 AI-Powered Analysis (Gemini 2.5 Flash)
- Detects **hidden stress triggers** from open-ended journal entries
- Identifies **burnout risk level** — Low 🟢 / Medium 🟡 / High 🔴
- Recognises **emotional patterns** over time
- Delivers **exam-specific motivation** (different advice for NEET vs JEE vs UPSC students)

### 📋 Daily Check-In
- 5 mood emoji buttons (Happy 😊 Calm 😌 Anxious 😰 Stressed 😤 Burnt Out 😞)
- Study hours slider (0–16 hours)
- Sleep hours slider (0–10 hours)
- Open journal: *"How was your day? What's bothering you?"*

### 💡 Personalised Wellness Support
- 3 tailored coping strategies
- Guided breathing exercise with animated timer
- Mindfulness tip of the day
- Motivational quote specific to your exam

### 🔥 Streak Tracker
- Tracks consecutive daily check-ins
- Stored in localStorage — persists across sessions
- Encourages daily habit formation

### 🆘 Emergency Support
- Always-visible helpline numbers
- Auto-triggers emergency alert when burnout is detected as **HIGH**
- Helplines: iCall TISS, Vandrevala Foundation, NIMHANS, Snehi

### 🌙 Dark Mode
- Toggle between light and dark themes
- Remembers your preference
- Respects system preference automatically

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js + Express.js |
| AI | Google Gemini 2.5 Flash API |
| Security | Helmet.js, CORS, Rate Limiting, dotenv |
| Deployment | Google Cloud Run |
| Storage | localStorage (streak + theme) |

---

## 🏗️ Project Structure

```
mental-wellness-tracker/
├── public/
│   ├── index.html      # Accessible, WCAG 2.1 compliant UI
│   ├── style.css       # Calming design, dark mode, responsive
│   └── app.js          # Frontend logic, Gemini integration
├── server.js           # Express server, Gemini proxy, security
├── package.json
├── .env                # API keys (not committed)
└── README.md
```

---

## 🔒 Security

- ✅ Gemini API key stored in `.env` — never exposed to frontend
- ✅ Backend proxy for all AI calls
- ✅ Input sanitization on both client and server
- ✅ Rate limiting (100 requests / 15 min)
- ✅ Helmet.js security headers
- ✅ CORS properly configured
- ✅ `.env` in `.gitignore`

---

## ♿ Accessibility (WCAG 2.1)

- ✅ `aria-labels` on all inputs and buttons
- ✅ Full keyboard navigation (arrow keys for mood selection)
- ✅ Color contrast ratio 4.5:1 minimum
- ✅ Role and landmark attributes throughout
- ✅ Skip to main content link
- ✅ Focus indicators always visible
- ✅ Screen reader friendly live regions
- ✅ Reduced motion support

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Google Gemini API key ([Get one here](https://aistudio.google.com))

### Local Setup

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/mental-wellness-tracker.git
cd mental-wellness-tracker

# Install dependencies
npm install

# Create .env file
echo "GEMINI_API_KEY=your_api_key_here" > .env

# Start server
node server.js

# Open http://localhost:3000
```

### Deploy to Google Cloud Run

```bash
gcloud run deploy mindprep \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 3000
```

---

## 🎨 Design Principles

- **Calming palette** — soft greens and blues to reduce anxiety
- **Mobile-first** — works perfectly on phone during study breaks
- **Minimal friction** — check-in takes under 2 minutes
- **Student-friendly** — clean, distraction-free UI

---

## 👥 Team

Built with ❤️ at **PromptWars by Google for Developers × H2S**

---

## 📄 License

MIT License — feel free to use and build upon this project.

---

*MindPrep is not a substitute for professional mental health care. If you are in crisis, please contact a helpline immediately.*
