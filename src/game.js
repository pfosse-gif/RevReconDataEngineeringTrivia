import crypto from "node:crypto";
import { defaultQuestions } from "./questions.js";

export const TRIVIA_BASE = 800;
export const TRIVIA_SPEED = 500;
export const SIDE_BASE = 400;
export const SIDE_SPEED = 250;
export const SIDE_MAJORITY = 250;
export const SPOTLIGHT_POINTS = 150;
export const MAX_PLAYERS = 10;

export const CATEGORY_LABELS = {
  snowflake: "Snowflake",
  data: "Data engineering",
  sql: "SQL",
  medicaid: "Claims and care",
  general: "General",
  holiday: "Holiday",
  thisorthat: "Pick a side",
  facts: "Who said it?",
};

// Planned show: countdown, plus a short intro per round and time to reveal and react.
export const RUNTIME = {
  welcomeSeconds: 90,
  finaleSeconds: 60,
  introSeconds: 18,
  discussSeconds: 20,
};

const ADJECTIVES = [
  "amber", "bold", "bright", "brisk", "calm", "clear", "clever", "crisp",
  "daily", "fair", "gentle", "golden", "happy", "hidden", "jolly", "keen",
  "kind", "lively", "lucky", "mellow", "merry", "nimble", "noble", "plucky",
  "prime", "quick", "quiet", "rapid", "ready", "royal", "shiny", "silver",
  "smart", "steady", "sunny", "swift", "tidy", "vivid", "warm", "wise",
];

const NOUNS = [
  "anchor", "badge", "beacon", "bridge", "cabin", "canoe", "cedar", "delta",
  "falcon", "garden", "harbor", "island", "jasper", "kettle", "lantern", "ledger",
  "maple", "meadow", "needle", "orbit", "otter", "pebble", "pencil", "quartz",
  "quest", "radar", "river", "rocket", "sail", "signal", "spruce", "summit",
  "timber", "trail", "violet", "voyage", "willow", "window", "key", "yarn",
];

const BANNED =
  /\b(fuck|fucking|fucker|shit|shitty|bitch|asshole|bastard|porn|slut|whore|cunt|nigger|nigga|faggot|retard|retarded)\b/i;

const RANK_TITLES = [
  ["Zero Variance", "The books balance. You win the close."],
  ["Near Match", "A rounding difference behind the leader."],
  ["Pleasant Variance", "Close enough that the close can breathe."],
  ["Warm Standby", "Ready when the next query lands."],
  ["Shared Storage", "In it together, the way a clone shares its bytes."],
  ["Extra Cluster", "The concurrency the room needed."],
  ["Late-Arriving Fact", "Still inside the window. Still counts."],
  ["Soft Close", "The month can close with you in it."],
  ["Known Variance", "Named, owned, and no longer a surprise."],
  ["On the Bridge", "You stayed for the whole close."],
];

export function defaultSettings() {
  return {
    rounds: [
      {
        id: "sides",
        title: "Pick a Side",
        blurb:
          "Quick preferences. There is no wrong answer. You score for playing, with a little extra for speed and for landing with the majority.",
        count: 8,
        seconds: 22,
        max: 17,
      },
      {
        id: "warehouse",
        title: "Warehouse Warmup",
        blurb:
          "Snowflake features and the everyday craft of data engineering. Correct answers score. Faster answers score more. Streaks multiply, up to double.",
        count: 9,
        seconds: 28,
        max: 20,
      },
      {
        id: "query",
        title: "Query Bench",
        blurb:
          "Everyday SQL, the kind that shows up in a reconciliation. Same scoring as the warmup: correct, fast, and streaks multiply.",
        count: 8,
        seconds: 28,
        max: 12,
      },
      {
        id: "facts",
        title: "Who Said It?",
        blurb:
          "Fun facts from the lobby. Guess the teammate. If a fact is yours, sit tight. A spotlight bonus is coming your way.",
        count: 8,
        seconds: 25,
        max: 10,
      },
      {
        id: "claims",
        title: "Claims & Care",
        blurb:
          "Public Medicaid and healthcare-finance knowledge. No member data, and nothing from inside a company's systems.",
        count: 8,
        seconds: 28,
        max: 19,
      },
      {
        id: "table",
        title: "Around the Table",
        blurb:
          "Light general knowledge, just to change the channel. Correct answers score, and the explanation is there if the room wants to linger.",
        count: 6,
        seconds: 25,
        max: 10,
      },
      {
        id: "holiday",
        title: "Holiday Window",
        blurb:
          "A short, gentle turn through the winter holidays. Public facts, nothing doctrinal, and the same scoring as the other trivia.",
        count: 6,
        seconds: 22,
        max: 10,
      },
      {
        id: "lightning",
        title: "Lightning Close",
        blurb: "A shorter clock and the same scoring. Streaks are worth protecting.",
        count: 8,
        seconds: 18,
        max: 20,
      },
    ],
  };
}

