const CIRC = 2 * Math.PI * 52;
const CATEGORIES = [
  ["snowflake", "Snowflake"],
  ["data", "Data engineering"],
  ["sql", "SQL"],
  ["medicaid", "Claims and care"],
  ["general", "General"],
  ["holiday", "Holiday"],
  ["thisorthat", "Pick a side"],
];

let socket = null;
let current = null;
let shownPhase = null;
let shownRole = null;
let banner = "";
let clockOffset = 0;
let lastSec = null;
let lastRevealKey = "";
let soundOn = sessionStorage.getItem("recon-sound") === "on";
let audioCtx = null;

const app = document.getElementById("app");

document.addEventListener("click", onClick);
document.addEventListener("keydown", onKey);
requestAnimationFrame(loop);
boot();

function boot() {
  const route = parseRoute();
  if (route.name === "home") return renderHome();
  if (route.name === "howto") return renderHowTo();
  if (route.name === "join") return renderJoin(route.code);
  if (route.name === "host") return bootHost(route.code);
  if (route.name === "play") return bootPlayer(route.code);
  renderMissing();
}

function parseRoute() {
  const parts = location.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "how-to") return { name: "howto" };
  if (parts[0] === "join" && parts[1]) return { name: "join", code: normalizeCode(parts[1]) };
  if (parts[0] === "host" && parts[1]) return { name: "host", code: normalizeCode(parts[1]) };
  if (parts[0] === "play" && parts[1]) return { name: "play", code: normalizeCode(parts[1]) };
  return { name: "missing" };
}

function renderHome() {
  document.body.dataset.role = "static";
  document.body.dataset.phase = "home";
  const back = lastHost();
  app.innerHTML = `
    <main class="studio studio-narrow">
      <div class="marquee">
        <section class="board hero">
          <p class="eyebrow">Medicaid revenue recon · data engineering</p>
          ${wordmarkHTML("wordmark-hero")}
          <p class="deck">A 50-minute icebreaker for a small team on a Teams call. One person shares the host screen. Everyone else joins on a phone, with a name and a fun fact.</p>
          <div class="hero-actions">
            <button class="btn btn-gold" type="button" data-action="create-room">Host the show</button>
            <a class="btn btn-navy" href="/how-to">How to play</a>
          </div>
          ${back ? `<a class="text-link" href="/host/${esc(back)}">Return to ${esc(speakCode(back))}</a>` : ""}
          <div class="join-row">
            <label>Have a code?
              <input id="join-code" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="bright canoe" />
            </label>
            <button class="btn btn-navy" type="button" data-action="go-join">Join</button>
          </div>
          <p id="home-error" class="toast" hidden></p>
        </section>
      </div>
      ${disclaimerHTML()}
    </main>
  `;
}

function renderHowTo() {
  document.body.dataset.role = "static";
  document.body.dataset.phase = "howto";
  app.innerHTML = `
    <main class="studio studio-narrow">
      <a class="text-link" href="/">The Daily Recon</a>
      <div class="marquee">
        <section class="board howto">
          <p class="eyebrow">About a minute</p>
          <h1 class="prompt">How to play</h1>
          <ol class="steps">
            <li><span class="step-num">1</span><div><strong>One screen, many phones.</strong> The host shares this game in Teams. Everyone else opens the link or scans the QR code.</div></li>
            <li><span class="step-num">2</span><div><strong>Name and a fun fact.</strong> Something true and light: a hobby, a hometown quirk, a harmless hill you will die on.</div></li>
            <li><span class="step-num">3</span><div><strong>Answer on your phone.</strong> The shared screen shows the question, the countdown, and who has locked in.</div></li>
            <li><span class="step-num">4</span><div><strong>Eight rounds, about 50 minutes</strong> with a full crew. The host moves the show. The Close crowns a winner and gives everyone a title.</div></li>
          </ol>
          <h2>The rounds</h2>
          <ul class="round-list">
            <li><strong>Pick a Side.</strong> This or that. No wrong answers.</li>
            <li><strong>Warehouse Warmup.</strong> Snowflake and data engineering.</li>
            <li><strong>Query Bench.</strong> Everyday SQL.</li>
            <li><strong>Who Said It?</strong> Guess which teammate wrote each fun fact.</li>
            <li><strong>Claims &amp; Care.</strong> Public Medicaid and healthcare-finance facts.</li>
            <li><strong>Around the Table.</strong> Light general knowledge.</li>
            <li><strong>Holiday Window.</strong> A gentle turn through the winter holidays.</li>
            <li><strong>Lightning Close.</strong> A faster mix. Streaks matter.</li>
          </ul>
          <h2>Scoring</h2>
          <ul class="round-list">
            <li><strong>Trivia.</strong> 800 points, plus up to 500 for speed. A streak multiplies that, up to 2×. A miss sets the streak back to zero.</li>
            <li><strong>Pick a Side.</strong> 400 for answering, up to 250 for speed, and 250 more for siding with the majority.</li>
            <li><strong>Who Said It?</strong> Same as trivia for a correct guess. The author gets 150 and does not guess.</li>
            <li><strong>Ties</strong> go to whoever reached that score first.</li>
          </ul>
          <p class="sub">Your phone tells you how you did. The shared screen shows the answer, the room, and the leaderboard.</p>
        </section>
      </div>
      ${disclaimerHTML()}
    </main>
  `;
}

