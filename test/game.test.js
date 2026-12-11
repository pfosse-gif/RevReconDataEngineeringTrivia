import assert from "node:assert/strict";
import test from "node:test";
import { defaultQuestions } from "../src/questions.js";
import {
  addPlayer,
  advance,
  buildQueue,
  configure,
  newRoom,
  plannedSeconds,
  removePlayer,
  resetShow,
  reveal,
  RUNTIME,
  sidePoints,
  skip,
  startGame,
  submitAnswer,
  toView,
  triviaPoints,
} from "../src/game.js";

test("the built-in bank is large enough and well formed", () => {
  const questions = defaultQuestions();
  assert.ok(questions.length >= 40, `expected at least 40 questions, got ${questions.length}`);
  const ids = new Set();
  for (const question of questions) {
    assert.equal(ids.has(question.id), false, question.id);
    ids.add(question.id);
    assert.ok(["snowflake", "data", "sql", "medicaid", "general", "holiday", "thisorthat"].includes(question.category));
    assert.ok(question.prompt.length >= 8 && question.prompt.length <= 280);
    assert.ok(question.choices.length >= 2 && question.choices.length <= 6);
    for (const choice of question.choices) assert.ok(choice.length > 0 && choice.length <= 180);
    assert.ok((question.explanation || "").length <= 500);
    if (question.category === "thisorthat") {
      assert.equal(question.choices.length, 2);
      assert.equal(question.correctIndex, null);
    } else {
      assert.equal(question.choices.length, 4);
      assert.ok(question.explanation.length > 20, question.id);
      assert.equal(Number.isInteger(question.correctIndex), true);
      assert.ok(question.correctIndex >= 0 && question.correctIndex < question.choices.length);
    }
  }
  const counts = Object.groupBy(questions, (question) => question.category);
  assert.ok(counts.snowflake.length >= 12);
  assert.ok(counts.data.length >= 8);
  assert.ok(counts.sql.length >= 8);
  assert.ok(counts.medicaid.length >= 12);
  assert.ok(counts.general.length >= 6);
  assert.ok(counts.holiday.length >= 6);
  assert.ok(counts.thisorthat.length >= 10);
});

test("a full crew is planned for about 50 minutes and every round loads", () => {
  const room = newRoom("long-show");
  for (let i = 0; i < 8; i += 1) {
    const joined = addPlayer(room, { name: `Player ${i + 1}`, funFact: `Fact ${i + 1} is a harmless hobby` });
    joined.player.connected = true;
  }
  const seconds = plannedSeconds(room);
  assert.ok(seconds >= 48 * 60 && seconds <= 52 * 60, `planned ${seconds}s`);
  assert.equal(startGame(room, 1_000).ok, true);
  const titles = [];
  const seen = new Set();
  let guard = 0;
  while (room.phase !== "finale" && guard < 220) {
    guard += 1;
    if (room.phase === "intro") {
      titles.push(room.intro.title);
      advance(room, room.questionStartedAt || 1_000);
      continue;
    }
    if (room.phase === "reveal") {
      advance(room, 5_000 + guard);
      continue;
    }
    const question = room.current;
    assert.equal(seen.has(question.id), false);
    seen.add(question.id);
    assert.equal(room.endsAt - room.questionStartedAt, question.seconds * 1000);
    assert.ok(question.seconds >= 18);
    for (const player of room.players) {
      if (question.kind === "fact" && question.authorId === player.id) continue;
      const choice = question.kind === "thisorthat" ? 0 : 0;
      submitAnswer(room, player.id, choice, room.questionStartedAt + 400);
    }
    assert.equal(reveal(room, room.questionStartedAt + 800).ok, true);
  }
  assert.equal(room.phase, "finale");
  assert.deepEqual(titles, [
    "Pick a Side",
    "Warehouse Warmup",
    "Query Bench",
    "Who Said It?",
    "Claims & Care",
    "Around the Table",
    "Holiday Window",
    "Lightning Close",
  ]);
  assert.ok(room.players.some((player) => player.score > 0));
  assert.equal(RUNTIME.discussSeconds, 20);
  assert.equal(titles.length, 8);
});

