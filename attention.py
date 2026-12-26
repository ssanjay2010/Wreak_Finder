import cv2
import mediapipe as mp
import numpy as np
from config import YAW_LIMIT, PITCH_DOWN_LIMIT, PITCH_UP_LIMIT


class AttentionDetector:
    """
    Approximate driver attention using head-pose geometry.
    This is a prototype indicator, not a legal/medical assessment.
    """

    def __init__(self):
        self.mesh = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )

    def detect(self, frame, person_box=None):
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = self.mesh.process(rgb)

        if not result.multi_face_landmarks:
            return {"state": "UNKNOWN", "yaw": None, "pitch": None}

        lm = result.multi_face_landmarks[0].landmark
        h, w = frame.shape[:2]

        # Nose tip and ear-side landmarks give a lightweight yaw estimate.
        nose = np.array([lm[1].x * w, lm[1].y * h])
        left = np.array([lm[234].x * w, lm[234].y * h])
        right = np.array([lm[454].x * w, lm[454].y * h])

        face_center = (left + right) / 2.0
        face_width = max(np.linalg.norm(right - left), 1.0)

        yaw_ratio = (nose[0] - face_center[0]) / face_width
        yaw = float(yaw_ratio * 100.0)

        # Pitch approximation from nose relative to eye/chin vertical geometry.
        eye_mid = (np.array([lm[33].x * w, lm[33].y * h]) +
                   np.array([lm[263].x * w, lm[263].y * h])) / 2.0
        chin = np.array([lm[152].x * w, lm[152].y * h])

        face_height = max(np.linalg.norm(chin - eye_mid), 1.0)
        pitch_ratio = (nose[1] - eye_mid[1]) / face_height
        pitch = float((pitch_ratio - 0.32) * 100.0)

        if abs(yaw) > YAW_LIMIT:
            state = "DISTRACTED"
        elif pitch > PITCH_DOWN_LIMIT or pitch < PITCH_UP_LIMIT:
            state = "DISTRACTED"
        else:
            state = "FOCUSED"

        return {
            "state": state,
            "yaw": round(yaw, 1),
            "pitch": round(pitch, 1),
        }

    def close(self):
        self.mesh.close()
