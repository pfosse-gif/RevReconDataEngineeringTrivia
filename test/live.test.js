import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { io } from "socket.io-client";
import { createApp } from "../src/server.js";

async function listen() {
  const handle = await createApp();
  await new Promise((resolve) => handle.server.listen(0, "127.0.0.1", resolve));
  const { port } = handle.server.address();
  return { ...handle, url: `http://127.0.0.1:${port}` };
}

function track(socket) {
  const bag = { state: null, problem: null };
  socket.on("state", (state) => {
    bag.state = state;
  });
  socket.on("problem", (problem) => {
    bag.problem = problem;
  });
  return bag;
}

function until(bag, pred, label) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      if (bag.state && pred(bag.state)) {
        clearInterval(timer);
        resolve(bag.state);
      } else if (Date.now() - start > 8000) {
        clearInterval(timer);
        reject(new Error(`timeout waiting for ${label}; phase=${bag.state?.phase || "none"}`));
      }
    }, 20);
  });
}

function emit(socket, event, payload = {}) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (result) => resolve(result || { ok: false }));
  });
}

test("several players stay in sync through a short show", async () => {
  const handle = await listen();
  const sockets = [];
  try {
    const created = await fetch(`${handle.url}/api/rooms`, { method: "POST" }).then((res) => res.json());
    const names = [
      ["Nia", "I can reverse a trailer into a tight spot"],
      ["Omar", "I once won a pie contest with pecan"],
      ["Priya", "I learn cities by their bakery streets"],
    ];
    const players = [];
    for (const [name, funFact] of names) {
      const joined = await fetch(`${handle.url}/api/rooms/${created.code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, funFact }),
      }).then((res) => res.json());
      players.push(joined);
    }

    const host = io(handle.url);
    sockets.push(host);
    await once(host, "connect");
    const hostBag = track(host);
    host.emit("hello", { role: "host", code: created.code, token: created.hostToken });
    await until(hostBag, (state) => state.phase === "lobby" && state.players.length === 3, "lobby");

    const playerBags = [];
    for (const player of players) {
      const socket = io(handle.url);
      sockets.push(socket);
      await once(socket, "connect");
      const bag = track(socket);
      playerBags.push(bag);
      socket.emit("hello", { role: "player", code: created.code, token: player.playerToken });
      await until(bag, (state) => state.you?.name === player.name, player.name);
    }
    await until(hostBag, (state) => state.players.every((player) => player.connected), "all connected");

    const stranger = io(handle.url);
    sockets.push(stranger);
    await once(stranger, "connect");
    const refused = once(stranger, "problem");
    stranger.emit("hello", { role: "host", code: created.code, token: "not-the-host" });
    const [problem] = await refused;
    assert.match(problem.message, /host/i);

    const configured = await emit(host, "configure", {
      rounds: [
        { id: "sides", count: 1, seconds: 15 },
        { id: "warehouse", count: 1, seconds: 20 },
        { id: "query", count: 1, seconds: 20 },
        { id: "facts", count: 3, seconds: 18 },
        { id: "claims", count: 1, seconds: 20 },
        { id: "table", count: 1, seconds: 20 },
        { id: "holiday", count: 1, seconds: 20 },
        { id: "lightning", count: 1, seconds: 12 },
      ],
    });
    assert.equal(configured.ok, true);
    assert.equal((await emit(host, "start")).ok, true);
    await until(hostBag, (state) => state.phase === "intro", "first intro");

    let sawFact = false;
    const roundsSeen = new Set();
    for (let guard = 0; guard < 50 && hostBag.state.phase !== "finale"; guard += 1) {
      if (hostBag.state.phase === "intro") {
        roundsSeen.add(hostBag.state.intro.title);
        await emit(host, "advance");
        await until(hostBag, (state) => state.phase === "question", "question");
        continue;
      }
      if (hostBag.state.phase === "question") {
        const card = hostBag.state.card;
        await Promise.all(
          playerBags.map((bag, index) =>
            until(bag, (state) => state.phase === "question" && state.card?.prompt === card.prompt, `player ${index}`),
          ),
        );
        assert.equal(card.correctIndex, undefined);
        assert.equal(JSON.stringify(hostBag.state).includes('"authorId"'), false);
        assert.equal(hostBag.state.editor, undefined);
        for (const bag of playerBags) {
          assert.equal(bag.state.privateFacts, undefined);
          assert.equal(JSON.stringify(bag.state).includes(created.hostToken), false);
        }
        if (card.kind === "fact") sawFact = true;
        await Promise.all(sockets.filter((socket) => socket !== host && socket !== stranger).map((socket) => emit(socket, "answer", { choice: 0 })));
        await until(hostBag, (state) => state.phase === "reveal", "reveal");
        const prompts = new Set(playerBags.map((bag) => bag.state.card.prompt));
        assert.equal(prompts.size, 1);
        continue;
      }
      if (hostBag.state.phase === "reveal") {
        await emit(host, "advance");
        await until(hostBag, (state) => state.phase !== "reveal", "after reveal");
      }
    }
    assert.equal(hostBag.state.phase, "finale");
    assert.equal(roundsSeen.size, 8);
    assert.equal(sawFact, true);
    assert.equal(hostBag.state.finale.rows.length, 3);
    assert.equal(playerBags[0].state.phase, "finale");
    assert.equal(playerBags[0].state.finale.rows[0].title, "Zero Variance");
    const qr = await fetch(`${handle.url}/rooms/${created.code}/qr.svg`);
    assert.equal(qr.status, 200);
    assert.match(await qr.text(), /<svg/);
  } finally {
    for (const socket of sockets) socket.close();
    await handle.close();
  }
});