test("speed points and streaks", () => {
  assert.equal(triviaPoints(0, 20000, 1), 1300);
  assert.equal(triviaPoints(20000, 20000, 1), 800);
  assert.equal(triviaPoints(10000, 20000, 1), 1050);
  assert.equal(triviaPoints(0, 20000, 2), 1625);
  assert.equal(triviaPoints(0, 20000, 5), 2600);
  assert.equal(sidePoints(0, 15000, true), 900);
  assert.equal(sidePoints(15000, 15000, false), 400);
});

test("majority bonus, misses, and a kind miss for someone disconnected", () => {
  const room = newRoom("quiet-key");
  const players = ["Ada", "Bea", "Cal"].map((name, index) => {
    const joined = addPlayer(room, { name, funFact: "", connected: true }, 1000 + index);
    joined.player.connected = true;
    return joined.player;
  });
  const configured = configure(room, {
    rounds: [
      { id: "sides", count: 1, seconds: 15 },
      { id: "warehouse", count: 0, seconds: 20 },
      { id: "facts", count: 0, seconds: 18 },
      { id: "claims", count: 0, seconds: 20 },
      { id: "lightning", count: 0, seconds: 12 },
    ],
    questions: [
      {
        id: "only-side",
        category: "thisorthat",
        prompt: "Cats or dogs today?",
        choices: ["Cats", "Dogs"],
        enabled: true,
      },
    ],
  });
  assert.equal(configured.ok, true);
  assert.equal(startGame(room, 5000).ok, true);
  assert.equal(advance(room, 5000).phase || room.phase, "question");
  assert.equal(submitAnswer(room, players[0].id, 0, 5000).ok, true);
  assert.equal(submitAnswer(room, players[1].id, 0, 5000).ok, true);
  assert.equal(submitAnswer(room, players[2].id, 1, 5000).ok, true);
  assert.equal(reveal(room, 5000).ok, true);
  assert.equal(players[0].score, 900);
  assert.equal(players[1].score, 900);
  assert.equal(players[2].score, 650);
  assert.equal(players[0].streak, 0);
});

test("trivia streaks multiply and a disconnect does not wipe a streak", () => {
  const room = newRoom("brisk-ledger");
  const joined = addPlayer(room, { name: "Ada", funFact: "I name plants", connected: true });
  const player = joined.player;
  player.connected = true;
  const questions = defaultQuestions().filter((question) => question.category === "snowflake").slice(0, 3);
  assert.equal(
    configure(room, {
      rounds: [
        { id: "sides", count: 0, seconds: 15 },
        { id: "warehouse", count: 3, seconds: 20 },
        { id: "facts", count: 0, seconds: 18 },
        { id: "claims", count: 0, seconds: 20 },
        { id: "lightning", count: 0, seconds: 12 },
      ],
      questions,
    }).ok,
    true,
  );
  startGame(room, 1000);
  const play = (choice, connected = true) => {
    advance(room, room.questionStartedAt || 1000);
    player.connected = connected;
    if (connected) submitAnswer(room, player.id, choice, room.questionStartedAt);
    reveal(room, room.questionStartedAt);
  };
  play(room.queue.find((item) => item.kind === "question").question.correctIndex);
  assert.equal(player.score, 1300);
  assert.equal(player.streak, 1);
  const second = room.queue.filter((item) => item.kind === "question")[1];
  play(second.question.correctIndex);
  assert.equal(player.score, 1300 + 1625);
  assert.equal(player.streak, 2);
  player.connected = false;
  advance(room, 4000);
  reveal(room, room.questionStartedAt);
  assert.equal(player.streak, 2);
  assert.equal(player.score, 2925);
});