export function normalizeCode(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function speakCode(code) {
  return String(code || "")
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function makeCode(existing) {
  for (let i = 0; i < 80; i += 1) {
    const code = `${pick(ADJECTIVES)}-${pick(NOUNS)}`;
    if (!existing.has(code)) return code;
  }
  return `${pick(ADJECTIVES)}-${pick(NOUNS)}-${Math.floor(Math.random() * 90 + 10)}`;
}

export function newRoom(code) {
  return {
    code,
    createdAt: Date.now(),
    touchedAt: Date.now(),
    hostToken: crypto.randomBytes(24).toString("hex"),
    phase: "lobby",
    players: [],
    questions: defaultQuestions(),
    settings: defaultSettings(),
    queue: [],
    cursor: -1,
    current: null,
    intro: null,
    answers: {},
    questionStartedAt: null,
    endsAt: null,
    pausedRemainingMs: null,
    earlyRevealAt: null,
    scored: false,
    lastResults: {},
    revealInfo: null,
    finale: null,
    endedAt: null,
  };
}

export function cleanText(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function addPlayer(room, input, now = Date.now()) {
  const token = cleanText(input?.token, 80);
  if (token) {
    const existing = room.players.find((player) => player.token === token);
    if (existing) {
      if (room.phase === "lobby") {
        const name = cleanName(input?.name);
        const fact = cleanFact(input?.funFact);
        if (!name.ok) return name;
        if (!fact.ok) return fact;
        existing.name = uniqueName(room, name.value, existing.id);
        existing.funFact = fact.value;
      }
      return { ok: true, player: existing };
    }
  }

  if (room.phase !== "lobby") {
    return { ok: false, error: "This show has already started. Ask the host about the next one." };
  }
  if (room.players.length >= MAX_PLAYERS) {
    return { ok: false, error: "This room holds 10 players." };
  }

  const name = cleanName(input?.name);
  const fact = cleanFact(input?.funFact);
  if (!name.ok) return name;
  if (!fact.ok) return fact;

  const player = {
    id: crypto.randomBytes(8).toString("hex"),
    token: crypto.randomBytes(24).toString("hex"),
    name: uniqueName(room, name.value),
    funFact: fact.value,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    factCorrect: 0,
    answeredCount: 0,
    timeSum: 0,
    timeCount: 0,
    fastestMs: null,
    connected: Boolean(input?.connected),
    socketId: null,
    joinedAt: now,
    scoreTouchedAt: now,
  };
  room.players.push(player);
  room.touchedAt = now;
  return { ok: true, player };
}

export function removePlayer(room, playerId) {
  if (room.phase !== "lobby") {
    return { ok: false, error: "You can remove someone before the show starts." };
  }
  const next = room.players.filter((player) => player.id !== playerId);
  if (next.length === room.players.length) {
    return { ok: false, error: "That player has already left." };
  }
  room.players = next;
  return { ok: true };
}

export function configure(room, input) {
  if (room.phase !== "lobby") {
    return { ok: false, error: "Questions can be edited before the show starts." };
  }
  if (input?.questions) {
    const checked = validateQuestions(input.questions);
    if (!checked.ok) return checked;
    room.questions = checked.questions;
  }
  if (input?.rounds) {
    const checked = validateRounds(input.rounds, room.settings);
    if (!checked.ok) return checked;
    room.settings = checked.settings;
  }
  return { ok: true };
}

export function startGame(room, now = Date.now()) {
  if (room.phase !== "lobby") return { ok: false, error: "The show has already started." };
  if (room.players.length < 1) return { ok: false, error: "Wait for at least one player, then start." };
  room.queue = buildQueue(room);
  if (!room.queue.some((item) => item.kind === "question")) {
    return { ok: false, error: "Turn on a few questions before starting." };
  }
  room.cursor = -1;
  room.finale = null;
  room.endedAt = null;
  return step(room, now);
}

export function advance(room, now = Date.now()) {
  if (room.phase === "question") return reveal(room, now);
  if (room.phase === "reveal" || room.phase === "intro") return step(room, now);
  return { ok: false, error: "Nothing to advance right now." };
}

export function pause(room, now = Date.now()) {
  if (room.phase !== "question" || room.pausedRemainingMs != null) {
    return { ok: false, error: "Pause is available during a countdown." };
  }
  const remain = room.endsAt ? Math.max(0, room.endsAt - now) : room.current.seconds * 1000;
  room.pausedRemainingMs = remain;
  room.endsAt = null;
  room.earlyRevealAt = null;
  return { ok: true };
}

export function resume(room, now = Date.now()) {
  if (room.phase !== "question" || room.pausedRemainingMs == null) {
    return { ok: false, error: "The countdown is already running." };
  }
  room.endsAt = now + room.pausedRemainingMs;
  room.pausedRemainingMs = null;
  scheduleEarlyReveal(room, now);
  return { ok: true };
}

export function skip(room, now = Date.now()) {
  if (room.phase !== "question") return { ok: false, error: "There is no question to skip." };
  room.current.skipped = true;
  return reveal(room, now);
}

export function endShow(room, now = Date.now()) {
  if (room.phase === "lobby" || room.phase === "finale") {
    return { ok: false, error: "The show is not in progress." };
  }
  return finish(room, now);
}

export function resetShow(room) {
  if (room.phase !== "finale" && room.phase !== "lobby") {
    return { ok: false, error: "Finish the show, then run it back." };
  }
  for (const player of room.players) {
    player.score = 0;
    player.streak = 0;
    player.bestStreak = 0;
    player.correctCount = 0;
    player.factCorrect = 0;
    player.answeredCount = 0;
    player.timeSum = 0;
    player.timeCount = 0;
    player.fastestMs = null;
    player.scoreTouchedAt = player.joinedAt;
  }
  room.phase = "lobby";
  room.queue = [];
  room.cursor = -1;
  room.current = null;
  room.intro = null;
  room.answers = {};
  room.questionStartedAt = null;
  room.endsAt = null;
  room.pausedRemainingMs = null;
  room.earlyRevealAt = null;
  room.scored = false;
  room.lastResults = {};
  room.revealInfo = null;
  room.finale = null;
  room.endedAt = null;
  return { ok: true };
}

export function submitAnswer(room, playerId, choiceIndex, now = Date.now()) {
  if (room.phase !== "question") return { ok: false, error: "The answer window is closed." };
  if (room.pausedRemainingMs != null) return { ok: false, error: "The host paused the clock." };
  const player = room.players.find((item) => item.id === playerId);
  if (!player) return { ok: false, error: "You are not in this room." };
  const question = room.current;
  if (question.kind === "fact" && question.authorId === playerId) {
    return { ok: false, error: "This fact is yours." };
  }
  if (room.answers[playerId] && !room.answers[playerId].pass) return { ok: true, already: true };
  const choice = Number(choiceIndex);
  if (!Number.isInteger(choice) || choice < 0 || choice >= question.choices.length) {
    return { ok: false, error: "Pick one of the answers." };
  }
  if (room.endsAt && now > room.endsAt + 300) return { ok: false, error: "Time is up." };
  room.answers[playerId] = { choice, at: now, pass: false };
  scheduleEarlyReveal(room, now);
  return { ok: true };
}

export function reveal(room, now = Date.now()) {
  if (room.phase !== "question" || room.scored) return { ok: false, error: "Nothing to reveal." };
  const question = room.current;
  const limit = question.seconds * 1000;
  const results = {};
  const started = room.questionStartedAt;

  if (question.skipped) {
    room.revealInfo = {
      correctIndexes: [],
      explanation: "Skipped. This one stays off the score.",
      authorName: null,
      split: null,
      skipped: true,
      rightCount: 0,
      answerCount: 0,
      eligibleCount: room.players.length,
    };
  } else if (question.kind === "thisorthat") {
    const counts = question.choices.map(() => 0);
    for (const player of room.players) {
      const answer = room.answers[player.id];
      if (answer && !answer.pass) counts[answer.choice] += 1;
    }
    const max = Math.max(0, ...counts);
    const majority = [];
    counts.forEach((count, index) => {
      if (max > 0 && count === max) majority.push(index);
    });
    const majoritySet = new Set(majority);
    let answerCount = 0;
    for (const player of room.players) {
      const answer = room.answers[player.id];
      if (!answer || answer.pass) continue;
      answerCount += 1;
      const elapsed = Math.max(0, answer.at - started);
      const inMajority = majoritySet.has(answer.choice);
      const delta = sidePoints(elapsed, limit, inMajority);
      award(player, delta, now);
      noteTime(player, elapsed);
      results[player.id] = { delta, correct: inMajority, spotlight: false };
    }
    room.revealInfo = {
      correctIndexes: majority,
      explanation: question.explanation || "No wrong answer. Landing with the majority picks up a small bonus.",
      authorName: null,
      split: counts,
      skipped: false,
      rightCount: Object.values(results).filter((item) => item.correct).length,
      answerCount,
      eligibleCount: room.players.length,
    };
  } else {
    const author = question.authorId ? room.players.find((player) => player.id === question.authorId) : null;
    let rightCount = 0;
    let answerCount = 0;
    for (const player of room.players) {
      if (question.kind === "fact" && player.id === question.authorId) {
        award(player, SPOTLIGHT_POINTS, now);
        results[player.id] = { delta: SPOTLIGHT_POINTS, correct: true, spotlight: true };
        continue;
      }
      const answer = room.answers[player.id];
      if (!answer || answer.pass) {
        if (player.connected && !question.skipped) player.streak = 0;
        continue;
      }
      answerCount += 1;
      const elapsed = Math.max(0, answer.at - started);
      noteTime(player, elapsed);
      const correct = answer.choice === question.correctIndex;
      if (correct) {
        player.streak += 1;
        player.bestStreak = Math.max(player.bestStreak, player.streak);
        player.correctCount += 1;
        if (question.kind === "fact") player.factCorrect += 1;
        const delta = triviaPoints(elapsed, limit, player.streak);
        award(player, delta, now);
        results[player.id] = { delta, correct: true, spotlight: false };
        rightCount += 1;
      } else {
        player.streak = 0;
        results[player.id] = { delta: 0, correct: false, spotlight: false };
      }
    }
    room.revealInfo = {
      correctIndexes: Number.isInteger(question.correctIndex) ? [question.correctIndex] : [],
      explanation:
        question.kind === "fact"
          ? `This one belongs to ${author ? author.name : "a teammate"}.`
          : question.explanation || "",
      authorName: author ? author.name : null,
      split: null,
      skipped: false,
      rightCount,
      answerCount,
      eligibleCount: question.kind === "fact" ? Math.max(0, room.players.length - 1) : room.players.length,
    };
  }

  room.lastResults = results;
  room.phase = "reveal";
  room.scored = true;
  room.endsAt = null;
  room.pausedRemainingMs = null;
  room.earlyRevealAt = null;
  room.touchedAt = now;
  return { ok: true };
}

export function tick(room, now = Date.now()) {
  if (room.phase !== "question" || room.pausedRemainingMs != null) return false;
  if (room.current?.coverAt && !room.current.coverSent && now >= room.current.coverAt) {
    room.current.coverSent = true;
    return true;
  }
  if (room.earlyRevealAt && now >= room.earlyRevealAt) {
    reveal(room, now);
    return true;
  }
  if (room.endsAt && now >= room.endsAt + 350) {
    reveal(room, now);
    return true;
  }
  return false;
}

export function triviaPoints(elapsedMs, limitMs, streak) {
  const speed = Math.round(TRIVIA_SPEED * clamp01(1 - elapsedMs / limitMs));
  return Math.round((TRIVIA_BASE + speed) * streakMultiplier(streak));
}

export function sidePoints(elapsedMs, limitMs, inMajority) {
  const speed = Math.round(SIDE_SPEED * clamp01(1 - elapsedMs / limitMs));
  return SIDE_BASE + speed + (inMajority ? SIDE_MAJORITY : 0);
}

export function streakMultiplier(streak) {
  if (streak <= 1) return 1;
  return Math.min(2, 1 + (streak - 1) * 0.25);
}

export function plannedFactCount(room) {
  const factRound = room.settings.rounds.find((round) => round.id === "facts");
  const planned = factRound?.count || 0;
  if (room.players.length === 0) return planned;
  const authors = room.players.filter((player) => player.funFact).length;
  return authors >= 2 ? Math.min(planned, authors) : 0;
}

export function plannedSeconds(room) {
  const factCount = plannedFactCount(room);
  let seconds = RUNTIME.welcomeSeconds;
  for (const round of room.settings.rounds) {
    const count = round.id === "facts" ? factCount : round.count;
    if (count <= 0) continue;
    seconds += RUNTIME.introSeconds + count * (round.seconds + RUNTIME.discussSeconds);
  }
  seconds += RUNTIME.finaleSeconds;
  return seconds;
}

export function estimateMinutes(room) {
  return Math.max(1, Math.round(plannedSeconds(room) / 60));
}

export function toView(room, viewer, now = Date.now()) {
  const role = viewer?.role === "host" ? "host" : "player";
  const self = role === "player" ? room.players.find((player) => player.id === viewer.id) : null;
  const order = ranked(room.players);
  const rankOf = new Map(order.map((player, index) => [player.id, index + 1]));

  const players = order.map((player) => {
    const result = room.phase === "reveal" ? room.lastResults[player.id] : null;
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      streak: player.streak,
      rank: rankOf.get(player.id),
      connected: player.connected,
      hasFact: Boolean(player.funFact),
      seat: seatOf(player, room),
      delta: result && result.delta > 0 ? result.delta : null,
    };
  });

  const view = {
    serverNow: now,
    code: room.code,
    codeLabel: speakCode(room.code),
    phase: room.phase,
    you:
      role === "host"
        ? { role: "host" }
        : {
            role: "player",
            id: self?.id || null,
            name: self?.name || "",
            score: self?.score || 0,
            streak: self?.streak || 0,
            rank: self ? rankOf.get(self.id) : null,
            hasFact: Boolean(self?.funFact),
            funFact: self?.funFact || "",
          },
    players,
    leaderboard: players.map((player) => ({
      id: player.id,
      name: player.name,
      score: player.score,
      streak: player.streak,
      rank: player.rank,
      delta: player.delta,
    })),
    warnings: lobbyWarnings(room),
    estimateMin: room.phase === "lobby" ? estimateMinutes(room) : null,
    remainingMin: remainingMinutes(room, now),
    roundPips: roundPips(room),
    intro: room.phase === "intro" && room.intro
      ? {
          title: room.intro.title,
          blurb: room.intro.blurb,
          questionCount: room.intro.questionCount,
          roundNumber: room.intro.roundNumber,
          roundTotal: room.intro.roundTotal,
        }
      : null,
    card: cardView(room, self),
    reveal: room.phase === "reveal" ? revealView(room, self) : null,
    finale: room.phase === "finale" ? room.finale : null,
    primaryLabel: primaryLabel(room),
    joinPath: `/join/${room.code}`,
  };

  if (role === "host" && room.phase === "lobby") {
    view.privateFacts = room.players.map((player) => ({
      id: player.id,
      name: player.name,
      funFact: player.funFact,
    }));
    view.editor = {
      questions: room.questions.map((question) => ({
        id: question.id,
        category: question.category,
        prompt: question.prompt,
        choices: question.choices.slice(),
        correctIndex: question.correctIndex,
        explanation: question.explanation || "",
        enabled: question.enabled !== false,
      })),
      rounds: room.settings.rounds.map((round) => ({
        id: round.id,
        title: round.title,
        blurb: round.blurb,
        count: round.count,
        seconds: round.seconds,
        max: round.max,
      })),
    };
  }

  return view;
}

export function buildQueue(room) {
  const used = new Set();
  const rounds = Object.fromEntries(room.settings.rounds.map((round) => [round.id, round]));
  const plan = [];

  const sides = drawQuestions(room.questions, {
    categories: ["thisorthat"],
    count: rounds.sides?.count || 0,
    used,
  }).map((question) => bankCard(question, "thisorthat"));

  const warehouse = drawQuestions(room.questions, {
    categories: ["snowflake", "data"],
    count: rounds.warehouse?.count || 0,
    minimums: { snowflake: 4, data: 2 },
    used,
  }).map((question) => bankCard(question, "trivia"));

  const query = drawQuestions(room.questions, {
    categories: ["sql"],
    count: rounds.query?.count || 0,
    used,
  }).map((question) => bankCard(question, "trivia"));

  const factCards = factRound(room, rounds.facts);

  const claims = drawQuestions(room.questions, {
    categories: ["medicaid"],
    count: rounds.claims?.count || 0,
    used,
  }).map((question) => bankCard(question, "trivia"));

  const table = drawQuestions(room.questions, {
    categories: ["general"],
    count: rounds.table?.count || 0,
    used,
  }).map((question) => bankCard(question, "trivia"));

  const holiday = drawQuestions(room.questions, {
    categories: ["holiday"],
    count: rounds.holiday?.count || 0,
    used,
  }).map((question) => bankCard(question, "trivia"));

  const lightning = drawQuestions(room.questions, {
    categories: ["snowflake", "data", "sql", "medicaid", "general", "holiday"],
    count: rounds.lightning?.count || 0,
    minimums: { snowflake: 1, sql: 1, medicaid: 1 },
    used,
  }).map((question) => bankCard(question, "trivia"));

  pushRound(plan, rounds.sides, sides);
  pushRound(plan, rounds.warehouse, warehouse);
  pushRound(plan, rounds.query, query);
  pushRound(plan, rounds.facts, factCards);
  pushRound(plan, rounds.claims, claims);
  pushRound(plan, rounds.table, table);
  pushRound(plan, rounds.holiday, holiday);
  pushRound(plan, rounds.lightning, lightning);

  const queue = [];
  plan.forEach((entry, index) => {
    queue.push({
      kind: "intro",
      roundId: entry.round.id,
      title: entry.round.title,
      blurb: entry.round.blurb,
      questionCount: entry.questions.length,
      roundNumber: index + 1,
      roundTotal: plan.length,
      roundIndex: index,
    });
    entry.questions.forEach((question, questionIndex) => {
      queue.push({
        kind: "question",
        question: {
          ...question,
          choices: question.choices.slice(),
          seconds: entry.round.seconds,
          roundId: entry.round.id,
          roundTitle: entry.round.title,
          roundNumber: index + 1,
          roundTotal: plan.length,
          roundIndex: index,
          number: questionIndex + 1,
          roundCount: entry.questions.length,
        },
      });
    });
  });
  return queue;
}

function pushRound(plan, round, questions) {
  if (!round || !questions.length) return;
  plan.push({ round, questions });
}

function factRound(room, round) {
  if (!round || round.count <= 0) return [];
  const authors = room.players.filter((player) => player.funFact);
  if (authors.length < 2) return [];
  return shuffle(authors)
    .slice(0, round.count)
    .map((author) => {
      const order = shuffle(authors);
      return {
        id: `fact-${author.id}-${crypto.randomBytes(3).toString("hex")}`,
        kind: "fact",
        category: "facts",
        prompt: author.funFact,
        choices: order.map((player) => player.name),
        correctIndex: order.findIndex((player) => player.id === author.id),
        authorId: author.id,
        explanation: "",
      };
    });
}

function bankCard(question, kind) {
  return {
    id: question.id,
    kind,
    category: question.category,
    prompt: question.prompt,
    choices: question.choices.slice(),
    correctIndex: kind === "thisorthat" ? null : question.correctIndex,
    authorId: null,
    explanation: question.explanation || "",
  };
}

export function drawQuestions(all, { categories, count, minimums, used }) {
  if (!count || count <= 0) return [];
  const picked = [];
  const mins = minimums || {};
  const minSum = Object.values(mins).reduce((sum, value) => sum + value, 0);
  if (count >= minSum) {
    for (const [category, minimum] of Object.entries(mins)) {
      const pool = shuffle(all.filter((question) => available(question, category, used, picked)));
      for (const question of pool.slice(0, minimum)) picked.push(question);
    }
  }
  if (picked.length < count) {
    const pool = shuffle(
      all.filter(
        (question) =>
          question.enabled !== false &&
          categories.includes(question.category) &&
          !used.has(question.id) &&
          !picked.some((item) => item.id === question.id),
      ),
    );
    for (const question of pool) {
      if (picked.length >= count) break;
      picked.push(question);
    }
  }
  for (const question of picked) used.add(question.id);
  return shuffle(picked.slice(0, count));
}

function available(question, category, used, picked) {
  return (
    question.enabled !== false &&
    question.category === category &&
    !used.has(question.id) &&
    !picked.some((item) => item.id === question.id)
  );
}

function step(room, now) {
  room.cursor += 1;
  const item = room.queue[room.cursor];
  if (!item) return finish(room, now);
  room.answers = {};
  room.lastResults = {};
  room.revealInfo = null;
  room.scored = false;
  room.earlyRevealAt = null;
  room.pausedRemainingMs = null;
  if (item.kind === "intro") {
    room.phase = "intro";
    room.intro = item;
    room.current = null;
    room.endsAt = null;
    room.touchedAt = now;
    return { ok: true };
  }
  beginQuestion(room, item.question, now);
  return { ok: true };
}

function beginQuestion(room, question, now) {
  room.phase = "question";
  room.current = question;
  room.intro = null;
  room.questionStartedAt = now;
  room.endsAt = now + question.seconds * 1000;
  room.pausedRemainingMs = null;
  room.answers = {};
  room.scored = false;
  room.earlyRevealAt = null;
  room.current.coverSent = false;
  room.current.coverAt = question.kind === "fact" ? now + 1800 : null;
  if (question.kind === "fact" && question.authorId) {
    room.answers[question.authorId] = { choice: null, at: now, pass: true };
  }
  room.touchedAt = now;
}

function finish(room, now) {
  room.phase = "finale";
  room.current = null;
  room.intro = null;
  room.endsAt = null;
  room.pausedRemainingMs = null;
  room.finale = buildFinale(room);
  room.endedAt = now;
  room.touchedAt = now;
  return { ok: true };
}

function buildFinale(room) {
  const order = ranked(room.players);
  const speedPool = order.filter((player) => player.timeCount >= 1);
  const fastestAvg = speedPool.reduce((best, player) => {
    const avg = player.timeSum / player.timeCount;
    return best == null || avg < best ? avg : best;
  }, null);
  const bestStreak = order.reduce((best, player) => Math.max(best, player.bestStreak), 0);
  const bestFacts = order.reduce((best, player) => Math.max(best, player.factCorrect), 0);

  const rows = order.map((player, index) => {
    const pack = RANK_TITLES[Math.min(index, RANK_TITLES.length - 1)];
    const badges = [];
    if (player.timeCount >= 1 && fastestAvg != null && player.timeSum / player.timeCount === fastestAvg && player.timeCount >= 2) {
      badges.push("Fastest buzz");
    }
    if (bestStreak >= 3 && player.bestStreak === bestStreak) badges.push("Hot streak");
    if (bestFacts >= 1 && player.factCorrect === bestFacts) badges.push("People person");
    return {
      id: player.id,
      name: player.name,
      score: player.score,
      rank: index + 1,
      title: pack[0],
      tagline: pack[1],
      badges,
      correctCount: player.correctCount,
      bestStreak: player.bestStreak,
      fastestMs: player.fastestMs,
    };
  });
  return { rows };
}

function award(player, delta, now) {
  player.score += delta;
  player.scoreTouchedAt = now;
}

function noteTime(player, elapsed) {
  player.answeredCount += 1;
  player.timeSum += elapsed;
  player.timeCount += 1;
  player.fastestMs = player.fastestMs == null ? elapsed : Math.min(player.fastestMs, elapsed);
}

function scheduleEarlyReveal(room, now) {
  if (room.phase !== "question" || room.pausedRemainingMs != null) return;
  const question = room.current;
  const eligible = room.players.filter((player) => {
    if (!player.connected) return false;
    if (question.kind === "fact" && player.id === question.authorId) return false;
    return true;
  });
  if (eligible.length === 0) return;
  const allIn = eligible.every((player) => room.answers[player.id] && !room.answers[player.id].pass);
  if (allIn && !room.earlyRevealAt) room.earlyRevealAt = now + 900;
}

function seatOf(player, room) {
  if (!player.connected) return "away";
  if (room.phase !== "question") return "here";
  const answer = room.answers[player.id];
  if (answer?.pass) return room.current?.coverSent ? "in" : "waiting";
  if (answer) return "in";
  return "waiting";
}

function cardView(room, self) {
  const question = room.current;
  if (!question || (room.phase !== "question" && room.phase !== "reveal")) return null;
  const questions = room.queue.filter((item) => item.kind === "question");
  const overall = questions.findIndex((item) => item.question.id === question.id) + 1;
  const mine = self ? room.answers[self.id] : null;
  return {
    kind: question.kind,
    eyebrow:
      question.kind === "fact"
        ? "Who said this?"
        : question.kind === "thisorthat"
          ? "Pick a side"
          : CATEGORY_LABELS[question.category] || "Question",
    roundTitle: question.roundTitle,
    prompt: question.prompt,
    choices: question.choices.slice(),
    number: question.number,
    roundCount: question.roundCount,
    overall,
    overallTotal: questions.length,
    seconds: question.seconds,
    endsAt: room.endsAt,
    pausedRemainingMs: room.pausedRemainingMs,
    yourChoice: mine && !mine.pass ? mine.choice : null,
    youAreAuthor: Boolean(self && question.authorId === self.id),
    quote: question.kind === "fact",
  };
}

function revealView(room, self) {
  const info = room.revealInfo || {
    correctIndexes: [],
    explanation: "",
    authorName: null,
    split: null,
    skipped: false,
    rightCount: 0,
    answerCount: 0,
    eligibleCount: 0,
  };
  const mine = self ? room.lastResults[self.id] : null;
  return {
    correctIndexes: info.correctIndexes || [],
    explanation: info.explanation || "",
    authorName: info.authorName || null,
    split: info.split,
    skipped: Boolean(info.skipped),
    rightCount: info.rightCount || 0,
    answerCount: info.answerCount || 0,
    eligibleCount: info.eligibleCount || 0,
    yourDelta: mine ? mine.delta : 0,
    yourCorrect: mine ? Boolean(mine.correct) : null,
    spotlight: Boolean(mine?.spotlight),
    answered: Boolean(self && room.answers[self.id] && !room.answers[self.id].pass),
  };
}

function roundPips(room) {
  const intros = room.queue.filter((item) => item.kind === "intro");
  if (!intros.length) {
    return room.phase === "lobby"
      ? room.settings.rounds.filter((round) => round.count > 0).map((round) => ({ title: round.title, status: "soon" }))
      : [];
  }
  const currentIndex =
    room.phase === "intro" ? room.intro?.roundIndex : room.phase === "finale" ? intros.length : room.current?.roundIndex;
  return intros.map((intro) => ({
    title: intro.title,
    status: room.phase === "finale" ? "done" : intro.roundIndex === currentIndex ? "now" : intro.roundIndex < currentIndex ? "done" : "soon",
  }));
}

function primaryLabel(room) {
  if (room.phase === "intro") return "Start round";
  if (room.phase === "question") return "Show answer";
  if (room.phase === "reveal") {
    const next = room.queue[room.cursor + 1];
    if (!next) return "The Close";
    if (next.kind === "intro") return "Next round";
    return "Next question";
  }
  return "Next";
}

function remainingMinutes(room, now) {
  if (room.phase === "lobby" || room.phase === "finale" || !room.queue.length) return null;
  let seconds = RUNTIME.finaleSeconds;
  if (room.phase === "question") {
    const left = room.pausedRemainingMs != null ? room.pausedRemainingMs : room.endsAt ? Math.max(0, room.endsAt - now) : 0;
    seconds += left / 1000 + RUNTIME.discussSeconds;
  } else if (room.phase === "intro") seconds += RUNTIME.introSeconds;
  else if (room.phase === "reveal") seconds += RUNTIME.discussSeconds;
  for (let i = room.cursor + 1; i < room.queue.length; i += 1) {
    const item = room.queue[i];
    seconds += item.kind === "intro" ? RUNTIME.introSeconds : item.question.seconds + RUNTIME.discussSeconds;
  }
  return Math.max(1, Math.round(seconds / 60));
}

function lobbyWarnings(room) {
  if (room.phase !== "lobby") return [];
  const warnings = [];
  const authors = room.players.filter((player) => player.funFact).length;
  const factRound = room.settings.rounds.find((round) => round.id === "facts");
  if ((factRound?.count || 0) > 0 && authors < 2) {
    warnings.push("Who Said It? needs two fun facts before it can run.");
  }
  if (room.players.length > 0 && room.players.length < 3) {
    warnings.push("Three or more players make the teammate round much more fun.");
  }
  return warnings;
}

function ranked(players) {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.scoreTouchedAt !== b.scoreTouchedAt) return a.scoreTouchedAt - b.scoreTouchedAt;
    return a.name.localeCompare(b.name);
  });
}

