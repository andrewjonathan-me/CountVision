import cv2
import numpy as np
from ultralytics import YOLO
from collections import deque
import datetime
import csv
import os

import threading

class VideoProcessor:
    def __init__(self, video_path):
        self.lock = threading.Lock()
        self.video_path = video_path
        self.cap = cv2.VideoCapture(video_path)
        self.fps = self.cap.get(cv2.CAP_PROP_FPS)
        self.total_frames = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        # Load Model
        try:
            self.model = YOLO('yolo11n-pose.pt')
        except:
            try:
                self.model = YOLO('yolo11s-pose.pt')
            except:
                self.model = YOLO('yolov8n-pose.pt') # Fallback

        # State
        self.track_history = {}
        self.id_frames_seen = {}
        self.session_data = {}
        self.current_visible_ids = []
        self.current_frame = 0
        
        # Settings
        self.show_skeletons = True
        self.focus_mode = False
        self.selected_id = None
        
        # Playback Control
        self.paused = False
        self.seek_request = None # None or float (seconds)
        self.seek_frame = None   # None or int (absolute frame)
        self.frame_skip = 2      # Process 1 frame, skip 2 frames (3x speedup)
        self.processed_frame_counter = 0
        
        # Skeleton Config
        self.SKELETON_CONNECTIONS = [
            (5, 7), (7, 9), (6, 8), (8, 10), (5, 6), 
            (5, 11), (6, 12), (11, 12), (11, 13), (13, 15), (12, 14), (14, 16)
        ]

    def get_color(self, id):
        np.random.seed(int(id))
        return tuple(np.random.randint(0, 255, 3).tolist())

    def draw_skeleton(self, img, keypoints, color, thickness=2):
        for k1, k2 in self.SKELETON_CONNECTIONS:
            if k1 < len(keypoints) and k2 < len(keypoints):
                pt1 = (int(keypoints[k1][0]), int(keypoints[k1][1]))
                pt2 = (int(keypoints[k2][0]), int(keypoints[k2][1]))
                if pt1 == (0,0) or pt2 == (0,0): continue
                cv2.line(img, pt1, pt2, color, thickness)
        for kp in keypoints:
            x, y = int(kp[0]), int(kp[1])
            if x==0 and y==0: continue
            cv2.circle(img, (x, y), 3, color, -1)

    def draw_border(self, img, pt1, pt2, color, thickness, r, d):
        x1, y1 = pt1
        x2, y2 = pt2
        # Top left
        cv2.line(img, (x1 + r, y1), (x1 + r + d, y1), color, thickness)
        cv2.line(img, (x1, y1 + r), (x1, y1 + r + d), color, thickness)
        cv2.ellipse(img, (x1 + r, y1 + r), (r, r), 180, 0, 90, color, thickness)
        # Top right
        cv2.line(img, (x2 - r, y1), (x2 - r - d, y1), color, thickness)
        cv2.line(img, (x2, y1 + r), (x2, y1 + r + d), color, thickness)
        cv2.ellipse(img, (x2 - r, y1 + r), (r, r), 270, 0, 90, color, thickness)
        # Bottom left
        cv2.line(img, (x1 + r, y2), (x1 + r + d, y2), color, thickness)
        cv2.line(img, (x1, y2 - r), (x1, y2 - r - d), color, thickness)
        cv2.ellipse(img, (x1 + r, y2 - r), (r, r), 90, 0, 90, color, thickness)
        # Bottom right
        cv2.line(img, (x2 - r, y2), (x2 - r - d, y2), color, thickness)
        cv2.line(img, (x2, y2 - r), (x2, y2 - r - d), color, thickness)
        cv2.ellipse(img, (x2 - r, y2 - r), (r, r), 0, 0, 90, color, thickness)

    def generate_frames(self):
        last_frame_bytes = None
        
        while self.cap.isOpened():
            # Handle Seek (Relative)
            if self.seek_request is not None:
                current_frame = self.cap.get(cv2.CAP_PROP_POS_FRAMES)
                target_frame = current_frame + (self.seek_request * self.fps)
                target_frame = max(0, min(target_frame, self.total_frames - 1))
                self.cap.set(cv2.CAP_PROP_POS_FRAMES, target_frame)
                self.seek_request = None
                self.track_history.clear()

            # Handle Seek (Absolute)
            if self.seek_frame is not None:
                target_frame = max(0, min(self.seek_frame, self.total_frames - 1))
                self.cap.set(cv2.CAP_PROP_POS_FRAMES, target_frame)
                self.seek_frame = None
                self.track_history.clear()

            # Handle Seek (Absolute)
            if self.seek_frame is not None:
                target_frame = max(0, min(self.seek_frame, self.total_frames - 1))
                self.cap.set(cv2.CAP_PROP_POS_FRAMES, target_frame)
                self.seek_frame = None
                self.track_history.clear()

            if self.paused:
                # If paused, keep yielding the last frame to keep stream alive
                if last_frame_bytes:
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + last_frame_bytes + b'\r\n')
                time.sleep(0.1)
                continue

            # Frame Skipping Logic
            self.processed_frame_counter += 1
            if self.processed_frame_counter % (self.frame_skip + 1) != 0:
                self.cap.grab() # Fast forward without decoding
                continue

            ret, frame = self.cap.retrieve() # Decode the frame we want to process
            if not ret:
                # Stop at end of video
                break
                
            frame = cv2.resize(frame, (1020, 500))
            current_frame_idx = int(self.cap.get(cv2.CAP_PROP_POS_FRAMES))
            self.current_frame = current_frame_idx
            
            try:
                # Track
                results = self.model.track(frame, persist=True, classes=0, verbose=False, tracker="bytetrack_custom.yaml")
                
                display_frame = frame.copy()
                
                # Reset visible IDs for this frame (Accumulate valid ones below)
                temp_visible_ids = []

                if results[0].boxes.id is not None:
                    track_ids = results[0].boxes.id.int().cpu().tolist() # Standard python ints
                    boxes = results[0].boxes.xyxy.cpu().numpy().astype(int)
                    
                    # Keypoints
                    if results[0].keypoints is not None:
                        all_keypoints = results[0].keypoints.xy.cpu().numpy()
                    else:
                        all_keypoints = [None] * len(boxes)

                    for i, track_id in enumerate(track_ids):
                        # Update History & Stats
                        self.id_frames_seen[track_id] = self.id_frames_seen.get(track_id, 0) + 1
                        
                        # Convert to int for drawing
                        box = boxes[i]
                        x1, y1, x2, y2 = box
                        cx, cy = int((x1 + x2) / 2), int((y1 + y2) / 2)
                        
                        with self.lock:
                            # Re-ID Logic: Check if this "new" track is actually an old one we lost
                            # Only apply to "new" tracks that haven't been seen much yet
                            if track_id not in self.session_data:
                                # Try to find a match in lost tracks
                                best_match_id = None
                                min_dist = 100 # Pixel threshold for re-association
                                
                                for old_id, data in self.session_data.items():
                                    if old_id in temp_visible_ids: continue # Skip if already assigned in this frame
                                    if old_id in track_ids: continue # Skip if explicitly present in YOLO output (avoid duplicate mapping)
                                    
                                    if current_frame_idx - data['end_frame'] > 150: continue # Skip if lost too long (>5s)
                                    
                                    last_pos = data['last_pos']
                                    dist = np.sqrt((cx - last_pos[0])**2 + (cy - last_pos[1])**2)
                                    
                                    if dist < min_dist:
                                        min_dist = dist
                                        best_match_id = old_id
                                
                                if best_match_id is not None:
                                    # Found a match! Remap this new YOLO ID to the old ID
                                    # We need a map for this run
                                    if not hasattr(self, 'id_map'): self.id_map = {}
                                    self.id_map[track_id] = best_match_id
                                    track_id = best_match_id # Switch to old ID
                            
                            # Apply ID Mapping if exists
                            if hasattr(self, 'id_map') and track_id in self.id_map:
                                track_id = self.id_map[track_id]

                            # Add to visible list for this frame
                            if track_id not in temp_visible_ids:
                                 temp_visible_ids.append(track_id)

                            if track_id not in self.track_history: self.track_history[track_id] = deque(maxlen=60)
                            self.track_history[track_id].append((cx, cy)) 
                            
                            # Update Session Data
                            if track_id not in self.session_data:
                                self.session_data[track_id] = {
                                    'start_frame': current_frame_idx,
                                    'end_frame': current_frame_idx,
                                    'last_pos': (cx, cy),
                                    'distance': 0.0
                                }
                            else:
                                self.session_data[track_id]['end_frame'] = current_frame_idx
                                lx, ly = self.session_data[track_id]['last_pos']
                                dist = np.sqrt((cx - lx)**2 + (cy - ly)**2)
                                self.session_data[track_id]['distance'] += dist
                                self.session_data[track_id]['last_pos'] = (cx, cy)

                        # Filter for visualization
                        if self.id_frames_seen.get(track_id, 0) < 15: continue
                        
                        if self.focus_mode and self.selected_id is not None:
                            if track_id != self.selected_id: continue

                        # Color needs to be native int tuple for cv2
                        color = self.get_color(track_id)
                        color = (int(color[0]), int(color[1]), int(color[2]))
                        
                        line_color = (255, 255, 255) if track_id == self.selected_id else color
                        
                        # Draw Skeleton
                        if self.show_skeletons and all_keypoints[i] is not None:
                            self.draw_skeleton(display_frame, all_keypoints[i], line_color, 2)
                            
                        # Draw Border
                        self.draw_border(display_frame, (x1, y1), (x2, y2), line_color, 2, 5, 10)
                        
                        # Label
                        label = f"ID: {track_id}"
                        cv2.putText(display_frame, label, (x1, y1 - 10), cv2.FONT_HERSHEY_PLAIN, 1.2, line_color, 2)
                
                # Update shared state with final visible list
                with self.lock:
                    self.current_visible_ids = temp_visible_ids

                # Encode for streaming
                ret, buffer = cv2.imencode('.jpg', display_frame)
                frame_bytes = buffer.tobytes()
                last_frame_bytes = frame_bytes
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            
            except Exception as e:
                print(f"ERROR Processing Frame: {e}")
                import traceback
                traceback.print_exc()
                # Yield error frame or continue? better to continue or break
                continue
