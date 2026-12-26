import cv2
import mediapipe as mp
import numpy as np
from config import EAR_THRESHOLD, EAR_CONSEC_FRAMES, DROWSINESS_LEVEL_1_FRAMES, DROWSINESS_LEVEL_2_FRAMES


# MediaPipe Face Mesh landmark indices for eye EAR calculation.
LEFT_EYE = [33, 160, 158, 133, 153, 144]
RIGHT_EYE = [362, 385, 387, 263, 373, 380]


def _distance(a, b):
    return float(np.linalg.norm(np.array(a) - np.array(b)))


def _ear(points):
    # p1,p2,p3,p4,p5,p6
    return (_distance(points[1], points[5]) + _distance(points[2], points[4])) / (
        2.0 * max(_distance(points[0], points[3]), 1e-6)
    )


class EyeDetector:
    def __init__(self):
        self.mesh = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )
        self.closed_frames = 0

    def detect(self, frame, person_box=None):
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = self.mesh.process(rgb)

        if not result.multi_face_landmarks:
            self.closed_frames = 0
            return {"state": "UNKNOWN", "ear": None, "drowsiness": "UNKNOWN"}

        face = result.multi_face_landmarks[0]
        h, w = frame.shape[:2]

        def xy(idx):
            p = face.landmark[idx]
            return (p.x * w, p.y * h)

        left = [xy(i) for i in LEFT_EYE]
        right = [xy(i) for i in RIGHT_EYE]

        ear = (_ear(left) + _ear(right)) / 2.0

        if ear < EAR_THRESHOLD:
            self.closed_frames += 1
        else:
            self.closed_frames = 0

        if self.closed_frames >= DROWSINESS_LEVEL_2_FRAMES:
            drowsiness = "HIGH"
        elif self.closed_frames >= DROWSINESS_LEVEL_1_FRAMES:
            drowsiness = "MEDIUM"
        else:
            drowsiness = "LOW"

        state = "CLOSED" if self.closed_frames >= EAR_CONSEC_FRAMES else "OPEN"

        return {
            "state": state,
            "ear": round(float(ear), 3),
            "drowsiness": drowsiness,
        }

    def close(self):
        self.mesh.close()
