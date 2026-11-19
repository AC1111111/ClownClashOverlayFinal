const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = 5500;

const staticServer = http.createServer((req, res) => {
  const urlPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const file = path.join(__dirname, urlPath);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const ext = path.extname(file).toLowerCase();
    const types = {
      ".html": "text/html", ".js": "text/javascript",
      ".json": "application/json", ".css": "text/css",
      ".png": "image/png", ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg", ".gif": "image/gif",
      ".svg": "image/svg+xml", ".webp": "image/webp",
      ".otf": "font/otf"
    };
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server: staticServer });
let last = null;

wss.on("connection", (ws) => {
  if (last) ws.send(JSON.stringify({ type: "update", payload: last }));
  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === "update") {
        last = msg.payload;
        for (const c of wss.clients) {
          if (c !== ws && c.readyState === 1) c.send(JSON.stringify(msg));
        }
      }
    } catch (e) { console.warn("Bad message:", e.message); }
  });
});

staticServer.listen(PORT, () => {
  console.log("Overlay:  http://localhost:" + PORT + "/index.html");
  console.log("Control:  http://localhost:" + PORT + "/ScoreboardInput.html");
});