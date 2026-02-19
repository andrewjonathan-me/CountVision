<p align="center">
  <img src="frontend/public/logo.jpg" alt="CountVision Logo" width="120" height="120" style="border-radius: 20px;" />
</p>

<h1 align="center">CountVision</h1>

<p align="center">
  <strong>Real-Time People Detection, Tracking & Counting System</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/YOLO-Ultralytics-FF6F00?style=for-the-badge&logo=yolo&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
</p>

<p align="center">
  <a href="https://www.linkedin.com/in/andrewjonathan-me/">
    <img src="https://img.shields.io/badge/Andrew%20Jonathan-LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" />
  </a>
</p>

---

## 📋 Overview

**CountVision** is a full-stack web application that performs **real-time people detection, pose estimation, tracking, and counting** from uploaded video footage. Powered by **YOLO11 Pose** and **ByteTrack**, it provides accurate individual tracking with persistent ID assignment, skeleton visualization, and an interactive analytics dashboard.

Built as a portfolio project demonstrating expertise in **Computer Vision**, **Deep Learning**, and **Full-Stack Development**.

<p align="center">
  <img src="gif.gif" alt="CountVision Demo" width="100%" />
</p>

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🎯 **People Detection** | YOLO11n-Pose model detects people with high accuracy |
| 🦴 **Pose Estimation** | Real-time skeleton overlay with 17-keypoint COCO format |
| 🔄 **Persistent Tracking** | ByteTrack + custom re-ID logic maintains consistent IDs across occlusions |
| 📊 **Live Analytics** | Real-time count of active & total unique individuals |
| 🎮 **Playback Controls** | Play, pause, seek, and frame-by-frame navigation |
| 🔍 **Focus Mode** | Click any tracked subject to isolate and highlight them |
| 🦴 **Skeleton Toggle** | Enable/disable pose skeleton overlay on-the-fly |
| ⚡ **Frame Skipping** | Optimized playback speed with intelligent frame skipping |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CountVision System                       │
├─────────────────────┬───────────────────────────────────────┤
│                     │                                       │
│   React Frontend    │         FastAPI Backend                │
│   (Port 5173)       │         (Port 8000)                   │
│                     │                                       │
│  ┌───────────────┐  │  ┌─────────────────────────────────┐  │
│  │  Upload UI    │──┼──│  POST /upload                   │  │
│  │  Video Player │──┼──│  GET  /stream/{id}              │  │
│  │  Controls     │──┼──│  POST /control/{id}/pause       │  │
│  │  Analytics    │──┼──│  GET  /stats/{id}               │  │
│  │  Tracker List │──┼──│  POST /control/{id}/focus       │  │
│  └───────────────┘  │  └──────────┬──────────────────────┘  │
│                     │             │                          │
│                     │  ┌──────────▼──────────────────────┐  │
│                     │  │  VideoProcessor Engine           │  │
│                     │  │  ├─ YOLO11n-Pose Detection       │  │
│                     │  │  ├─ ByteTrack Tracking           │  │
│                     │  │  ├─ Re-ID Logic                  │  │
│                     │  │  └─ Frame Rendering              │  │
│                     │  └─────────────────────────────────┘  │
└─────────────────────┴───────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

### Backend
- **Python 3.9+** — Core runtime
- **FastAPI** — High-performance async web framework
- **Ultralytics YOLO11** — State-of-the-art object detection & pose estimation
- **ByteTrack** — Multi-object tracking algorithm
- **OpenCV** — Video processing & frame rendering
- **Uvicorn** — ASGI server

### Frontend
- **React 19** — UI framework
- **TypeScript** — Type-safe development
- **Vite** — Lightning-fast build tool
- **Tailwind CSS 4** — Utility-first CSS framework
- **Radix UI** — Accessible component primitives
- **Lucide Icons** — Beautiful icon library

---

## 📦 Project Structure

