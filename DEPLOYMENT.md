# Deployment Guide

This project consists of a React frontend and a Go backend. Due to the backend's dependency on Manim (Python, FFmpeg, LaTeX), it requires a containerized environment and cannot be deployed on standard serverless function platforms like Vercel Serverless or AWS Lambda without significant custom runtime configuration.

## 1. Backend Deployment (Render.com)

We recommend **Render.com** for the backend because it offers a free tier that supports Docker containers.

### Prerequisites
- A GitHub account.
- A Render.com account.

### Steps
1.  **Push your code to GitHub**: Ensure your project is in a GitHub repository.
2.  **Create a New Web Service on Render**:
    - Go to the Render Dashboard.
    - Click **New +** -> **Web Service**.
    - Connect your GitHub repository.
3.  **Configure the Service**:
    - **Name**: `text-to-manim-backend` (or similar).
    - **Root Directory**: `backend` (This is important! The Dockerfile is in the backend folder).
    - **Runtime**: **Docker**.
    - **Instance Type**: **Free**.
    - **Environment Variables**:
        - `PORT`: `8000`
4.  **Deploy**: Click **Create Web Service**.
    - Render will build the Docker image (this may take a few minutes as it installs Manim and its dependencies).
5.  **Get the URL**: Once deployed, copy the service URL (e.g., `https://text-to-manim-backend.onrender.com`).

> **Note**: The Free tier on Render spins down after 15 minutes of inactivity. The first request after spin-down will take a minute or so to start.

---

## 2. Frontend Deployment (Vercel)

Vercel is ideal for the frontend.

### Prerequisites
- A Vercel account.

### Steps
1.  **Import Project**:
    - Go to Vercel Dashboard.
    - Click **Add New...** -> **Project**.
    - Import your GitHub repository.
2.  **Configure Project**:
    - **Framework Preset**: Vite (should be detected automatically).
    - **Root Directory**: `frontend` (Click "Edit" and select the `frontend` folder).
    - **Build Command**: `npm run build` (default).
    - **Output Directory**: `dist` (default).
3.  **Environment Variables**:
    - Expand the **Environment Variables** section.
    - Add `VITE_API_URL` with the value of your Backend URL from step 1 (e.g., `https://text-to-manim-backend.onrender.com`).
    - **Important**: Do not add a trailing slash `/` to the URL.
4.  **Deploy**: Click **Deploy**.

## Summary
- **Frontend**: Hosted on Vercel, talks to the Backend via `VITE_API_URL`.
- **Backend**: Hosted on Render (Docker), runs Manim to generate videos.

## Local Development
For local development, the frontend uses `http://localhost:8000` by default (configured in `frontend/.env`).