function renderJoin(code) {
  document.body.dataset.role = "player";
  document.body.dataset.phase = "join";
  const token = sessionStorage.getItem(playerKey(code));
  app.innerHTML = `
    <main class="studio studio-narrow">
      <a class="text-link" href="/">The Daily Recon</a>
      <section class="board join-board">
        <p class="eyebrow">Join the show</p>
        <h1 class="code-words">${esc(speakCode(code) || "Room code")}</h1>
        ${
          token
            ? `<p class="sub">This phone is already in the room.</p>
               <a class="btn btn-gold" href="/play/${esc(code)}">Back to the show</a>
               <button class="btn btn-ghost" type="button" data-action="switch-name" data-code="${esc(code)}">Use a different name</button>`
            : ""
        }
        <div class="stack" ${token ? "hidden" : ""} id="join-form">
          <label>Room code
            <input id="join-room" value="${esc(code)}" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" />
          </label>
          <label>Your name
            <input id="join-name" maxlength="18" autocomplete="nickname" placeholder="Priya" />
          </label>
          <label>A fun fact teammates could guess is you
            <textarea id="join-fact" maxlength="180" rows="3" placeholder="I meal-prep breakfast tacos and I will defend this."></textarea>
          </label>
          <p class="fine">Optional, and the best part of the game. Keep it light and work-friendly. Skip work secrets, and skip anything about a coworker.</p>
          <button class="btn btn-gold" type="button" data-action="join" data-code="${esc(code)}">I'm in</button>
          <p id="join-error" class="toast" hidden></p>
        </div>
      </section>
      ${disclaimerHTML()}
    </main>
  `;
  document.getElementById("join-name")?.focus();
}

function renderMissing() {
  document.body.dataset.role = "static";
  app.innerHTML = `
    <main class="studio studio-narrow">
      <section class="board">
        <h1 class="prompt">That page is off the books.</h1>
        <a class="btn btn-gold" href="/">Back to the show</a>
      </section>
    </main>
  `;
}

function bootHost(code) {
  document.body.dataset.role = "host";
  const token = sessionStorage.getItem(hostKey(code));
  if (!token) {
    app.innerHTML = `
      <main class="studio studio-narrow">
        <section class="board">
          <h1 class="prompt">The host screen stays on the computer that opened the room.</h1>
          <p class="sub">Ask for the join link if you are here to play.</p>
          <a class="btn btn-gold" href="/join/${esc(code)}">Join as a player</a>
          <a class="btn btn-navy" href="/">Host a new show</a>
        </section>
      </main>
    `;
    return;
  }
  connect({ role: "host", code, token });
}

function bootPlayer(code) {
  document.body.dataset.role = "player";
  const token = sessionStorage.getItem(playerKey(code));
  if (!token) {
    location.replace(`/join/${code}`);
    return;
  }
  connect({ role: "player", code, token });
}

function connect(auth) {
  app.innerHTML = `<main class="studio studio-narrow"><section class="board"><p class="deck">Connecting to the show…</p></section></main>`;
  socket = io();
  socket.on("connect", () => socket.emit("hello", auth));
  socket.on("state", applyState);
  socket.on("problem", (problem) => {
    app.innerHTML = `
      <main class="studio studio-narrow">
        <section class="board">
          <h1 class="prompt">${esc(problem.message || "The room did not load.")}</h1>
          <a class="btn btn-gold" href="/">Back to the start</a>
        </section>
      </main>
    `;
  });
}

function applyState(state) {
  current = state;
  clockOffset = state.serverNow - Date.now();
  document.title = `${state.codeLabel} · The Daily Recon`;
  document.body.dataset.role = state.you.role;
  document.body.dataset.phase = state.phase;
  const phaseChanged = shownPhase !== state.phase || shownRole !== state.you.role;
  if (phaseChanged) {
    banner = "";
    shownPhase = state.phase;
    shownRole = state.you.role;
    lastRevealKey = "";
    app.innerHTML = layout(state);
    if (state.phase === "finale") launchConfetti();
  }
  const live = document.getElementById("live");
  if (live) live.innerHTML = liveHTML(state);
  const facts = document.getElementById("fact-list");
  if (facts) facts.innerHTML = factsHTML(state.privateFacts || []);
  const revealKey = state.phase === "reveal" ? `${state.card?.overall || ""}:${state.card?.prompt || ""}` : "";
  if (revealKey && revealKey !== lastRevealKey) {
    lastRevealKey = revealKey;
    if (state.you.role === "player") playResultSound(state);
  }
}

function layout(state) {
  const tuner = state.phase === "lobby" && state.you.role === "host" ? tunerHTML(state) : "";
  return `
    <div class="studio">
      <div id="live"></div>
      ${tuner}
      ${disclaimerHTML()}
    </div>
    <canvas id="confetti" aria-hidden="true"></canvas>
  `;
}

function liveHTML(state) {
  if (state.you.role === "host") return hostLive(state);
  return playerLive(state);
}

function hostLive(state) {
  if (state.phase === "lobby") return hostLobby(state);
  if (state.phase === "intro") return introBlock(state);
  if (state.phase === "question" || state.phase === "reveal") return questionBlock(state);
  if (state.phase === "finale") return finaleBlock(state);
  return "";
}

function playerLive(state) {
  if (state.phase === "lobby") return playerLobby(state);
  if (state.phase === "intro") return introBlock(state);
  if (state.phase === "question" || state.phase === "reveal") return playerQuestion(state);
  if (state.phase === "finale") return playerFinale(state);
  return "";
}

