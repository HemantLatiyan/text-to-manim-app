# Text-to-Manim App

A web application to generate Manim animations from text prompts using Gemini.

## Prerequisites

- Node.js & npm
- Python 3.8+
- **Manim** and its dependencies (`ffmpeg`, `latex`, etc.)
  - On macOS: `brew install py3cairo ffmpeg` (and install a LaTeX distribution like MacTeX)
  - Then: `pip install manim`

## Setup

1. **Backend**
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   # Create .env file with GEMINI_API_KEY=...
   uvicorn main:app --reload
   ```

2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Usage

1. Open http://localhost:5173
2. Add your LLM API Key in the option from the sidebar.
3. Enter a prompt in the chat.
4. Click "Render" to generate the video.
