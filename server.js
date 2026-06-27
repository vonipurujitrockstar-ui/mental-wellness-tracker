require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');

const app = express();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later.'
});
app.use('/api/', limiter);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Sanitize user input to prevent XSS
 */
function sanitizeInput(input) {
  return String(input).replace(/[<>]/g, '').trim();
}

/**
 * Validate request body
 */
function validateInput(mood, journal, examType) {
  if (!mood || !journal || !examType) return false;
  if (journal.length < 10) return false;
  if (journal.length > 2000) return false;
  return true;
}

/**
 * Main API endpoint for wellness analysis
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { mood, journal, examType, studyHours, sleepHours } = req.body;

    // Validate inputs
    if (!validateInput(mood, journal, examType)) {
      return res.status(400).json({
        error: 'Invalid input. Please fill all fields properly.'
      });
    }

    // Sanitize inputs
    const cleanMood = sanitizeInput(mood);
    const cleanJournal = sanitizeInput(journal);
    const cleanExam = sanitizeInput(examType);
    const cleanStudy = sanitizeInput(studyHours);
    const cleanSleep = sanitizeInput(sleepHours);

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash' 
    });

    const prompt = `
You are an empathetic mental wellness companion for a student preparing for ${cleanExam}.

Student's current state:
- Mood: ${cleanMood}
- Study hours today: ${cleanStudy} hours
- Sleep hours: ${cleanSleep} hours
- Journal entry: "${cleanJournal}"

Analyze this and respond with ONLY a JSON object in this exact format:
{
  "stressTriggers": ["trigger1", "trigger2", "trigger3"],
  "burnoutRisk": "Low" or "Medium" or "High",
  "emotionalPattern": "one sentence about their emotional pattern",
  "empathyMessage": "warm empathetic message specific to ${cleanExam} student",
  "copingStrategies": ["strategy1", "strategy2", "strategy3"],
  "breathingExercise": "one specific breathing exercise with steps",
  "mindfulnessTip": "one specific mindfulness tip",
  "motivationalQuote": "one motivational quote specific to ${cleanExam} preparation",
  "emergencySupport": true or false based on if burnout risk is High
}

Be specific to ${cleanExam} exam context. Be warm, empathetic and encouraging.
Return only valid JSON, nothing else.
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse JSON response
    const cleanText = text.replace(/```json|```/g, '').trim();
    const analysisData = JSON.parse(cleanText);

    res.json({ success: true, data: analysisData });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      error: 'Something went wrong. Please try again.',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});