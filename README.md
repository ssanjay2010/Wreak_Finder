# Wreck Finder, Team LifeGuard AI

## 1. Theme and problem
Theme 3: Emergency Care that Saves Crash Victims. After a crash, an injured or lone road user may be unable to call for help, which delays the response.

## 2. Solution overview
A vehicle unit detects a crash and sends its location; a camera app warns of drowsiness, distraction and phone use. Users: two-wheeler riders, car occupants, fleet operators.

## 3. How it works
- `TN02_Hardware/`: ESP32 firmware. A decision tree (`guardian_model.cpp`) uses acceleration, gyro, roll and pitch to output NORMAL, WARNING or ACCIDENT. Confirmation: 3 ACCIDENT predictions within 500 ms and at least 2.8 g or 250 deg/s. Then buzzer and `ACCIDENT|TN02|lat|lon|HIGH` over ESP-NOW (channel 1). A button cancels the local alarm.
- `driver_monitoring/`: Python app using YOLOv8n and MediaPipe face landmarks.
- Dashboard: Firebase web dashboard with live vehicle status, map, nearest hospital and police (screenshots in `photos/`, shown with test data). Source in `dashboard/`, with a Node.js API in `backend/`.
- Gateway: ARIES v2 (VEGA RISC-V) with ESP32. Its code is not included in this package.

Wiring (vehicle node): MPU6050 and OLED SDA 21, SCL 22; GPS TX to 16, RX to 17; potentiometer 34; button 27; LED 25 (via 220 ohm); buzzer 26.

## 4. Setup and run
Firmware: Arduino IDE, ESP32 core 3.x; libraries Adafruit GFX, Adafruit SSD1306, TinyGPSPlus, ArduinoJson. Set peer MAC addresses, upload, serial 115200.

App (Windows):

    cd driver_monitoring
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    python main.py

Set SERIAL_PORT in `config.py` to connect the node. The app needs a MediaPipe version that provides `mediapipe.solutions`.

Backend and dashboard:

    cd backend
    npm install
    node server.js

Put your own Firebase `serviceAccountKey.json` in `backend/` (not included). Open `dashboard/index.html` with a local web server.

## 5. Components and data (approximate prices)
| Part (vehicle node) | Rs |
|---|---|
| ESP32 | 400 |
| MPU6050 | 150 |
| NEO-6M GPS | 450 |
| OLED | 250 |
| Button, LED, buzzer, potentiometer, breadboard, wires | 250 |
| Total | 1500 |

Gateway (ARIES v2, ESP32, GPS, OLED, misc): about Rs 2300. No training dataset is included.

## 6. Results and limitations
- Decision tree run on a PC: (1.13 g, 1 deg/s) NORMAL; (1.50 g, 10 deg/s) WARNING; (2.90 g, 260 deg/s) ACCIDENT, with roll and pitch 0.
- Camera app showed DROWSY, PHONE DISTRACTION and DISTRACTED (screenshots and `photos/`).
- Accuracy, alert delay and false alarm rate are not yet measured.
- Limits: accelerometer at +/-2 g; placeholder coordinates without GPS fix; hit-and-run movement simulated; the vehicle sketch itself does not send SMS or write to the cloud; the backend has no SMS or call sending service (the dashboard only displays status flags); cancel does not recall a sent message.

## 7. Demo links
- Demo video: https://drive.google.com/drive/folders/1586qH98B0AVyQr5ojU7N3FzQ1m6ALThl?usp=sharing

## 8. Team
Team LifeGuard AI: Sanjay S, Renitta Infantshia F, Someash T.
