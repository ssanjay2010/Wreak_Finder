/*
  TN02 Hardware Node - RECTIFIED ACCIDENT DETECTION + HIT & RUN
  -------------------------------------------------------------
  ESP32 + MPU6050 + OLED + GPS + potentiometer + button + LED + buzzer

  IMPORTANT:
  - The old single jerk threshold has been removed as the accident decision.
  - guardian_model.cpp is now used.
  - One noisy ACCIDENT prediction is NOT enough.
  - ACCIDENT must be confirmed by multiple consecutive model predictions.
  - A strong physical impact can also support the decision.
  - Button cancels a detected accident.
  - Hit-and-Run is simulated by small GPS coordinate changes after accident.
*/

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <TinyGPSPlus.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>
#include <esp_now.h>
#include <WiFi.h>
#include <esp_wifi.h>
#include <math.h>

#include "guardian_model.h"

// ---------- Pins ----------
#define SDA_PIN       21
#define SCL_PIN       22
#define GPS_RX_PIN    16
#define GPS_TX_PIN    17
#define SPEED_PIN     34
#define BUTTON_PIN    27
#define LED_PIN       25
#define BUZZER_PIN    26

// ---------- OLED ----------
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_ADDR 0x3C

Adafruit_SSD1306 display(
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  &Wire,
  -1
);

// ---------- MPU6050 ----------
const uint8_t MPU_ADDR = 0x68;

// ---------- GPS ----------
TinyGPSPlus gps;
HardwareSerial GPSSerial(2);

// ---------- Speed configuration ----------
const float CITY_LIMIT = 60.0;
const float OUTER_CITY_LIMIT = 120.0;
const float MAX_SIMULATED_SPEED = 120.0;
bool cityMode = true;

// ---------- Accident confirmation ----------
const int ACCIDENT_CONFIRM_COUNT = 3;
const unsigned long ACCIDENT_CONFIRM_WINDOW_MS = 500;
const unsigned long ACCIDENT_COOLDOWN_MS = 3000;

// Strong impact support threshold.
// This is NOT used alone to declare an accident.
const float IMPACT_ACCEL_THRESHOLD = 2.8;
const float IMPACT_GYRO_THRESHOLD = 250.0;

// ---------- Runtime ----------
float speedKmh = 0.0;
float accelMagnitude = 1.0;
float previousAccel = 1.0;
float jerk = 0.0;
float gyroMagnitude = 0.0;
float roll = 0.0;
float pitch = 0.0;

bool accidentFlag = false;
bool driverPresent = false;
bool phoneDetected = false;

String drowsiness = "UNKNOWN";
String attention = "UNKNOWN";
String driverStatus = "UNKNOWN";
String modelState = "NORMAL";

int accidentConfirmCount = 0;
unsigned long firstAccidentPredictionMs = 0;
unsigned long lastAccidentMs = 0;

unsigned long lastSensorMs = 0;
unsigned long lastTxMs = 0;
unsigned long lastDisplayMs = 0;

// =======================================================
// HIT & RUN SIMULATION
// =======================================================

bool hitAndRunFlag = false;

double accidentLatitude = 0.0;
double accidentLongitude = 0.0;

double simulatedLatitude = 0.0;
double simulatedLongitude = 0.0;

unsigned long accidentDetectedTime = 0;
unsigned long lastHitRunUpdate = 0;

// Wait after accident before simulating movement.
const unsigned long HIT_RUN_START_DELAY = 10000;

// Distance after which hit-and-run is declared.
const double HIT_RUN_DISTANCE = 20.0;

// Very small coordinate movement.
// Approximately a few tenths of a metre per update.
const double SIMULATED_LAT_STEP = 0.000005;
const double SIMULATED_LON_STEP = 0.000005;

// =======================================================
// ESP-NOW Receiver
// =======================================================

uint8_t ESP32_2_MAC[] = {
  0x3C, 0x8A, 0x1F, 0xB0, 0x40, 0xA8
};

