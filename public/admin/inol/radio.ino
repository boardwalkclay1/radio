#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <EEPROM.h>

#include "AudioFileSourceICYStream.h"
#include "AudioFileSourceBuffer.h"
#include "AudioGeneratorMP3.h"
#include "AudioOutputI2S.h"

// ======================================
// BOARDWALK SKATE RADIO
// ESP8266 INTERNET RADIO
// ======================================

// Replace with the direct MP3 audio stream.
// This must NOT be the station website URL.
const char* RADIO_URL =
  "http://YOUR-DIRECT-MP3-STREAM-URL";

// Wi-Fi setup access point
const char* SETUP_SSID = "Boardwalk-Radio-Setup";
const char* SETUP_PASS = "Boardwalk2026";

const uint32_t MAGIC = 0xB0A4D001;

struct Settings {
  uint32_t magic;
  char ssid[33];
  char password[65];
};

Settings settings;

ESP8266WebServer server(80);

AudioFileSourceICYStream* stream = nullptr;
AudioFileSourceBuffer* buffer = nullptr;
AudioGeneratorMP3* decoder = nullptr;
AudioOutputI2S* audio = nullptr;

bool setupMode = false;
bool restartPending = false;

unsigned long restartAt = 0;
unsigned long lastAttempt = 0;

// ======================================
// SAVE WI-FI
// ======================================

void loadSettings() {
  EEPROM.get(0, settings);

  if (settings.magic != MAGIC) {
    memset(&settings, 0, sizeof(settings));
    settings.magic = MAGIC;
  }

  settings.ssid[32] = '\0';
  settings.password[64] = '\0';
}

bool saveSettings() {
  EEPROM.put(0, settings);
  return EEPROM.commit();
}

// ======================================
// WIFI CONNECTION
// ======================================

bool connectWiFi() {
  if (strlen(settings.ssid) == 0) {
    return false;
  }

  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);

  WiFi.begin(
    settings.ssid,
    settings.password
  );

  Serial.print("Connecting to ");
  Serial.println(settings.ssid);

  unsigned long started = millis();

  while (WiFi.status() != WL_CONNECTED &&
         millis() - started < 15000) {
    delay(250);
    yield();
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("Wi-Fi connected");
    Serial.println(WiFi.localIP());
    return true;
  }

  Serial.println("Wi-Fi connection failed");
  WiFi.disconnect();
  return false;
}

// ======================================
// WIFI SETUP PAGE
// ======================================

void setupPage() {
  String page = R"HTML(
<!DOCTYPE html>
<html>
<head>
<meta name="viewport"
content="width=device-width,initial-scale=1">
<title>Boardwalk Radio Wi-Fi</title>
</head>
<body>
<h2>Boardwalk Skate Radio</h2>
<h3>Wi-Fi Setup</h3>

<form method="POST" action="/save">
<p>Wi-Fi Name</p>
<input name="ssid" maxlength="32"
required autocomplete="off">

<p>Wi-Fi Password</p>
<input name="password"
type="password"
maxlength="64">

<p><button type="submit">
Connect Radio
</button></p>
</form>
</body>
</html>
)HTML";

  server.send(200, "text/html", page);
}

void saveWiFi() {
  String ssid = server.arg("ssid");
  String password = server.arg("password");

  ssid.trim();

  if (ssid.length() == 0 ||
      ssid.length() > 32 ||
      password.length() > 64 ||
      (password.length() > 0 &&
       password.length() < 8)) {

    server.send(
      400,
      "text/plain",
      "Invalid Wi-Fi settings"
    );
    return;
  }

  Settings previous = settings;

  ssid.toCharArray(
    settings.ssid,
    sizeof(settings.ssid)
  );

  password.toCharArray(
    settings.password,
    sizeof(settings.password)
  );

  if (!saveSettings()) {
    settings = previous;

    server.send(
      500,
      "text/plain",
      "Could not save Wi-Fi"
    );
    return;
  }

  server.send(
    200,
    "text/html",
    "<h2>Wi-Fi Saved</h2>"
    "<p>The radio is restarting.</p>"
  );

  restartPending = true;
  restartAt = millis() + 1500;
}

// ======================================
// START SETUP ACCESS POINT
// ======================================

void startSetupMode() {
  setupMode = true;

  WiFi.mode(WIFI_AP);
  WiFi.softAP(
    SETUP_SSID,
    SETUP_PASS
  );

  server.on("/", HTTP_GET, setupPage);
  server.on("/save", HTTP_POST, saveWiFi);

  server.onNotFound([]() {
    server.sendHeader("Location", "/");
    server.send(302, "text/plain", "");
  });

  server.begin();

  Serial.println("Wi-Fi setup active");
  Serial.print("Network: ");
  Serial.println(SETUP_SSID);

  Serial.print("Address: ");
  Serial.println(WiFi.softAPIP());
}

// ======================================
// AUDIO CLEANUP
// ======================================

void stopRadio() {
  if (decoder != nullptr) {
    if (decoder->isRunning()) {
      decoder->stop();
    }

    delete decoder;
    decoder = nullptr;
  }

  if (buffer != nullptr) {
    delete buffer;
    buffer = nullptr;
  }

  if (stream != nullptr) {
    delete stream;
    stream = nullptr;
  }
}

// ======================================
// START RADIO
// ======================================

void startRadio() {
  stopRadio();

  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  if (strstr(RADIO_URL, "YOUR-DIRECT-") != nullptr) {
    Serial.println("Set RADIO_URL first");
    return;
  }

  Serial.println("Starting Boardwalk Skate Radio");

  stream = new AudioFileSourceICYStream(
    RADIO_URL
  );

  buffer = new AudioFileSourceBuffer(
    stream,
    2048
  );

  if (audio == nullptr) {
    audio = new AudioOutputI2S();
    audio->SetGain(0.65);
  }

  decoder = new AudioGeneratorMP3();

  if (!decoder->begin(buffer, audio)) {
    Serial.println("Audio decoder failed");
    stopRadio();
    return;
  }

  Serial.println("Radio playing");
}

// ======================================
// SETUP
// ======================================

void setup() {
  Serial.begin(115200);
  delay(200);

  EEPROM.begin(256);
  loadSettings();

  if (!connectWiFi()) {
    startSetupMode();
    return;
  }

  startRadio();
}

// ======================================
// LOOP
// ======================================

void loop() {

  if (setupMode) {
    server.handleClient();

    if (restartPending &&
        (long)(millis() - restartAt) >= 0) {
      ESP.restart();
    }

    delay(2);
    return;
  }

  // Recover lost Wi-Fi connection.
  if (WiFi.status() != WL_CONNECTED) {
    stopRadio();

    if (millis() - lastAttempt > 5000) {
      lastAttempt = millis();
      WiFi.reconnect();
    }

    delay(20);
    return;
  }

  // Keep audio playing.
  if (decoder != nullptr &&
      decoder->isRunning()) {

    if (!decoder->loop()) {
      stopRadio();
      lastAttempt = millis();
    }

  } else {

    // Restart radio stream if it stopped.
    if (millis() - lastAttempt > 5000) {
      lastAttempt = millis();
      startRadio();
    }
  }

  delay(1);
}