```
CountVision/
├── backend/
│   ├── server.py               # FastAPI server & API endpoints
│   ├── video_processor.py      # Core YOLO + tracking engine
│   ├── bytetrack_custom.yaml   # ByteTrack tracker configuration
│   ├── requirements.txt        # Python dependencies
│   ├── yolo11n-pose.pt         # YOLO11 Nano Pose model weights
│   └── uploads/                # Temporary video upload storage
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx             # Main application component
│   │   ├── main.tsx            # React entry point
│   │   ├── index.css           # Global styles & design tokens
│   │   ├── App.css             # App-specific styles
│   │   ├── components/ui/      # Reusable UI components
│   │   └── lib/                # Utility functions
│   ├── public/                 # Static assets (logo, background)
│   ├── package.json            # Node dependencies
│   ├── vite.config.ts          # Vite configuration
│   ├── tailwind.config.js      # Tailwind CSS configuration
│   └── tsconfig.json           # TypeScript configuration
│
├── bytetrack_custom.yaml       # Root tracker config
├── yolo11n-pose.pt             # YOLO model weights
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.9+** (via [Anaconda](https://www.anaconda.com/) or system Python)
- **Node.js 18+** & **npm** ([Download](https://nodejs.org/))
- **Git** ([Download](https://git-scm.com/))

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/andrewjonathan-me/CountVision.git
cd CountVision
```

#### 2. Setup Backend

```bash
# Create & activate conda environment (recommended)
conda create -n countvision python=3.10 -y
conda activate countvision

# Install Python dependencies
cd backend
pip install -r requirements.txt
```

> **💡 GPU Acceleration (Optional):** For significantly faster processing, install the CUDA version of PyTorch:
> ```bash
> pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
> ```

#### 3. Setup Frontend

```bash
# From project root
cd frontend
npm install
```

### Running the Application

You need **two terminals** — one for the backend and one for the frontend.

**Terminal 1 — Backend Server:**
```bash
cd backend
conda activate countvision
python server.py
```
> Server starts at `http://localhost:8000`

**Terminal 2 — Frontend Dev Server:**
```bash
cd frontend
npm run dev
```
> App opens at `http://localhost:5173`

#### 4. Open the Application

Navigate to **http://localhost:5173** in your browser, upload a video, and start analyzing!

---

## 🎮 Usage Guide

1. **Upload** — Click the upload area or drag & drop a video file (`.mp4`, `.avi`, `.mov`)
2. **Watch** — The system automatically detects, tracks, and counts people in real-time
3. **Control** — Use playback controls to pause, seek forward/backward
4. **Track** — View the sidebar for a live list of all tracked subjects
5. **Focus** — Click any subject in the list to isolate and highlight them
6. **Toggle** — Enable/disable skeleton visualization with the toggle switch
7. **End** — Click "End Session" to stop and return to the upload screen

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/upload` | Upload a video file |
| `GET` | `/stream/{video_id}` | MJPEG video stream with detections |
| `GET` | `/stats/{video_id}` | Live tracking statistics |
| `POST` | `/control/{video_id}/pause` | Toggle pause |
| `POST` | `/control/{video_id}/seek` | Seek by seconds |
| `POST` | `/control/{video_id}/seek_frame` | Seek to specific frame |
| `POST` | `/control/{video_id}/focus` | Focus on specific subject |
| `POST` | `/control/{video_id}/config` | Toggle skeleton visibility |

---

## 👨‍💻 Author

<p align="center">
  <strong>Andrew Jonathan</strong>
</p>
<p align="center">
  <a href="https://www.linkedin.com/in/andrewjonathan-me/">
    <img src="https://img.shields.io/badge/Connect_on_LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" />
  </a>
</p>

---

## 📄 License

This project is for **portfolio and educational purposes**. Feel free to explore and learn from it.

---

<p align="center">
  Made with ❤️ by <a href="https://www.linkedin.com/in/andrewjonathan-me/">Andrew Jonathan</a>
</p>
