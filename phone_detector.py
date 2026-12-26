import os
from ultralytics import YOLO
from config import CUSTOM_PHONE_MODEL, PHONE_CONFIDENCE


class PhoneDetector:
    """
    Detects visible phone use.
    If the custom phone model exists, it is used first.
    Otherwise the standard YOLO COCO model is used for the
    'cell phone' class.

    A camera cannot prove that a phone call is actually connected;
    'phone detected' is therefore a visual indicator.
    """

    def __init__(self):
        model_path = CUSTOM_PHONE_MODEL if os.path.exists(CUSTOM_PHONE_MODEL) else "models/yolov8n.pt"
        self.model = YOLO(model_path)
        self.custom = os.path.exists(CUSTOM_PHONE_MODEL)

    def detect(self, frame, person_box=None):
        results = self.model(frame, verbose=False)[0]

        best = 0.0
        found = False

        for box in results.boxes:
            conf = float(box.conf[0])
            cls = int(box.cls[0])
            label = str(results.names[cls]).lower()

            # Custom model labels may be phone/cell phone/mobile/etc.
            if self.custom:
                is_phone = any(k in label for k in ["phone", "mobile", "cell"])
            else:
                is_phone = label == "cell phone"

            if is_phone and conf >= PHONE_CONFIDENCE and conf > best:
                found = True
                best = conf

        return {
            "phone_detected": found,
            "confidence": round(best, 3),
        }

    def close(self):
        pass
