import json
import threading
import time

try:
    import serial
except ImportError:
    serial = None

from config import SERIAL_ENABLED, SERIAL_PORT, BAUD_RATE


class SerialSender:
    """
    USB serial bridge between TN02 Python and TN02 ESP32.

    ESP32 -> PC:
      JSON lines containing speed/GPS/MPU/accident fields.

    PC -> ESP32:
      JSON lines containing driver-monitoring status.
    """

    def __init__(self):
        self.ser = None
        self.latest = {}
        self.lock = threading.Lock()
        self.running = True

        if SERIAL_ENABLED and serial is not None:
            try:
                self.ser = serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=0.05)
                time.sleep(2)
                self.thread = threading.Thread(target=self._reader, daemon=True)
                self.thread.start()
                print(f"TN02 serial connected: {SERIAL_PORT}")
            except Exception as e:
                print(f"Serial not connected ({SERIAL_PORT}): {e}")
                print("Camera AI will continue without hardware data.")
        else:
            self.thread = None

    def _reader(self):
        while self.running and self.ser:
            try:
                line = self.ser.readline().decode("utf-8", errors="ignore").strip()
                if not line:
                    continue
                data = json.loads(line)
                if isinstance(data, dict):
                    with self.lock:
                        self.latest.update(data)
            except Exception:
                pass

    def get_latest(self):
        with self.lock:
            return dict(self.latest)

    def send(self, data):
        if not self.ser:
            return
        try:
            payload = json.dumps(data, separators=(",", ":")) + "\n"
            self.ser.write(payload.encode("utf-8"))
        except Exception:
            pass

    def close(self):
        self.running = False
        if self.ser:
            self.ser.close()