function hostLobby(state) {
  const people = state.players
    .map(
      (player) => `
      <li class="person">
        <span class="avatar ${player.connected ? "" : "is-dim"}">${esc(initials(player.name))}</span>
        <span class="person-name">${esc(player.name)}</span>
        <span class="fact-flag">${player.hasFact ? "Fact in" : "No fact yet"}</span>
        <button class="text-button" type="button" data-action="remove" data-player-id="${esc(player.id)}">Remove</button>
      </li>`,
    )
    .join("");
  return `
    ${topbar(state)}
    ${toastHTML()}
    <div class="lobby-grid">
      <section class="board code-card">
        <p class="eyebrow">Tell the room this code</p>
        <h1 class="code-words">${esc(state.codeLabel)}</h1>
        <div class="qr-row">
          <img class="qr" alt="" src="/rooms/${esc(state.code)}/qr.svg" width="168" height="168" />
          <div>
            <p class="sub">Scan to join, or open the link on a phone.</p>
            <button class="btn btn-navy" type="button" data-action="copy-link">Copy join link</button>
            <button class="btn btn-ghost" type="button" data-action="copy-code">Copy code</button>
          </div>
        </div>
        <p class="fine">Share this window in Teams. The join link is the one people open. This tab keeps the controls.</p>
      </section>
      <section class="board">
        <p class="eyebrow">Read this once</p>
        <h2 class="section-title">How this works</h2>
        <ol class="steps">
          <li><span class="step-num">1</span><div>Join on your phone. Scan the code. Add your name and one fun fact.</div></li>
          <li><span class="step-num">2</span><div>This window stays on the call. Answers happen on your phone.</div></li>
          <li><span class="step-num">3</span><div>Faster correct answers score more. Streaks multiply. Pick a Side has no wrong answer.</div></li>
          <li><span class="step-num">4</span><div>I will move the rounds. About ${state.estimateMin} minutes, then The Close.</div></li>
        </ol>
        <div class="roster-head">
          <h2 class="section-title">In the room</h2>
          <span>${state.players.length} / 10</span>
        </div>
        ${state.warnings.map((warning) => `<p class="warn">${esc(warning)}</p>`).join("")}
        <ul class="roster">${people || `<li class="person empty">Names land here as people join.</li>`}</ul>
        <button class="btn btn-gold btn-start" type="button" data-action="start" ${state.players.length ? "" : "disabled"}>Start the show</button>
      </section>
    </div>
  `;
}

function playerLobby(state) {
  const people = state.players
    .map(
      (player) => `
      <li class="person">
        <span class="avatar">${esc(initials(player.name))}</span>
        <span class="person-name">${esc(player.name)}${player.id === state.you.id ? " · you" : ""}</span>
      </li>`,
    )
    .join("");
  return `
    ${playerBar(state)}
    <section class="board">
      <p class="eyebrow">You're in, ${esc(state.you.name)}</p>
      <h1 class="prompt prompt-small">Eyes on the shared screen.</h1>
      <p class="sub">${esc(state.codeLabel)} · about ${state.estimateMin} minutes</p>
      ${state.you.funFact ? `<p class="fact-echo">Your fact: ${esc(state.you.funFact)}</p>` : `<p class="fine">You can still play. Who Said It? uses the facts people chose to share.</p>`}
      <ul class="roster">${people}</ul>
    </section>
    ${dock(state)}
  `;
}

