"""
TN02 configuration.
Change values here rather than scattering thresholds through the code.
"""

# Vehicle identity
VEHICLE_ID = "TN02"

# Camera
CAMERA_INDEX = 0
FRAME_WIDTH = 1280
FRAME_HEIGHT = 720

# Speed limits
CITY_SPEED_LIMIT = 60.0
OUTER_CITY_SPEED_LIMIT = 120.0
DEFAULT_SPEED_ZONE = "CITY"

# Drowsiness
EAR_THRESHOLD = 0.23
EAR_CONSEC_FRAMES = 20
DROWSINESS_LEVEL_1_FRAMES = 10
DROWSINESS_LEVEL_2_FRAMES = 20

# Attention
YAW_LIMIT = 20.0
PITCH_DOWN_LIMIT = 18.0
PITCH_UP_LIMIT = -18.0

# Phone
PHONE_CONFIDENCE = 0.35

# Serial
SERIAL_ENABLED = True
SERIAL_PORT = "COM5"       # CHANGE to the COM port of TN02 ESP32
BAUD_RATE = 115200

# Models
YOLO_MODEL = "models/yolov8n.pt"
CUSTOM_PHONE_MODEL = "models/phone_detection.pt"

# Dashboard
WINDOW_TITLE = "TN02 - Driver Monitoring"