function validateRounds(rounds, current) {
  if (!Array.isArray(rounds)) return { ok: false, error: "Round settings need to be a list." };
  const incoming = new Map(rounds.map((round) => [round?.id, round]));
  const settings = {
    rounds: current.rounds.map((round) => {
      const next = incoming.get(round.id);
      if (!next) return { ...round };
      const count = clampInt(next.count, 0, round.max);
      const seconds = clampInt(next.seconds, 8, 45);
      return { ...round, count, seconds };
    }),
  };
  return { ok: true, settings };
}

function validateQuestions(questions) {
  if (!Array.isArray(questions)) return { ok: false, error: "Questions need to be a list." };
  if (questions.length > 160) return { ok: false, error: "Keep the bank under 160 questions." };
  const categories = new Set(["snowflake", "data", "sql", "medicaid", "general", "holiday", "thisorthat"]);
  const seen = new Set();
  const clean = [];
  for (const raw of questions) {
    const category = String(raw?.category || "");
    if (!categories.has(category)) return { ok: false, error: "Each question needs a known category." };
    const prompt = cleanText(raw?.prompt, 280);
    if (prompt.length < 8) return { ok: false, error: "Every question needs a prompt of at least a few words." };
    if (BANNED.test(prompt)) return { ok: false, error: "Keep the questions work-friendly." };
    const sourceChoices = Array.isArray(raw?.choices) ? raw.choices : [];
    const choices = sourceChoices.map((choice) => cleanText(choice, 180)).filter(Boolean);
    const minChoices = category === "thisorthat" ? 2 : 2;
    if (choices.length < minChoices || choices.length > 6) {
      return { ok: false, error: "Each question needs between 2 and 6 answers." };
    }
    if (choices.some((choice) => BANNED.test(choice))) {
      return { ok: false, error: "Keep the questions work-friendly." };
    }
    let correctIndex = null;
    if (category !== "thisorthat") {
      correctIndex = Number(raw?.correctIndex);
      if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= choices.length) {
        return { ok: false, error: "Mark the correct answer on every trivia question." };
      }
    }
    const explanation = cleanText(raw?.explanation, 500);
    if (BANNED.test(explanation)) return { ok: false, error: "Keep the questions work-friendly." };
    let id = cleanText(raw?.id, 60);
    if (!id || seen.has(id)) id = `custom-${crypto.randomBytes(4).toString("hex")}`;
    seen.add(id);
    clean.push({
      id,
      category,
      prompt,
      choices,
      correctIndex,
      explanation,
      enabled: raw?.enabled !== false,
    });
  }
  if (!clean.length) return { ok: false, error: "Keep at least one question." };
  return { ok: true, questions: clean };
}

function cleanName(value) {
  const name = cleanText(value, 18);
  if (name.length < 1 || !/[a-z0-9]/i.test(name)) {
    return { ok: false, error: "Add a name so the host can see you." };
  }
  if (BANNED.test(name)) return { ok: false, error: "Let's keep names work-friendly. Try a different one." };
  return { ok: true, value: name };
}

function cleanFact(value) {
  const fact = cleanText(value, 180);
  if (BANNED.test(fact)) return { ok: false, error: "Let's keep fun facts work-friendly. Try a different wording." };
  return { ok: true, value: fact };
}

function uniqueName(room, name, ignoreId) {
  const taken = new Set(
    room.players.filter((player) => player.id !== ignoreId).map((player) => player.name.toLowerCase()),
  );
  if (!taken.has(name.toLowerCase())) return name;
  let n = 2;
  let next = `${name.slice(0, 14)} ${n}`;
  while (taken.has(next.toLowerCase())) {
    n += 1;
    next = `${name.slice(0, 14)} ${n}`;
  }
  return next;
}

function clampInt(value, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function clamp01(value) {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}
