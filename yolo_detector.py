from ultralytics import YOLO
import cv2
from config import YOLO_MODEL


class YOLODetector:
    def __init__(self):
        self.model = YOLO(YOLO_MODEL)

    def detect(self, frame):
        results = self.model(frame, verbose=False)[0]

        best_box = None
        best_conf = 0.0

        for box in results.boxes:
            cls = int(box.cls[0])
            conf = float(box.conf[0])
            label = results.names[cls]

            if label == "person" and conf > best_conf:
                best_conf = conf
                best_box = box

        display = frame.copy()
        driver_present = best_box is not None

        if best_box is not None:
            x1, y1, x2, y2 = map(int, best_box.xyxy[0])
            cv2.rectangle(display, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(
                display, f"Driver {best_conf:.2f}",
                (x1, max(20, y1 - 10)),
                cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 255, 0), 2
            )

        return display, driver_present, (
            tuple(map(int, best_box.xyxy[0])) if best_box is not None else None
        )