test("a full show hides answers until the reveal and scores the crew", () => {
  const room = newRoom("bright-canoe");
  const players = ["Ada", "Bea", "Cal", "Dee"].map((name, index) => {
    const joined = addPlayer(room, { name, funFact: `${name} collects tiny spoons from diners`, connected: true }, 2000 + index);
    joined.player.connected = true;
    return joined.player;
  });
  assert.equal(configure(room, { questions: defaultQuestions() }).ok, true);
  assert.equal(startGame(room, 10_000).ok, true);
  const seen = [];
  let guard = 0;
  while (room.phase !== "finale" && guard < 220) {
    guard += 1;
    if (room.phase === "intro" || room.phase === "reveal") {
      advance(room, 20_000 + guard);
      continue;
    }
    const question = room.current;
    seen.push(question.id);
    for (const player of players) {
      const view = toView(room, { role: "player", id: player.id }, 20_000);
      assert.equal(view.card.correctIndex, undefined);
      assert.equal(view.editor, undefined);
      assert.equal(view.privateFacts, undefined);
      assert.equal(JSON.stringify(view).includes('"authorId"'), false);
      assert.equal(JSON.stringify(view).includes(room.hostToken), false);
      assert.equal(JSON.stringify(view).includes(player.token), false);
      if (question.kind === "fact") {
        for (const other of players) {
          if (other.id === player.id || other.funFact === question.prompt) continue;
          assert.equal(JSON.stringify(view).includes(other.funFact), false);
        }
        assert.equal(view.card.youAreAuthor, question.authorId === player.id);
      }
    }
    const hostView = toView(room, { role: "host" }, 20_000);
    assert.equal(hostView.card.correctIndex, undefined);
    assert.equal(JSON.stringify(hostView).includes('"authorId"'), false);
    for (const player of players) {
      if (question.kind === "fact" && question.authorId === player.id) {
        assert.equal(submitAnswer(room, player.id, 0, room.questionStartedAt + 200).ok, false);
        continue;
      }
      const choice = question.kind === "thisorthat" ? 0 : question.correctIndex;
      assert.equal(submitAnswer(room, player.id, choice, room.questionStartedAt + 200).ok, true);
    }
    assert.equal(reveal(room, room.questionStartedAt + 400).ok, true);
    if (question.kind === "fact") {
      const revealView = toView(room, { role: "player", id: players[0].id }, 21_000);
      assert.ok(revealView.reveal.authorName);
    }
  }
  assert.equal(room.phase, "finale");
  assert.equal(new Set(seen).size, seen.length);
  assert.ok(seen.length >= 20);
  assert.equal(room.finale.rows[0].title, "Zero Variance");
  assert.ok(room.finale.rows[0].score > 0);
  assert.equal(room.finale.rows.length, 4);
  assert.equal(resetShow(room).ok, true);
  assert.equal(room.phase, "lobby");
  assert.equal(room.players[0].score, 0);
});

test("who said it waits for two facts, and skip awards nothing", () => {
  const room = newRoom("calm-harbor");
  const ada = addPlayer(room, { name: "Ada", funFact: "I bake on Sundays" }).player;
  addPlayer(room, { name: "Bea", funFact: "" });
  ada.connected = true;
  const queue = buildQueue(room);
  assert.equal(queue.some((item) => item.question?.kind === "fact"), false);
  startGame(room, 1000);
  advance(room, 1000);
  const before = ada.score;
  skip(room, 1200);
  assert.equal(room.phase, "reveal");
  assert.equal(ada.score, before);
  assert.equal(room.revealInfo.skipped, true);
});

test("names, removals, and work-friendly wording", () => {
  const room = newRoom("kind-otter");
  const first = addPlayer(room, { name: "Sam", funFact: "I row at dawn" });
  const second = addPlayer(room, { name: "Sam", funFact: "" });
  assert.equal(second.player.name, "Sam 2");
  assert.equal(addPlayer(room, { name: "   ", funFact: "hello" }).ok, false);
  assert.equal(addPlayer(room, { name: "Pat", funFact: "this is shit" }).ok, false);
  assert.equal(removePlayer(room, first.player.id).ok, true);
  assert.equal(room.players.some((player) => player.id === first.player.id), false);
  assert.equal(configure(room, {
    questions: [{
      id: "bad",
      category: "data",
      prompt: "What is a pipeline?",
      choices: ["A flow", "A hat"],
      correctIndex: 9,
      enabled: true,
    }],
  }).ok, false);
});
