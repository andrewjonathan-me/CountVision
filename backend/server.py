from fastapi import FastAPI, UploadFile, File, BackgroundTasks
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import uuid
from video_processor import VideoProcessor

app = FastAPI()

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Store processors in memory (Not scalable but fine for MVP)
processors = {}

@app.post("/upload")
async def upload_video(file: UploadFile = File(...)):
    # Generate unique ID
    video_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{video_id}_{file.filename}")
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Initialize processor
    processors[video_id] = VideoProcessor(file_path)
    
    return {"video_id": video_id, "filename": file.filename}

@app.get("/stream/{video_id}")
async def stream_video(video_id: str):
    if video_id not in processors:
        return JSONResponse(status_code=404, content={"message": "Video not found"})
    
    processor = processors[video_id]
    return StreamingResponse(processor.generate_frames(), media_type="multipart/x-mixed-replace; boundary=frame")

@app.get("/stats/{video_id}")
async def get_stats(video_id: str):
    if video_id not in processors:
        return JSONResponse(status_code=404, content={"message": "Video not found"})
    
    processor = processors[video_id]
    with processor.lock:
        current_ids = [int(x) for x in processor.current_visible_ids]
        all_ids = [int(k) for k in processor.session_data.keys()]
        active_history = [int(k) for k in processor.track_history.keys()]
    
    # Simple snapshot of stats
    return {
        "current_ids": current_ids,
        "all_ids": all_ids,
        "active_ids": active_history, # Keeping for backward compat if needed, but UI will use current/all
        "total_seen": max(all_ids) if all_ids else 0, # Sync with highest ID as per user request
        "paused": processor.paused,
        "current_frame": processor.current_frame,
        "total_frames": processor.total_frames,
        "focus_mode": processor.focus_mode,
        "selected_id": processor.selected_id,
        "show_skeletons": processor.show_skeletons
    }

# Control Models
from pydantic import BaseModel
from typing import Optional

class PauseRequest(BaseModel):
    paused: bool

class SeekRequest(BaseModel):
    seconds: float

class FocusRequest(BaseModel):
    id: Optional[int] = None

class ConfigRequest(BaseModel):
    show_skeletons: bool

# Control Endpoints
@app.post("/control/{video_id}/pause")
async def control_pause(video_id: str, req: PauseRequest):
    if video_id not in processors: return JSONResponse(status_code=404, content={"message": "Not found"})
    processors[video_id].paused = req.paused
    return {"status": "ok", "paused": req.paused}

@app.post("/control/{video_id}/seek")
async def control_seek(video_id: str, req: SeekRequest):
    if video_id not in processors: return JSONResponse(status_code=404, content={"message": "Not found"})
    processors[video_id].seek_request = req.seconds
    return {"status": "ok", "seek": req.seconds}

@app.post("/control/{video_id}/seek_to")
async def control_seek_to(video_id: str, req: SeekRequest):
    # Reuse SeekRequest but interprete 'seconds' as 'frame' or create new model? 
    # Let's create new model or just use dict for simplicity in this MVP?
    # Actually, let's just use a new model for clarity.
    pass 

class SeekFrameRequest(BaseModel):
    frame: int

@app.post("/control/{video_id}/seek_frame")
async def control_seek_frame(video_id: str, req: SeekFrameRequest):
    if video_id not in processors: return JSONResponse(status_code=404, content={"message": "Not found"})
    processors[video_id].seek_frame = req.frame
    return {"status": "ok", "seek_frame": req.frame}

@app.post("/control/{video_id}/focus")
async def control_focus(video_id: str, req: FocusRequest):
    if video_id not in processors: return JSONResponse(status_code=404, content={"message": "Not found"})
    proc = processors[video_id]
    if req.id is None:
        proc.focus_mode = False
        proc.selected_id = None
    else:
        proc.focus_mode = True
        proc.selected_id = req.id
    return {"status": "ok", "focus_mode": proc.focus_mode, "selected_id": proc.selected_id}

@app.post("/control/{video_id}/config")
async def control_config(video_id: str, req: ConfigRequest):
    if video_id not in processors: return JSONResponse(status_code=404, content={"message": "Not found"})
    processors[video_id].show_skeletons = req.show_skeletons
    return {"status": "ok", "show_skeletons": req.show_skeletons}

if __name__ == "__main__":
    print("\n" + "="*50)
    print(" PEOPLE DETECTOR SERVER - IMPROVED TRACKING V2")
    print(" ID Persistence Logic: ACTIVE")
    print("="*50 + "\n")
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
