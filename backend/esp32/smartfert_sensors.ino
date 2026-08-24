/*
 * SmartFert ESP32 sketch (Arduino)
 * DHT + capacitive moisture + optional pH → POST /api/sensors/readings
 * Later: add HTTP server endpoint /dispense for servo control.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
// #include <DHT.h>

const char* WIFI_SSID = "YOUR_WIFI";
const char* WIFI_PASS = "YOUR_PASSWORD";
const char* API_BASE = "http://192.168.1.6:8000";
const char* DEVICE_ID = "esp32-001";

// DHT dht(4, DHT22);

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) return;

  float temperature = 29.5; // replace with dht.readTemperature()
  float humidity = 72.0;    // replace with dht.readHumidity()
  float soilMoisture = 54.0; // map analogRead to 0-100 after calibration
  // Send null for ph while sensor is unavailable — do NOT invent a value.
  bool phAvailable = false;
  float ph = 0;

  HTTPClient http;
  http.begin(String(API_BASE) + "/api/sensors/readings");
  http.addHeader("Content-Type", "application/json");

  String body = "{";
  body += "\"device_id\":\"" + String(DEVICE_ID) + "\",";
  body += "\"temperature\":" + String(temperature, 2) + ",";
  body += "\"humidity\":" + String(humidity, 2) + ",";
  body += "\"soil_moisture\":" + String(soilMoisture, 2) + ",";
  if (phAvailable) {
    body += "\"ph\":" + String(ph, 2);
  } else {
    body += "\"ph\":null";
  }
  body += "}";

  int code = http.POST(body);
  Serial.printf("POST status: %d\n", code);
  http.end();

  delay(5000);
}
