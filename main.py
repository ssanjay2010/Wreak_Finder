"""
TN02 Intelligent Vehicle System
Camera AI + ESP32 serial integration.

Run:
    python main.py

Press ESC to quit.
"""

import json
import time
import cv2

from config import CAMERA_INDEX, FRAME_WIDTH, FRAME_HEIGHT
from modules.camera import Camera
from modules.yolo_detector import YOLODetector
from modules.eye_detector import EyeDetector
from modules.attention import AttentionDetector
from modules.phone_detector import PhoneDetector
from modules.driver_status import DriverStatus
from modules.serial_sender import SerialSender
from modules.ui import UI


def main():
    camera = Camera(CAMERA_INDEX, FRAME_WIDTH, FRAME_HEIGHT)

    # General YOLO person detector
    yolo = YOLODetector()

    # MediaPipe/OpenCV face landmark based driver monitoring
    eye_detector = EyeDetector()
    attention_detector = AttentionDetector()

    # Phone detector. Uses custom model if available; otherwise YOLO COCO.
    phone_detector = PhoneDetector()

    status_engine = DriverStatus()
    uart = SerialSender()

    last_status_time = 0.0
    latest_vehicle = {
        "speed": 0.0,
        "speed_limit": 60,
        "speed_zone": "CITY",
        "latitude": None,
        "longitude": None,
        "accel": 0.0,
        "jerk": 0.0,
        "accident": False,
    }

    try:
        while True:
            ret, frame = camera.read()
            if not ret:
                print("Camera frame could not be read.")
                break

            # 1. Detect person/driver
            display, driver_present, person_box = yolo.detect(frame)

            # 2. Driver face/eyes
            eyes = eye_detector.detect(frame, person_box)

            # 3. Attention/head pose
            attention = attention_detector.detect(frame, person_box)

            # 4. Phone use
            phone = phone_detector.detect(frame, person_box)

            # 5. Fuse driver state
            status = status_engine.get_status(
                driver=driver_present,
                phone=phone["phone_detected"],
                eyes=eyes["state"],
                attention=attention["state"],
            )

            # Attach detailed values
            status.update({
                "EyeEAR": eyes["ear"],
                "Drowsiness": eyes["drowsiness"],
                "Attention": attention["state"],
                "HeadYaw": attention["yaw"],
                "HeadPitch": attention["pitch"],
                "Phone": phone["phone_detected"],
                "PhoneConfidence": phone["confidence"],
            })

            # 6. Add hardware data received over USB serial
            vehicle = uart.get_latest()
            if vehicle:
                latest_vehicle.update(vehicle)

            status["Speed"] = latest_vehicle["speed"]
            status["SpeedLimit"] = latest_vehicle["speed_limit"]
            status["SpeedZone"] = latest_vehicle["speed_zone"]
            status["Overspeeding"] = (
                status["Speed"] > status["SpeedLimit"]
                if status["SpeedLimit"] is not None else False
            )
            status["Latitude"] = latest_vehicle["latitude"]
            status["Longitude"] = latest_vehicle["longitude"]
            status["Acceleration"] = latest_vehicle["accel"]
            status["Jerk"] = latest_vehicle["jerk"]
            status["Accident"] = latest_vehicle["accident"]

            # 7. Send compact driver packet back to ESP32
            now = time.time()
            if now - last_status_time >= 0.2:
                uart.send({
                    "vehicle_id": "TN02",
                    "driver": driver_present,
                    "drowsiness": status["Drowsiness"],
                    "attention": status["Attention"],
                    "phone": status["Phone"],
                    "eyes": status["Eyes"],
                    "overspeeding": status["Overspeeding"],
                    "status": status["Status"],
                })
                last_status_time = now

            display = UI.draw(display, status)
            cv2.imshow("TN02 - Driver Monitoring", display)

            if cv2.waitKey(1) & 0xFF == 27:
                break

    finally:
        camera.release()
        eye_detector.close()
        attention_detector.close()
        phone_detector.close()
        uart.close()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