uint8_t ESP8266_MAC[] = {
  0xC4, 0xD8, 0xD5, 0x39, 0xE4, 0xA6
};

void sendAccidentToVehicleC() {

  String message =
    "ACCIDENT|TN02|" +
    String(accidentLatitude, 6) + "|" +
    String(accidentLongitude, 6) + "|HIGH";

  esp_err_t result = esp_now_send(
    ESP8266_MAC,
    (uint8_t *)message.c_str(),
    message.length()
  );

  Serial.print("ACCIDENT TO C: ");

  if (result == ESP_OK)
    Serial.println("SENT");
  else
    Serial.println("FAILED");
}

String receivedMessage = "";
String receivedFrom = "";
bool espNowMessageReceived = false;
unsigned long lastEspNowMs = 0;

// ---------- MPU raw ----------
int16_t ax, ay, az, gx, gy, gz;


// -------------------------------------------------------
// ESP-NOW RECEIVE CALLBACK
// -------------------------------------------------------

void onDataRecv(
  const esp_now_recv_info_t *info,
  const uint8_t *data,
  int len
) {

  bool allowed = false;

  // Check ESP32 #2
  if (memcmp(
        info->src_addr,
        ESP32_2_MAC,
        6
      ) == 0) {

    allowed = true;
    receivedFrom = "ESP32 #2";
  }

  // Check ESP8266
  else if (memcmp(
             info->src_addr,
             ESP8266_MAC,
             6
           ) == 0) {

    allowed = true;
    receivedFrom = "ESP8266";
  }

  // Ignore unknown senders
  if (!allowed) {
    return;
  }

  receivedMessage = "";

  for (int i = 0; i < len; i++) {
    receivedMessage += (char)data[i];
  }

  espNowMessageReceived = true;
  lastEspNowMs = millis();

  Serial.print("ESP-NOW FROM ");
  Serial.print(receivedFrom);
  Serial.print(": ");
  Serial.println(receivedMessage);
}


// -------------------------------------------------------
// SETUP
// -------------------------------------------------------

