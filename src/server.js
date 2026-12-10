import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import QRCode from "qrcode";
import { Server } from "socket.io";
import {
  addPlayer,
  advance,
  configure,
  endShow,
  makeCode,
  newRoom,
  normalizeCode,
  pause,
  removePlayer,
  resetShow,
  resume,
  skip,
  startGame,
  submitAnswer,
  tick,
  toView,
} from "./game.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");

export async function createApp(options = {}) {
  const rooms = new Map();
  const hits = new Map();
  const dataFile = options.dataFile || null;
  if (dataFile) loadRooms(rooms, dataFile);

  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "300kb" }));
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    if (req.path === "/" || req.path.endsWith(".js") || req.path.endsWith(".css") || req.path.endsWith(".html")) {
      res.setHeader("Cache-Control", "no-store");
    }
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/bank", (_req, res) => {
    const sample = newRoom("sample");
    res.json({
      questions: sample.questions,
      settings: sample.settings,
    });
  });

  app.post("/api/rooms", (req, res) => {
    if (!allow(hits, ip(req), 20)) {
      return res.status(429).json({ error: "Too many new rooms from this network. Wait a minute and try again." });
    }
    if (rooms.size > 300) {
      return res.status(503).json({ error: "The show is hosting a lot of rooms. Try again shortly." });
    }
    const code = makeCode(rooms);
    const room = newRoom(code);
    rooms.set(code, room);
    saveSoon();
    res.json({ code, hostToken: room.hostToken });
  });

  app.get("/api/rooms/:code", (req, res) => {
    const room = rooms.get(normalizeCode(req.params.code));
    if (!room) return res.status(404).json({ exists: false });
    res.json({ exists: true, code: room.code, phase: room.phase, players: room.players.length });
  });

  app.post("/api/rooms/:code/join", (req, res) => {
    if (!allow(hits, `${ip(req)}:join`, 40)) {
      return res.status(429).json({ error: "Too many join attempts. Wait a minute and try again." });
    }
    const room = rooms.get(normalizeCode(req.params.code));
    if (!room) return res.status(404).json({ error: "No room with that code. Check the spelling with the host." });
    const result = addPlayer(room, req.body || {});
    if (!result.ok) return res.status(400).json({ error: result.error });
    saveSoon();
    res.json({
      code: room.code,
      playerToken: result.player.token,
      playerId: result.player.id,
      name: result.player.name,
    });
    push(room);
  });

  app.get("/rooms/:code/qr.svg", async (req, res) => {
    const room = rooms.get(normalizeCode(req.params.code));
    if (!room) return res.status(404).type("text/plain").send("No such room");
    const proto = req.get("x-forwarded-proto") || req.protocol;
    const host = req.get("x-forwarded-host") || req.get("host");
    const url = `${proto}://${host}/join/${room.code}`;
    const svg = await QRCode.toString(url, {
      type: "svg",
      margin: 1,
      color: { dark: "#024069", light: "#f7f4ee" },
    });
    res.type("image/svg+xml").send(svg);
  });

  app.use(express.static(publicDir, { index: "index.html" }));
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    if (req.path.startsWith("/api") || req.path.startsWith("/socket.io")) return next();
    if (path.extname(req.path)) return next();
    res.sendFile(path.join(publicDir, "index.html"));
  });

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: false },
    maxHttpBufferSize: 1e6,
  });

  function push(room) {
    room.touchedAt = Date.now();
    const sockets = io.sockets.adapter.rooms.get(room.code);
    if (!sockets) return;
    const now = Date.now();
    for (const id of sockets) {
      const socket = io.sockets.sockets.get(id);
      const auth = socket?.data?.auth;
      if (!auth || auth.code !== room.code) continue;
      const viewer = auth.role === "host" ? { role: "host" } : { role: "player", id: auth.playerId };
      socket.emit("state", toView(room, viewer, now));
    }
    saveSoon();
  }

  function hostGuard(socket, payload, ack) {
    if (typeof payload === "function") {
      ack = payload;
      payload = {};
    }
    const auth = socket.data.auth;
    if (!auth || auth.role !== "host") {
      ack?.({ ok: false, error: "This screen does not have the host controls." });
      return null;
    }
    const room = rooms.get(auth.code);
    if (!room) {
      ack?.({ ok: false, error: "That room has closed." });
      return null;
    }
    return { room, payload: payload || {}, ack };
  }

  function onHost(event, handler) {
    io.on("connection", (socket) => {
      socket.on(event, (payload, ack) => {
        try {
          const ctx = hostGuard(socket, payload, ack);
          if (!ctx) return;
          const result = handler(ctx.room, ctx.payload) || { ok: true };
          if (result.ok) push(ctx.room);
          ctx.ack?.(result);
        } catch (error) {
          console.error(error);
          const respond = typeof payload === "function" ? payload : ack;
          respond?.({ ok: false, error: "Something went wrong on the show." });
        }
      });
    });
  }

  // Register connection-scoped handlers once, not once per helper call.
  io.on("connection", (socket) => {
    socket.on("hello", (payload = {}) => {
      const code = normalizeCode(payload.code);
      const room = rooms.get(code);
      if (!room) {
        socket.emit("problem", { message: "That room does not exist. Check the code with the host." });
        return;
      }
      if (payload.role === "host") {
        if (payload.token !== room.hostToken) {
          socket.emit("problem", { message: "Open the host screen from the computer that started the room." });
          return;
        }
        socket.data.auth = { role: "host", code };
        socket.join(code);
        push(room);
        return;
      }
      const player = room.players.find((item) => item.token === payload.token);
      if (!player) {
        socket.emit("problem", { message: "Join the room from the link, then come back to this screen." });
        return;
      }
      player.connected = true;
      player.socketId = socket.id;
      socket.data.auth = { role: "player", code, playerId: player.id };
      socket.join(code);
      push(room);
    });

    socket.on("answer", (payload, ack) => {
      try {
        if (typeof payload === "function") {
          ack = payload;
          payload = {};
        }
        const auth = socket.data.auth;
        if (!auth || auth.role !== "player") {
          ack?.({ ok: false, error: "Join the room to answer." });
          return;
        }
        const room = rooms.get(auth.code);
        if (!room) {
          ack?.({ ok: false, error: "That room has closed." });
          return;
        }
        const result = submitAnswer(room, auth.playerId, payload?.choice, Date.now());
        if (result.ok) push(room);
        ack?.(result);
      } catch (error) {
        console.error(error);
        ack?.({ ok: false, error: "Something went wrong on the show." });
      }
    });

    socket.on("disconnect", () => {
      const auth = socket.data.auth;
      if (!auth || auth.role !== "player") return;
      const room = rooms.get(auth.code);
      const player = room?.players.find((item) => item.id === auth.playerId);
      if (!player || player.socketId !== socket.id) return;
      player.connected = false;
      player.socketId = null;
      push(room);
    });
  });

  onHost("configure", (room, payload) => configure(room, payload));
  onHost("start", (room) => startGame(room, Date.now()));
  onHost("advance", (room) => advance(room, Date.now()));
  onHost("pause", (room) => pause(room, Date.now()));
  onHost("resume", (room) => resume(room, Date.now()));
  onHost("skip", (room) => skip(room, Date.now()));
  onHost("end", (room) => endShow(room, Date.now()));
  onHost("reset", (room) => resetShow(room));
  onHost("remove", (room, payload) => removePlayer(room, payload.playerId));

  const timer = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (tick(room, now)) push(room);
    }
    for (const [code, room] of rooms) {
      if (room.phase === "finale" && room.endedAt && now - room.endedAt > 3 * 60 * 60 * 1000) rooms.delete(code);
      else if (now - room.touchedAt > 8 * 60 * 60 * 1000) rooms.delete(code);
    }
  }, 200);
  timer.unref?.();

  let saveTimer = null;
  function saveSoon() {
    if (!dataFile) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => writeRooms(rooms, dataFile), 400);
    saveTimer.unref?.();
  }

  async function close() {
    clearInterval(timer);
    clearTimeout(saveTimer);
    if (dataFile) writeRooms(rooms, dataFile);
    await new Promise((resolve) => io.close(resolve));
    if (server.listening) await new Promise((resolve) => server.close(resolve));
  }

  return { app, server, io, rooms, push, close };
}

function allow(hits, key, max) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((stamp) => now - stamp < 60_000);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

function ip(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function loadRooms(rooms, dataFile) {
  try {
    if (!fs.existsSync(dataFile)) return;
    const parsed = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    const list = Array.isArray(parsed?.rooms) ? parsed.rooms : [];
    for (const room of list) {
      if (!room?.code || !room.hostToken) continue;
      room.players = (room.players || []).map((player) => ({ ...player, connected: false, socketId: null }));
      rooms.set(room.code, room);
    }
  } catch (error) {
    console.error("Could not read saved rooms", error.message);
  }
}

function writeRooms(rooms, dataFile) {
  try {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const payload = {
      savedAt: Date.now(),
      rooms: [...rooms.values()].map((room) => ({
        ...room,
        players: room.players.map((player) => ({ ...player, connected: false, socketId: null })),
      })),
    };
    const tmp = `${dataFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload));
    fs.renameSync(tmp, dataFile);
  } catch (error) {
    console.error("Could not save rooms", error.message);
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  const { server } = await createApp({ dataFile: path.join(root, "data", "rooms.json") });
  server.listen(port, "0.0.0.0", () => {
    console.log(`The Daily Recon is on http://localhost:${port}`);
  });
}
