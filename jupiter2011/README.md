# JUPITER 2011

## 1. Build the Android APK (no Android Studio needed)
1. Create a GitHub repo and push this whole folder to it.
2. Open the repo -> **Actions** -> "Build Android APK" (it also runs on every push).
3. When it finishes, download the `jupiter-2011-apk` artifact -> `app-debug.apk`.
4. Copy it to your phone and install (allow "install unknown apps").

Or build locally: install Node 20, JDK 17, Android SDK, then
`npm install && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug`
(copy three.min.js into www/ first if you want it offline).

## 2. Cross-platform multiplayer
Run the relay server on any machine reachable by all players (PC, VPS, Raspberry Pi, Render/Fly/Railway...):

    node server/server.js 8080

* Phone app: in the lobby type the server address, e.g. `ws://192.168.1.20:8080` (same Wi-Fi) or `wss://yourdomain` (internet), then Create/Join a room.
* PC / iOS / any browser: open `http://<server>:8080` — the game is served and the server address is auto-filled.
* Everyone uses the same room code. Up to 8 per room. For internet play put the server behind HTTPS (wss://).

## Controls
Touch: left joystick move, drag the screen to look, USE (E) opens lockers/consoles, FIRE, RUN.
Keyboard: WASD, Shift, mouse drag/arrows, E, F/Space.
