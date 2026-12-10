BATTLE ZONE: SURVIVAL — MULTIPLAYER SERVER

REQUIREMENTS
- Node.js 18 or newer
- Hosting that supports long-lived WebSocket connections (Socket.IO)

RUN LOCALLY
1. Extract this ZIP.
2. Open a terminal in the extracted folder.
3. Run: npm install
4. Run: npm start
5. Open http://localhost:3000 in a browser.
6. For another device on the same Wi-Fi, open http://YOUR-COMPUTER-IP:3000.

DEPLOY FOR INTERNET MULTIPLAYER
1. Deploy this entire folder to a Node.js host that supports WebSockets.
2. Set the host's start command to: npm start
3. Use the public HTTPS URL assigned by the host in the Android project's
   MainActivity.java (GAME_SERVER_URL).
4. Make sure the host forwards the assigned PORT environment variable.

SERVER NOTES
- One shared arena, capped at 50 connected players.
- This is a starter prototype, not a production-ready authoritative game server.
- It does not yet include full matchmaking, persistent accounts, robust anti-cheat,
  production scaling, or complete squad/win-condition systems.
- Do not expose it publicly without further security review and load testing.