function introBlock(state) {
  const intro = state.intro;
  return `
    ${state.you.role === "host" ? topbar(state) : playerBar(state)}
    <div class="marquee">
      <section class="board intro-board">
        <p class="eyebrow">Round ${intro.roundNumber} of ${intro.roundTotal}</p>
        <h1 class="prompt">${esc(intro.title)}</h1>
        <p class="blurb">${esc(intro.blurb)}</p>
        <p class="sub">${intro.questionCount} question${intro.questionCount === 1 ? "" : "s"} in this round</p>
      </section>
    </div>
    ${state.you.role === "host" ? controlsHTML(state) : `<p class="eyes">Answers stay on your phone. ${esc(state.you.name)}, you're ${ordinal(state.you.rank)}.</p>${dock(state)}`}
  `;
}

function questionBlock(state) {
  return `
    ${topbar(state)}
    <div class="host-grid">
      <div class="marquee">
        <section class="board">
          <div class="board-top">
            <p class="eyebrow">${esc(boardKicker(state.card))}</p>
            <p class="q-index">${state.card.number} of ${state.card.roundCount}</p>
          </div>
          <h1 class="prompt ${state.card.quote ? "is-quote" : ""}">${quote(state.card)}</h1>
          ${state.reveal ? revealLine(state) : ""}
          ${choicesHTML(state, false)}
          ${state.reveal?.explanation ? `<p class="explain">${esc(state.reveal.explanation)}</p>` : ""}
          ${state.reveal?.split ? splitHTML(state) : ""}
        </section>
      </div>
      <aside class="side">
        ${state.phase === "question" ? ringHTML() : ""}
        <p class="in-count">${inCount(state)}</p>
        ${pipsHTML(state)}
        ${leaderHTML(state)}
      </aside>
    </div>
    ${controlsHTML(state)}
  `;
}

function playerQuestion(state) {
  const card = state.card;
  const reveal = state.reveal;
  if (state.phase === "question" && card.youAreAuthor) {
    return `
      ${playerBar(state)}
      ${timebarHTML()}
      <section class="board author-wait">
        <p class="eyebrow">Who said this?</p>
        <h1 class="prompt prompt-small is-quote">${quote(card)}</h1>
        <p class="blurb">This fact is yours. No guess on this one. A spotlight bonus lands when the answer flips.</p>
      </section>
      ${dock(state)}
    `;
  }
  return `
    ${playerBar(state)}
    ${state.phase === "question" ? timebarHTML() : ""}
    ${toastHTML()}
    <section class="player-q">
      <p class="eyebrow">${esc(card.eyebrow)}</p>
      <h1 class="prompt prompt-small ${card.quote ? "is-quote" : ""}">${quote(card)}</h1>
      ${reveal ? playerResult(state) : ""}
      ${choicesHTML(state, true)}
      ${reveal?.explanation ? `<p class="explain">${esc(reveal.explanation)}</p>` : ""}
      ${reveal?.split ? splitHTML(state) : ""}
      ${card.yourChoice != null && state.phase === "question" ? `<p class="eyes">Locked in. Eyes up.</p>` : ""}
    </section>
    ${dock(state)}
  `;
}

function finaleBlock(state) {
  const rows = state.finale?.rows || [];
  return `
    ${topbar(state)}
    <section class="finale">
      <p class="eyebrow">The Close</p>
      <h1 class="prompt">The books are in.</h1>
      <div class="podium">${podiumHTML(rows)}</div>
      <ol class="finale-list">
        ${rows
          .map(
            (row) => `
          <li>
            <span class="lb-rank">${row.rank}</span>
            <span>
              <strong>${esc(row.name)}</strong>
              <em>${esc(row.title)}</em>
              <small>${esc(statsLine(row))}</small>
              ${badgesHTML(row)}
            </span>
            <b>${num(row.score)}</b>
          </li>`,
          )
          .join("")}
      </ol>
      <button class="btn btn-gold" type="button" data-action="reset">Run it back</button>
    </section>
  `;
}

function playerFinale(state) {
  const rows = state.finale?.rows || [];
  const mine = rows.find((row) => row.id === state.you.id);
  return `
    ${playerBar(state)}
    <section class="board your-finish">
      <p class="eyebrow">You finished ${mine ? ordinal(mine.rank) : ""}</p>
      <h1 class="prompt">${esc(mine?.title || "On the books")}</h1>
      <p class="blurb">${esc(mine?.tagline || "")}</p>
      <p class="result-points">${num(mine?.score || 0)}</p>
      <p class="sub">${esc(mine ? statsLine(mine) : "")}</p>
      ${badgesHTML(mine)}
    </section>
    <ol class="finale-list compact">
      ${rows
        .map(
          (row) => `
        <li class="${row.id === state.you.id ? "is-you" : ""}">
          <span class="lb-rank">${row.rank}</span>
          <span><strong>${esc(row.name)}</strong><em>${esc(row.title)}</em></span>
          <b>${num(row.score)}</b>
        </li>`,
        )
        .join("")}
    </ol>
    <p class="eyes">The host can run it back with the same crew.</p>
    ${dock(state)}
  `;
}

function topbar(state) {
  const pips = (state.roundPips || [])
    .map((pip) => `<span class="rpip is-${pip.status}">${esc(pip.title)}</span>`)
    .join("");
  const label =
    state.phase === "question" || state.phase === "reveal"
      ? `${esc(state.card.roundTitle)} · ${state.card.overall} / ${state.card.overallTotal}`
      : state.phase === "intro"
        ? esc(state.intro.title)
        : state.phase === "lobby"
          ? "Lobby"
          : "The Close";
  return `
    <header class="topbar">
      ${wordmarkHTML("")}
      <div class="rpips">${pips}</div>
      <div class="top-meta">
        <span class="onair ${state.phase === "lobby" ? "is-lobby" : ""}">${state.phase === "lobby" ? "Lobby" : "On air"}</span>
        <span class="remain">${esc(label)}${state.remainingMin ? ` · about ${state.remainingMin} min left` : ""}</span>
      </div>
    </header>
  `;
}

function playerBar(state) {
  return `
    <header class="player-bar">
      ${wordmarkHTML("wordmark-small")}
      <span>${esc(state.codeLabel)}</span>
    </header>
  `;
}

function controlsHTML(state) {
  const paused = state.card?.pausedRemainingMs != null;
  return `
    <div class="controls">
      <p class="hint"><kbd>Space</kbd> moves the show. <kbd>P</kbd> pauses.</p>
      <div class="control-buttons">
        ${state.phase === "question" ? `<button class="btn btn-ghost" type="button" data-action="pause">${paused ? "Resume" : "Pause"}</button>` : ""}
        ${state.phase === "question" ? `<button class="btn btn-ghost" type="button" data-action="skip">Skip</button>` : ""}
        <button class="btn btn-ghost" type="button" data-action="end">End show</button>
        <button class="btn btn-gold" type="button" data-action="advance">${esc(state.primaryLabel || "Next")}</button>
      </div>
    </div>
  `;
}

function choicesHTML(state, interactive) {
  const card = state.card;
  const reveal = state.reveal;
  const countClass = card.choices.length > 4 ? "count-many" : `count-${card.choices.length}`;
  const locked = !interactive || state.phase !== "question" || card.yourChoice != null || card.youAreAuthor;
  return `
    <div class="choices ${countClass}">
      ${card.choices
        .map((label, index) => {
          const letter = card.kind === "trivia" ? String.fromCharCode(65 + index) : "";
          const correct = reveal && !reveal.skipped && reveal.correctIndexes?.includes(index);
          const yours = card.yourChoice === index;
          const dim = reveal && !reveal.skipped && reveal.correctIndexes?.length && !correct;
          const cls = `choice${correct ? " is-correct" : ""}${dim ? " is-dim" : ""}${yours ? " is-yours" : ""}${yours && reveal && reveal.yourCorrect === false ? " is-wrong" : ""}`;
          const inner = `${letter ? `<span class="letter">${letter}</span>` : ""}<span class="choice-label">${esc(label)}</span>${correct ? `<span class="mark">Correct</span>` : ""}`;
          if (!interactive) return `<div class="${cls}">${inner}</div>`;
          return `<button class="${cls}" type="button" data-action="pick" data-choice-index="${index}" ${locked ? "disabled" : ""}>${inner}</button>`;
        })
        .join("")}
    </div>
  `;
}

function ringHTML() {
  return `
    <div class="ring-wrap" aria-live="polite">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ring-track" cx="60" cy="60" r="52"></circle>
        <circle id="time-arc" class="ring-value" cx="60" cy="60" r="52"></circle>
      </svg>
      <div class="ring-num" id="time-num">–</div>
      <div class="ring-label" id="time-label">seconds</div>
    </div>
  `;
}

function timebarHTML() {
  return `<div class="timebar" aria-hidden="true"><div id="time-fill"></div></div><p class="time-readout" id="time-num">–</p>`;
}

function pipsHTML(state) {
  return `
    <ul class="pips">
      ${state.players
        .map(
          (player) => `
        <li class="pip is-${player.seat}">
          <span class="avatar">${esc(initials(player.name))}</span>
          <span class="pip-name">${esc(player.name)}</span>
        </li>`,
        )
        .join("")}
    </ul>
  `;
}

function leaderHTML(state) {
  return `
    <ol class="lb">
      ${state.leaderboard
        .map(
          (row) => `
        <li class="lb-row">
          <span class="lb-rank">${row.rank}</span>
          <span class="lb-name">${esc(row.name)}${row.streak >= 2 ? `<i class="streak">${row.streak}</i>` : ""}</span>
          <span class="lb-score">${num(row.score)}${row.delta ? `<b class="lb-delta">+${num(row.delta)}</b>` : ""}</span>
        </li>`,
        )
        .join("")}
    </ol>
  `;
}

function revealLine(state) {
  const reveal = state.reveal;
  if (reveal.skipped) return `<p class="reveal-line">Skipped. No points on this one.</p>`;
  if (state.card.kind === "thisorthat") return `<p class="reveal-line">${reveal.answerCount} answered.</p>`;
  return `<p class="reveal-line">${reveal.rightCount} right · ${reveal.answerCount} answered</p>`;
}

function playerResult(state) {
  const reveal = state.reveal;
  let kicker = "The clock won";
  if (reveal.skipped) kicker = "Skipped";
  else if (reveal.spotlight) kicker = "Your spotlight";
  else if (state.card.kind === "thisorthat" && reveal.yourCorrect) kicker = "With the room";
  else if (state.card.kind === "thisorthat" && reveal.answered) kicker = "Bold choice";
  else if (reveal.yourCorrect) kicker = "In the books";
  else if (reveal.answered) kicker = "Not this one";
  const points = reveal.yourDelta ? `+${num(reveal.yourDelta)}` : "No points";
  const streak = streakLabel(state.you.streak);
  return `
    <div class="result ${reveal.yourCorrect ? "is-good" : ""}">
      <div class="result-kicker">${kicker}</div>
      <div class="result-points">${points}</div>
      ${streak ? `<div class="result-streak">${streak}</div>` : ""}
    </div>
  `;
}

function splitHTML(state) {
  const counts = state.reveal.split || [];
  const total = counts.reduce((sum, count) => sum + count, 0) || 1;
  return `
    <div class="split">
      ${state.card.choices
        .map((label, index) => {
          const count = counts[index] || 0;
          return `
          <div class="split-row">
            <span>${esc(label)}</span>
            <span>${count}</span>
            <div class="split-track"><div style="width:${Math.round((count / total) * 100)}%"></div></div>
          </div>`;
        })
        .join("")}
    </div>
  `;
}

function podiumHTML(rows) {
  const byRank = Object.fromEntries(rows.map((row) => [row.rank, row]));
  let order = [];
  if (rows.length === 1) order = [byRank[1]];
  else if (rows.length === 2) order = [byRank[2], byRank[1]];
  else order = [byRank[2], byRank[1], byRank[3]].filter(Boolean);
  return order
    .map((row) => {
      if (!row) return "";
      return `
      <article class="pod pod-${row.rank}">
        <p class="pod-rank">${ordinal(row.rank)}</p>
        <h2>${esc(row.name)}</h2>
        <p class="pod-title">${esc(row.title)}</p>
        <p class="pod-score">${num(row.score)}</p>
        <p class="fine">${esc(row.tagline)}</p>
        ${badgesHTML(row)}
      </article>`;
    })
    .join("");
}

function badgesHTML(row) {
  if (!row?.badges?.length) return "";
  return `<p class="badges">${row.badges.map((badge) => `<span>${esc(badge)}</span>`).join("")}</p>`;
}

function dock(state) {
  return `
    <footer class="dock">
      <div><span>Score</span><strong>${num(state.you.score)}</strong></div>
      <div><span>Streak</span><strong>${state.you.streak || "–"}</strong></div>
      <div><span>Place</span><strong>${state.you.rank ? ordinal(state.you.rank) : "–"}</strong></div>
      <button class="sound ${soundOn ? "is-on" : ""}" type="button" data-action="sound" aria-pressed="${soundOn}">Sound</button>
    </footer>
  `;
}

function tunerHTML(state) {
  const editor = state.editor;
  if (!editor) return "";
  return `
    <details class="tuner" id="tuner">
      <summary>Tune the show before you start</summary>
      <div class="tuner-body">
        <p class="fine">Turn questions off, edit the wording, or add your own. The top of this page is the part to share. Fun facts live down here so the shared screen stays a surprise.</p>
        <div class="tuner-actions">
          <button class="btn btn-navy" type="button" data-action="save">Save edits</button>
          <button class="btn btn-ghost" type="button" data-action="restore">Restore original questions</button>
          <button class="btn btn-ghost" type="button" data-action="add-question">Add a question</button>
        </div>
        <div class="round-settings">
          ${editor.rounds
            .map(
              (round) => `
            <div class="round-row" data-round-id="${esc(round.id)}">
              <div>
                <strong>${esc(round.title)}</strong>
                <p>${esc(round.blurb)}</p>
              </div>
              <label>Questions
                <input data-field="count" type="number" min="0" max="${round.max}" value="${round.count}" />
              </label>
              <label>Seconds
                <input data-field="seconds" type="number" min="8" max="45" value="${round.seconds}" />
              </label>
            </div>`,
            )
            .join("")}
        </div>
        <h2 class="section-title">Private fact check</h2>
        <p class="fine">Scroll back to the top before the room looks at this window.</p>
        <ul id="fact-list" class="fact-list"></ul>
        <h2 class="section-title">Question cards</h2>
        <div id="q-list">${questionsHTML(editor.questions)}</div>
      </div>
    </details>
  `;
}

function questionsHTML(questions) {
  return questions.map((question) => questionCardHTML(question)).join("");
}

function questionCardHTML(question) {
  const custom = String(question.id).startsWith("custom-");
  const side = question.category === "thisorthat";
  const catSelect = custom
    ? `<select data-cat>${CATEGORIES.map(
        ([id, label]) => `<option value="${id}" ${question.category === id ? "selected" : ""}>${label}</option>`,
      ).join("")}</select>`
    : `<span class="pill">${esc(labelFor(question.category))}</span>`;
  const rows = question.choices
    .map((choice, index) => {
      if (side) {
        return `<label class="choice-edit"><input data-choice value="${esc(choice)}" maxlength="180" /></label>`;
      }
      return `
        <label class="choice-edit">
          <input type="radio" name="c-${esc(question.id)}" data-correct ${index === question.correctIndex ? "checked" : ""} />
          <input data-choice value="${esc(choice)}" maxlength="180" />
        </label>`;
    })
    .join("");
  return `
    <article class="q-card" data-qid="${esc(question.id)}" data-category="${esc(question.category)}">
      <div class="q-top">
        <input class="enabled" type="checkbox" ${question.enabled ? "checked" : ""} aria-label="Include question" />
        ${catSelect}
        <input class="q-prompt" value="${esc(question.prompt)}" maxlength="280" placeholder="Question prompt" />
        ${custom ? `<button class="text-button" type="button" data-action="delete-question">Remove</button>` : ""}
      </div>
      <div class="q-body">
        ${rows}
        <label class="explain-label">Line for the reveal
          <input class="q-explain" value="${esc(question.explanation || "")}" maxlength="500" />
        </label>
      </div>
    </article>
  `;
}

function factsHTML(facts) {
  if (!facts.length) return `<li class="fine">No facts yet.</li>`;
  return facts
    .map(
      (fact) => `
      <li>
        <strong>${esc(fact.name)}</strong>
        <span>${fact.funFact ? esc(fact.funFact) : "No fact yet"}</span>
      </li>`,
    )
    .join("");
}

function onClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === "create-room") return createRoom(button);
  if (action === "go-join") return goJoin();
  if (action === "join") return submitJoin(button.dataset.code);
  if (action === "switch-name") {
    sessionStorage.removeItem(playerKey(button.dataset.code));
    location.reload();
    return;
  }
  if (action === "copy-link") return copyText(`${location.origin}/join/${current.code}`, "Join link copied.");
  if (action === "copy-code") return copyText(current.codeLabel, "Code copied.");
  if (action === "start") return startShow();
  if (action === "save") return saveEdits();
  if (action === "restore") return restoreBank();
  if (action === "add-question") return addQuestion();
  if (action === "delete-question") {
    button.closest(".q-card")?.remove();
    return;
  }
  if (action === "advance") return hostAdvance();
  if (action === "pause") return hostPause();
  if (action === "skip") return emitAck("skip").then(showAck);
  if (action === "end") {
    if (confirm("End the show and open the scores?")) emitAck("end").then(showAck);
    return;
  }
  if (action === "reset") return emitAck("reset").then(showAck);
  if (action === "remove") return emitAck("remove", { playerId: button.dataset.playerId }).then(showAck);
  if (action === "pick") return pick(Number(button.dataset.choiceIndex), button);
  if (action === "sound") {
    soundOn = !soundOn;
    sessionStorage.setItem("recon-sound", soundOn ? "on" : "off");
    button.classList.toggle("is-on", soundOn);
    button.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) blip(520, 0.08);
  }
}

function onKey(event) {
  if (event.target.closest("input, textarea, select")) {
    if (event.key === "Enter" && event.target.id === "join-code") {
      event.preventDefault();
      goJoin();
    }
    return;
  }
  if (document.body.dataset.role !== "host" || !current) return;
  if ((event.key === " " || event.key === "Enter") && current.phase !== "lobby" && current.phase !== "finale") {
    event.preventDefault();
    hostAdvance();
  } else if ((event.key === "p" || event.key === "P") && current.phase === "question") {
    event.preventDefault();
    hostPause();
  }
}

async function createRoom(button) {
  button.disabled = true;
  try {
    const response = await fetch("/api/rooms", { method: "POST" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not open a room.");
    sessionStorage.setItem(hostKey(data.code), data.hostToken);
    sessionStorage.setItem("recon-last-host", data.code);
    location.href = `/host/${data.code}`;
  } catch (error) {
    button.disabled = false;
    const slot = document.getElementById("home-error");
    if (slot) {
      slot.hidden = false;
      slot.textContent = error.message;
    }
  }
}

function goJoin() {
  const code = normalizeCode(document.getElementById("join-code")?.value || "");
  const slot = document.getElementById("home-error");
  if (!code || !code.includes("-")) {
    if (slot) {
      slot.hidden = false;
      slot.textContent = "Enter the two-word code from the host screen.";
    }
    return;
  }
  location.href = `/join/${code}`;
}

async function submitJoin(fallbackCode) {
  const code = normalizeCode(document.getElementById("join-room")?.value || fallbackCode || "");
  const name = document.getElementById("join-name")?.value || "";
  const funFact = document.getElementById("join-fact")?.value || "";
  const slot = document.getElementById("join-error");
  try {
    const response = await fetch(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, funFact }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not join.");
    sessionStorage.setItem(playerKey(data.code), data.playerToken);
    location.href = `/play/${data.code}`;
  } catch (error) {
    if (slot) {
      slot.hidden = false;
      slot.textContent = error.message;
    }
  }
}

async function startShow() {
  const setup = readSetup();
  if (!setup.ok) return setBanner(setup.error);
  const saved = await emitAck("configure", { rounds: setup.rounds, questions: setup.questions });
  if (!saved.ok) return setBanner(saved.error || "Could not save the questions.");
  const started = await emitAck("start");
  if (!started.ok) setBanner(started.error || "Could not start.");
}

async function saveEdits() {
  const setup = readSetup();
  if (!setup.ok) return setBanner(setup.error);
  const saved = await emitAck("configure", { rounds: setup.rounds, questions: setup.questions });
  setBanner(saved.ok ? "Edits saved on this room." : saved.error || "Could not save.");
}

async function restoreBank() {
  const response = await fetch("/api/bank");
  const data = await response.json();
  const list = document.getElementById("q-list");
  if (list) list.innerHTML = questionsHTML(data.questions);
  for (const round of data.settings.rounds) {
    const row = document.querySelector(`[data-round-id="${round.id}"]`);
    if (!row) continue;
    row.querySelector("[data-field=count]").value = round.count;
    row.querySelector("[data-field=seconds]").value = round.seconds;
  }
  setBanner("Original questions are back on this screen. Save or start to keep them.");
}

function addQuestion() {
  const list = document.getElementById("q-list");
  if (!list) return;
  const id = `custom-${Math.random().toString(16).slice(2, 10)}`;
  list.insertAdjacentHTML(
    "afterbegin",
    questionCardHTML({
      id,
      category: "snowflake",
      prompt: "",
      choices: ["", "", "", ""],
      correctIndex: 0,
      explanation: "",
      enabled: true,
    }),
  );
  list.querySelector(".q-prompt")?.focus();
}

function readSetup() {
  const rounds = [...document.querySelectorAll("[data-round-id]")].map((row) => ({
    id: row.dataset.roundId,
    count: row.querySelector("[data-field=count]").value,
    seconds: row.querySelector("[data-field=seconds]").value,
  }));
  const questions = [];
  for (const card of document.querySelectorAll(".q-card")) {
    const select = card.querySelector("[data-cat]");
    const category = select ? select.value : card.dataset.category;
    const prompt = card.querySelector(".q-prompt").value.trim();
    if (!prompt && card.dataset.qid.startsWith("custom-")) continue;
    if (prompt.length < 8) return { ok: false, error: "Every question needs a prompt of at least a few words." };
    const pairs = [...card.querySelectorAll("[data-choice]")].map((input) => ({
      value: input.value.trim(),
      correct: Boolean(input.closest("label")?.querySelector("[data-correct]")?.checked),
    }));
    const kept = pairs.filter((pair) => pair.value);
    if (kept.length < 2) return { ok: false, error: "Each question needs at least two answers." };
    let correctIndex = null;
    if (category !== "thisorthat") {
      correctIndex = kept.findIndex((pair) => pair.correct);
      if (correctIndex < 0) return { ok: false, error: "Mark the correct answer on each trivia question." };
    }
    questions.push({
      id: card.dataset.qid,
      category,
      prompt,
      choices: kept.map((pair) => pair.value),
      correctIndex,
      explanation: card.querySelector(".q-explain")?.value || "",
      enabled: card.querySelector(".enabled").checked,
    });
  }
  if (!questions.length) return { ok: false, error: "Keep at least one question." };
  return { ok: true, rounds, questions };
}

async function hostAdvance() {
  showAck(await emitAck("advance"));
}

async function hostPause() {
  const paused = current?.card?.pausedRemainingMs != null;
  showAck(await emitAck(paused ? "resume" : "pause"));
}

async function pick(index, button) {
  if (!current || current.phase !== "question" || current.card.youAreAuthor || current.card.yourChoice != null) return;
  button.classList.add("is-yours");
  button.disabled = true;
  const result = await emitAck("answer", { choice: index });
  if (!result.ok && !result.already) {
    button.classList.remove("is-yours");
    setBanner(result.error || "That answer did not land.");
    return;
  }
  if (soundOn) blip(660, 0.08);
  if (navigator.vibrate) navigator.vibrate(12);
}

function showAck(result) {
  if (result && result.ok === false && result.error) setBanner(result.error);
}

function emitAck(event, payload = {}) {
  return new Promise((resolve) => {
    if (!socket) return resolve({ ok: false, error: "Not connected." });
    const timer = setTimeout(() => resolve({ ok: false, error: "The show did not answer. Check your connection." }), 6000);
    socket.emit(event, payload, (result) => {
      clearTimeout(timer);
      resolve(result || { ok: false });
    });
  });
}

function loop() {
  paintTime();
  requestAnimationFrame(loop);
}

function paintTime() {
  if (!current || current.phase !== "question" || !current.card) return;
  const card = current.card;
  const remaining =
    card.pausedRemainingMs != null
      ? card.pausedRemainingMs
      : card.endsAt
        ? Math.max(0, card.endsAt - (Date.now() + clockOffset))
        : 0;
  const total = card.seconds * 1000;
  const shown = Math.min(card.seconds, Math.max(0, Math.ceil(remaining / 1000 - 1e-9)));
  const numEl = document.getElementById("time-num");
  const arc = document.getElementById("time-arc");
  const fill = document.getElementById("time-fill");
  const wrap = document.querySelector(".ring-wrap");
  const label = document.getElementById("time-label");
  if (numEl) numEl.textContent = String(shown);
  if (label) label.textContent = card.pausedRemainingMs != null ? "paused" : "seconds";
  if (wrap) {
    wrap.classList.toggle("is-urgent", shown <= 5 && card.pausedRemainingMs == null);
    wrap.classList.toggle("is-paused", card.pausedRemainingMs != null);
  }
  const ratio = total ? Math.max(0, Math.min(1, remaining / total)) : 0;
  if (arc) arc.style.strokeDashoffset = String(CIRC * (1 - ratio));
  if (fill) {
    fill.style.width = `${ratio * 100}%`;
    fill.classList.toggle("is-urgent", shown <= 5 && card.pausedRemainingMs == null);
  }
  if (shown === 0) {
    document.querySelectorAll("[data-action=pick]").forEach((btn) => {
      btn.disabled = true;
    });
  }
  if (
    shown !== lastSec &&
    shown <= 3 &&
    shown > 0 &&
    card.pausedRemainingMs == null &&
    soundOn &&
    current.you.role === "player"
  ) {
    blip(480, 0.05, "square", 0.03);
  }
  lastSec = shown;
}

function playResultSound(state) {
  if (!soundOn || !state.reveal) return;
  if (state.reveal.spotlight || state.reveal.yourCorrect) {
    blip(523, 0.09);
    setTimeout(() => blip(659, 0.12), 90);
  } else if (state.reveal.answered) {
    blip(196, 0.14, "triangle", 0.04);
  }
}

function blip(freq, dur, type = "sine", gain = 0.05) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.value = gain;
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  osc.start();
  amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  osc.stop(audioCtx.currentTime + dur);
}

function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("confetti");
  if (!canvas || canvas.dataset.ran === "1") return;
  canvas.dataset.ran = "1";
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  const colors = ["#e2b657", "#f7f4ee", "#7ec8e8", "#024069", "#1a6fb5", "#0e6e67"];
  const pieces = Array.from({ length: 110 }, () => ({
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height * 0.5,
    r: (4 + Math.random() * 7) * dpr,
    v: (1.6 + Math.random() * 3.2) * dpr,
    w: Math.random() * 0.2 + 0.04,
    a: Math.random() * Math.PI,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const start = performance.now();
  function frame(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const piece of pieces) {
      piece.y += piece.v;
      piece.x += Math.sin(piece.a) * dpr;
      piece.a += piece.w;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.a);
      ctx.fillStyle = piece.c;
      ctx.fillRect(-piece.r, -piece.r / 2, piece.r * 2, piece.r);
      ctx.restore();
    }
    if (time - start < 4200) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}

function copyText(value, message) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).then(
      () => setBanner(message),
      () => setBanner(value),
    );
  } else setBanner(value);
}

function setBanner(message) {
  banner = message || "";
  const el = document.getElementById("toast");
  if (el) {
    el.hidden = !banner;
    el.textContent = banner;
    return;
  }
  if (current) applyState(current);
}

function toastHTML() {
  return `<p id="toast" class="toast" role="status" ${banner ? "" : "hidden"}>${esc(banner)}</p>`;
}

function wordmarkHTML(extra) {
  return `<div class="wordmark ${extra}"><span class="wm-kicker">The Daily</span><span class="wm-title">Recon</span></div>`;
}

function disclaimerHTML() {
  return `<p class="disclaimer">Unofficial team icebreaker. Not a Centene product. Public trivia only — no member, patient, or internal data.</p>`;
}

function boardKicker(card) {
  if (card.kind === "thisorthat" || card.kind === "fact") return card.roundTitle;
  return `${card.eyebrow} · ${card.roundTitle}`;
}

function quote(card) {
  return card.quote ? `“${esc(card.prompt)}”` : esc(card.prompt);
}

function inCount(state) {
  if (state.phase !== "question") return "Scores";
  const inside = state.players.filter((player) => player.seat === "in").length;
  return `${inside} of ${state.players.length} in`;
}

function statsLine(row) {
  const bits = [`${row.correctCount} correct`, `best streak ${row.bestStreak}`];
  if (row.fastestMs != null) bits.push(`fastest ${(row.fastestMs / 1000).toFixed(1)}s`);
  return bits.join(" · ");
}

function streakLabel(streak) {
  if (!streak || streak < 2) return "";
  const mult = Math.min(2, 1 + (streak - 1) * 0.25);
  return `Streak ${Number(mult.toFixed(2))}×`;
}

function ordinal(rank) {
  const n = Number(rank);
  const mod = n % 100;
  if (mod >= 11 && mod <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function initials(name) {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

function labelFor(category) {
  return CATEGORIES.find((item) => item[0] === category)?.[1] || category;
}

function normalizeCode(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function speakCode(code) {
  return String(code || "")
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function num(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function hostKey(code) {
  return `recon-host-${code}`;
}

function playerKey(code) {
  return `recon-player-${code}`;
}

function lastHost() {
  const code = sessionStorage.getItem("recon-last-host");
  if (!code || !sessionStorage.getItem(hostKey(code))) return null;
  return code;
}