void setup() {

  Serial.begin(115200);

  pinMode(SPEED_PIN, INPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  digitalWrite(LED_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  Wire.begin(SDA_PIN, SCL_PIN);

  // Wake MPU6050
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission(true);

  // OLED
  if (display.begin(
        SSD1306_SWITCHCAPVCC,
        OLED_ADDR
      )) {

    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(0, 0);

    display.println("TN02 Hardware");
    display.println("Accident model");
    display.println("Starting...");

    display.display();
  }

  GPSSerial.begin(
    9600,
    SERIAL_8N1,
    GPS_RX_PIN,
    GPS_TX_PIN
  );

  WiFi.mode(WIFI_STA);
 esp_wifi_set_channel(1, WIFI_SECOND_CHAN_NONE);
  if (esp_now_init() == ESP_OK) {

  esp_now_register_recv_cb(
    onDataRecv
  );

  esp_now_peer_info_t peerInfo = {};
  memcpy(peerInfo.peer_addr, ESP8266_MAC, 6);
  peerInfo.channel = 0;
  peerInfo.encrypt = false;

  if (esp_now_add_peer(&peerInfo) == ESP_OK) {
    Serial.println("Vehicle C peer added");
  } else {
    Serial.println("Vehicle C peer failed");
  }

  Serial.println(
    "ESP-NOW Receiver Ready"
  );
}

  Serial.println(
    "{\"vehicle_id\":\"TN02\",\"boot\":true}"
  );
}


// -------------------------------------------------------
// READ MPU
// -------------------------------------------------------

void readMPU() {

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  Wire.endTransmission(false);

  Wire.requestFrom(
    MPU_ADDR,
    (uint8_t)14,
    true
  );

  if (Wire.available() >= 14) {

    ax = (Wire.read() << 8) | Wire.read();
    ay = (Wire.read() << 8) | Wire.read();
    az = (Wire.read() << 8) | Wire.read();

    Wire.read();
    Wire.read(); // temperature

    gx = (Wire.read() << 8) | Wire.read();
    gy = (Wire.read() << 8) | Wire.read();
    gz = (Wire.read() << 8) | Wire.read();

    float axg = ax / 16384.0f;
    float ayg = ay / 16384.0f;
    float azg = az / 16384.0f;

    // Acceleration magnitude in g.
    accelMagnitude = sqrt(
      axg * axg +
      ayg * ayg +
      azg * azg
    );

    // Gyroscope magnitude in deg/s.
    float gxDps = gx / 131.0f;
    float gyDps = gy / 131.0f;
    float gzDps = gz / 131.0f;

    gyroMagnitude = sqrt(
      gxDps * gxDps +
      gyDps * gyDps +
      gzDps * gzDps
    );

    // Approximate orientation from accelerometer.
    roll =
      atan2(ayg, azg) *
      180.0f / PI;

    pitch =
      atan2(
        -axg,
        sqrt(
          ayg * ayg +
          azg * azg
        )
      ) *
      180.0f / PI;

    // Jerk is kept for reporting only.
    unsigned long now = millis();

    if (lastSensorMs != 0) {

      float dt =
        (now - lastSensorMs) / 1000.0f;

      if (dt < 0.01f)
        dt = 0.01f;

      if (dt > 0.2f)
        dt = 0.2f;

      jerk =
        fabs(
          (accelMagnitude - previousAccel) / dt
        );
    }

    previousAccel = accelMagnitude;
    lastSensorMs = now;
  }
}


// -------------------------------------------------------
// READ GPS
// -------------------------------------------------------

void readGPS() {

  if (GPSSerial.available()) {

    while (GPSSerial.available()) {

      gps.encode(
        GPSSerial.read()
      );
    }

  } else {

    // Fallback location when GPS
    // data is not available.
    //
    // Latitude : 11.4986
    // Longitude: 77.2745
  }
}


// -------------------------------------------------------
// READ SPEED
// -------------------------------------------------------

void readSpeed() {

  int raw = analogRead(SPEED_PIN);

  speedKmh =
    (raw / 4095.0f) *
    MAX_SIMULATED_SPEED;
}


// -------------------------------------------------------
// SPEED LIMIT
// -------------------------------------------------------

float currentSpeedLimit() {

  return cityMode
    ? CITY_LIMIT
    : OUTER_CITY_LIMIT;
}


// -------------------------------------------------------
// WARNING OUTPUTS
// -------------------------------------------------------

void updateWarningOutputs() {

  bool danger =
    phoneDetected ||
    drowsiness == "HIGH" ||
    attention == "DISTRACTED" ||
    speedKmh > currentSpeedLimit() ||
    accidentFlag ||
    hitAndRunFlag;

  digitalWrite(
    LED_PIN,
    danger ? HIGH : LOW
  );

  digitalWrite(
    BUZZER_PIN,
    (
      drowsiness == "HIGH" ||
      accidentFlag ||
      hitAndRunFlag
    )
    ? HIGH
    : LOW
  );
}


// -------------------------------------------------------
// DISTANCE BETWEEN TWO GPS POINTS
// -------------------------------------------------------

double calculateDistanceMeters(
  double lat1,
  double lon1,
  double lat2,
  double lon2
) {

  const double EARTH_RADIUS = 6371000.0;

  double dLat =
    (lat2 - lat1) *
    PI / 180.0;

  double dLon =
    (lon2 - lon1) *
    PI / 180.0;

  double a =
    sin(dLat / 2.0) *
    sin(dLat / 2.0) +

    cos(lat1 * PI / 180.0) *
    cos(lat2 * PI / 180.0) *

    sin(dLon / 2.0) *
    sin(dLon / 2.0);

  double c =
    2.0 *
    atan2(
      sqrt(a),
      sqrt(1.0 - a)
    );

  return EARTH_RADIUS * c;
}


// -------------------------------------------------------
// START HIT & RUN MONITORING
// -------------------------------------------------------

void startHitAndRunMonitoring() {

  // Prevent restarting.
  if (accidentDetectedTime != 0)
    return;

  // Use real GPS if available.
  if (gps.location.isValid()) {

    accidentLatitude =
      gps.location.lat();

    accidentLongitude =
      gps.location.lng();

  } else {

    // Same fallback location
    // already used by your system.
    accidentLatitude =
      11.4986;

    accidentLongitude =
      77.2745;
  }

  simulatedLatitude =
    accidentLatitude;

  simulatedLongitude =
    accidentLongitude;

  accidentDetectedTime =
    millis();

  lastHitRunUpdate =
    millis();

  hitAndRunFlag = false;

  Serial.println();
  Serial.println(
    "================================"
  );

  Serial.println(
    "HIT & RUN MONITORING STARTED"
  );

  Serial.print(
    "Accident Latitude: "
  );

  Serial.println(
    accidentLatitude,
    6
  );

  Serial.print(
    "Accident Longitude: "
  );

  Serial.println(
    accidentLongitude,
    6
  );

  Serial.println(
    "Vehicle will remain stationary"
  );

  Serial.println(
    "for 3 seconds."
  );

  Serial.println(
    "================================"
  );
}


// -------------------------------------------------------
// CHECK HIT & RUN
// -------------------------------------------------------

void checkHitAndRun() {

  // Nothing to do until accident occurs.
  if (!accidentFlag)
    return;

  // Start monitoring once.
  if (accidentDetectedTime == 0) {

    startHitAndRunMonitoring();
    return;
  }

  // Already detected.
  if (hitAndRunFlag)
    return;

  unsigned long now = millis();

  // Wait 10 seconds after accident.
  if (
    now - accidentDetectedTime <
    HIT_RUN_START_DELAY
  ) {
    return;
  }

  // Change coordinates every second.
  if (
    now - lastHitRunUpdate >= 1000
  ) {

    lastHitRunUpdate = now;

    // Tiny simulated movement.
    simulatedLatitude +=
      SIMULATED_LAT_STEP;

    simulatedLongitude +=
      SIMULATED_LON_STEP;

    double distance =
      calculateDistanceMeters(
        accidentLatitude,
        accidentLongitude,
        simulatedLatitude,
        simulatedLongitude
      );

    Serial.println();
    Serial.println(
      "---- HIT & RUN SIMULATION ----"
    );

    Serial.print(
      "Current Latitude : "
    );

    Serial.println(
      simulatedLatitude,
      6
    );

    Serial.print(
      "Current Longitude: "
    );

    Serial.println(
      simulatedLongitude,
      6
    );

    Serial.print(
      "Distance from accident: "
    );

    Serial.print(
      distance,
      2
    );

    Serial.println(" m");

    // Declare hit-and-run after
    // vehicle moves sufficiently away.
    if (
      distance >= HIT_RUN_DISTANCE
    ) {

      hitAndRunFlag = true;

      Serial.println();
      Serial.println(
        "!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
      );

      Serial.println(
        "HIT & RUN SUSPECTED"
      );

      Serial.println(
        "Vehicle left accident scene"
      );

      Serial.println(
        "!!!!!!!!!!!!!!!!!!!!!!!!!!!!"
      );
    }
  }
}


// -------------------------------------------------------
// OLED
// -------------------------------------------------------

void updateOLED() {

  if (
    millis() - lastDisplayMs < 500
  )
    return;

  lastDisplayMs = millis();

  display.clearDisplay();
  display.setCursor(0, 0);

  // Show received ESP-NOW message.
  if (
    espNowMessageReceived &&
    millis() - lastEspNowMs < 5000
  ) {

    display.println(
      "ESP-NOW"
    );

    display.print(
      "FROM: "
    );

    display.println(
      receivedFrom
    );

    display.println();

    display.println(
      receivedMessage
    );

    display.display();

    return;
  }

  // Hit-and-run screen.
  if (hitAndRunFlag) {

    double distance =
      calculateDistanceMeters(
        accidentLatitude,
        accidentLongitude,
        simulatedLatitude,
        simulatedLongitude
      );

    display.println(
      "!!! HIT & RUN !!!"
    );

    display.println();

    display.println(
      "Vehicle left scene"
    );

    display.print(
      "DIST:"
    );

    display.print(
      distance,
      1
    );

    display.println(
      " m"
    );

    display.println();

    display.println(
      "ALERT FIREBASE"
    );

    display.display();

    return;
  }

  // Hit-and-run monitoring screen.
  if (
    accidentFlag &&
    accidentDetectedTime != 0
  ) {

    double distance =
      calculateDistanceMeters(
        accidentLatitude,
        accidentLongitude,
        simulatedLatitude,
        simulatedLongitude
      );

    display.println(
      "ACCIDENT"
    );

    display.println(
      "Monitoring..."
    );

    display.print(
      "DIST:"
    );

    display.print(
      distance,
      1
    );

    display.println(
      " m"
    );

    display.println();

    display.println(
      "HIT-RUN CHECK"
    );

    display.display();

    return;
  }

  // Normal TN02 display.
  display.println(
    "TN02"
  );

  display.print(
    "SPD:"
  );

  display.print(
    speedKmh,
    1
  );

  display.println(
    " km/h"
  );

  display.print(
    "ACC:"
  );

  display.print(
    accelMagnitude,
    2
  );

  display.println(
    " G"
  );

  display.print(
    "GY:"
  );

  display.print(
    gyroMagnitude,
    0
  );

  display.println();

  display.print(
    "MODEL:"
  );

  display.println(
    modelState
  );

  display.print(
    "ACCIDENT:"
  );

  display.println(
    accidentFlag
      ? "YES"
      : "NO"
  );

  display.display();
}


// -------------------------------------------------------
// SEND HARDWARE JSON
// -------------------------------------------------------

void sendHardwareJSON() {

  if (
    millis() - lastTxMs < 100
  )
    return;

  lastTxMs = millis();

  StaticJsonDocument<1024> doc;

  doc["vehicle_id"] =
    "TN02";

  doc["speed"] =
    speedKmh;

  doc["speed_limit"] =
    currentSpeedLimit();

  doc["speed_zone"] =
    cityMode
      ? "CITY"
      : "OUTER_CITY";


  // ---------------------------------------------------
  // LOCATION
  // ---------------------------------------------------

  if (
    accidentFlag &&
    accidentDetectedTime != 0
  ) {

    // During Hit-and-Run simulation,
    // send simulated coordinates.
    doc["latitude"] =
      simulatedLatitude;

    doc["longitude"] =
      simulatedLongitude;

  } else if (
    gps.location.isValid()
  ) {

    doc["latitude"] =
      gps.location.lat();

    doc["longitude"] =
      gps.location.lng();

  } else {

    doc["latitude"] =
      11.4986;

    doc["longitude"] =
      77.2745;
  }


  // ---------------------------------------------------
  // SENSOR DATA
  // ---------------------------------------------------

  doc["accel"] =
    accelMagnitude;

  doc["gyro"] =
    gyroMagnitude;

  doc["roll"] =
    roll;

  doc["pitch"] =
    pitch;

  doc["jerk"] =
    jerk;


  // ---------------------------------------------------
  // ACCIDENT
  // ---------------------------------------------------

  doc["model_state"] =
    modelState;

  doc["accident"] =
    accidentFlag;


  // ---------------------------------------------------
  // HIT & RUN
  // ---------------------------------------------------

  doc["hit_and_run"] =
    hitAndRunFlag;

  doc["accident_latitude"] =
    accidentLatitude;

  doc["accident_longitude"] =
    accidentLongitude;

  if (
    accidentDetectedTime != 0
  ) {

    double distance =
      calculateDistanceMeters(
        accidentLatitude,
        accidentLongitude,
        simulatedLatitude,
        simulatedLongitude
      );

    doc["distance_from_accident"] =
      distance;

  } else {

    doc["distance_from_accident"] =
      0.0;
  }


  // ---------------------------------------------------
  // DRIVER DATA
  // ---------------------------------------------------

  doc["driver"] =
    driverPresent;

  doc["phone"] =
    phoneDetected;

  doc["drowsiness"] =
    drowsiness;

  doc["attention"] =
    attention;

  doc["driver_status"] =
    driverStatus;


  // Send JSON.
  serializeJson(
    doc,
    Serial
  );

  Serial.println();
}


// -------------------------------------------------------
// READ PYTHON JSON
// -------------------------------------------------------

void readPythonJSON() {

  if (!Serial.available())
    return;

  String line =
    Serial.readStringUntil('\n');

  line.trim();

  if (
    line.length() == 0
  )
    return;

  StaticJsonDocument<512> doc;

  DeserializationError err =
    deserializeJson(
      doc,
      line
    );

  if (err)
    return;

  if (
    doc.containsKey("driver")
  )
    driverPresent =
      doc["driver"];

  if (
    doc.containsKey("phone")
  )
    phoneDetected =
      doc["phone"];

  if (
    doc.containsKey("drowsiness")
  )
    drowsiness =
      String(
        (const char*)doc["drowsiness"]
      );

  if (
    doc.containsKey("attention")
  )
    attention =
      String(
        (const char*)doc["attention"]
      );

  if (
    doc.containsKey("status")
  )
    driverStatus =
      String(
        (const char*)doc["status"]
      );
}


// -------------------------------------------------------
// ACCIDENT DETECTION
// -------------------------------------------------------

void checkAccidentModel() {

  // Button always has priority:
  // cancel false alarm.
  if (
    digitalRead(BUTTON_PIN) == LOW
  ) {

    accidentFlag = false;
    hitAndRunFlag = false;

    modelState =
      "NORMAL";

    accidentConfirmCount =
      0;

    firstAccidentPredictionMs =
      0;

    accidentDetectedTime =
      0;

    delay(30);

    return;
  }


  // Keep accident indication
  // for a short cooldown period.
  if (accidentFlag) {

    if (
      millis() - lastAccidentMs <
      ACCIDENT_COOLDOWN_MS
    ) {

      return;
    }
  }


  // Feature array expected by
  // guardian_model.cpp.
  float features[10] = {0};

  features[6] =
    accelMagnitude;

  features[7] =
    gyroMagnitude;

  features[8] =
    roll;

  features[9] =
    pitch;

  int prediction =
    predict(features);


  if (
    prediction == 2
  ) {

    modelState =
      "ACCIDENT";


    // Require repeated accident predictions.
    if (
      firstAccidentPredictionMs == 0 ||
      millis() -
      firstAccidentPredictionMs >
      ACCIDENT_CONFIRM_WINDOW_MS
    ) {

      firstAccidentPredictionMs =
        millis();

      accidentConfirmCount =
        1;

    } else {

      accidentConfirmCount++;
    }


    // Extra physical-impact support.
    bool strongImpact =
      accelMagnitude >=
      IMPACT_ACCEL_THRESHOLD ||

      gyroMagnitude >=
      IMPACT_GYRO_THRESHOLD;


    // Accident is confirmed only
    // after repeated model evidence.
    if (
      accidentConfirmCount >=
      ACCIDENT_CONFIRM_COUNT &&
      strongImpact
    ) {

      // Only initialize once.
      if (!accidentFlag) {

  accidentFlag = true;

  lastAccidentMs =
    millis();

  // Start Hit-and-Run monitoring.
  startHitAndRunMonitoring();

  sendAccidentToVehicleC();
}
    }

  } else {

    accidentConfirmCount =
      0;

    firstAccidentPredictionMs =
      0;

    if (
      prediction == 1
    )
      modelState =
        "WARNING";

    else
      modelState =
        "NORMAL";
  }
}


// -------------------------------------------------------
// LOOP
// -------------------------------------------------------

void loop() {

  readGPS();

  readSpeed();

  readMPU();

  readPythonJSON();

  checkAccidentModel();

  checkHitAndRun();

  updateWarningOutputs();

  updateOLED();

  sendHardwareJSON();

  delay(5);
}