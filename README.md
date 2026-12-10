# The Daily Recon

A 20-minute icebreaker for a small team on a Microsoft Teams call. One person shares the host screen. Everyone else joins on a phone, types a name and a fun fact, and answers from there.

It was made for a Medicaid revenue reconciliation data team that lives in Snowflake. The palette nods at that navy-and-warm-gray world. The gold is game-show lighting. This is an unofficial team game. It is not a Centene product, and it does not use the Centene logo. The trivia uses public facts only. Keep member data, patient data, and internal numbers out of custom questions and fun facts.

Five rounds, built for a room of up to 10 people:

1. **Pick a Side** — this or that. There is no wrong answer.
2. **Warehouse Warmup** — Snowflake and data engineering.
3. **Who Said It?** — guess which teammate wrote each fun fact.
4. **Claims & Care** — public Medicaid and healthcare-finance questions.
5. **Lightning Close** — a faster mix.

The built-in bank has **72 questions** (17 this-or-that, 23 Snowflake, 13 data engineering, 19 Medicaid and healthcare finance). A normal game uses a slice of them, so a second run the same day stays fresh. The host can turn questions off, edit them, or add their own before the show starts.

![Host lobby with the room code, QR code, and a one-minute how to play](docs/host-lobby.png)

![Host screen during a question: the board, the countdown, and who has answered](docs/host-question.png)

![A player's phone, with large answer buttons and their score](docs/player-question.png)

![The Close, with a podium and a title for everyone](docs/host-finale.png)

## Host guide

This is the whole job. You share one browser window and press Next. You can also join from your own phone if you want to play.

### Before the meeting

1. Open the site on the computer you will share.
2. Choose **Host the show**. Leave that tab open for the whole meeting.
3. A two-word room code and a QR code appear, something like **Jolly Island**. That is what the team uses.
4. Optional: open **Tune the show before you start**. You can change how many questions are in each round, turn a question off, edit the wording, or add one of your own. Choose **Save edits** if you want those changes to survive a refresh.
5. In Teams, share the browser window. The top of the page is the part to share. Fun facts and the question editor sit inside **Tune the show**, lower on the page. Scroll back to the top before people are looking.

### What to say when people arrive

"Grab your phone, scan the QR code, and join. Add your name and a fun fact about you — a hobby, a hometown quirk, something light. Then watch this screen. You'll answer on your phone. Most rooms finish in 15 to 20 minutes."

Put the join link in the Teams chat as well, for anyone who would rather type than scan. **Copy join link** puts it on your clipboard.

Wait until the names show up under **In the room**. Three or more people make Who Said It? much more fun. The round needs two fun facts before it will run.

If a name or a fact should not be on a work call, choose **Remove** before you start. The fact text is in **Tune the show**, under **Private fact check**.

### While you play

You drive. Players answer on their phones. The shared screen shows the question, the countdown, who has locked an answer in, the reveal, and the scores. It does not stamp a red mark on anyone who missed.

Press the gold button to move on. The label changes: **Start round**, **Show answer**, **Next question**, **Next round**, **The Close**.

- The spacebar does the same thing as that gold button.
- **P** pauses a countdown. Press it again to resume.
- **Show answer** ends a question early, once the room has had its laugh or its debate.
- **Skip** drops the current question and leaves the scores alone.
- **End show** jumps straight to the scores.

The rounds, in order:

| Round | What happens |
| --- | --- |
| Pick a Side | Quick preferences. Points for answering, a little more for speed, and a bonus for landing with the majority. |
| Warehouse Warmup | Snowflake features and pipeline craft. Correct answers score. Faster answers score more. |
| Who Said It? | The fun facts from the lobby. Guess the teammate. The author does not guess. |
| Claims & Care | Public Medicaid and healthcare-finance language. |
| Lightning Close | A shorter clock. Streaks are worth protecting. |

### Scoring, if someone asks

- **Trivia:** 800 points, plus up to 500 for speed. A streak multiplies that: 1.25×, 1.5×, 1.75×, then 2×. A miss sets the streak back to zero.
- **Pick a Side:** 400 for answering, up to 250 for speed, and 250 more for siding with the majority. Streaks sit this round out.
- **Who Said It?:** same as trivia for a correct guess. The author gets 150 for the spotlight.
- **Ties** go to whoever reached that score first.

### The ending

**The Close** is a podium and a title for everyone, from Zero Variance on down. Leave it up and let people react. **Run it back** keeps the same players and the same facts and starts a new show.

### If something wobbles

- A player can refresh their phone and land back in the room.
- You can refresh the host tab in the same browser and keep the controls.
- Share the join link or the QR code. The host tab is the one that stays on your computer.
- The show lives in one server's memory. Keep that server awake until The Close. A restart clears the room.

## Getting it online

Phones on a Teams call need a public link. Opening `localhost` on your laptop only works on that laptop.

### Play it from your laptop, with no account

This is the path for a single meeting. It stays up for as long as your laptop stays awake and the two commands keep running. It uses a free Cloudflare tunnel. No credit card and no hosting account.

1. Install Node.js 20 or newer from [nodejs.org](https://nodejs.org). Choose the LTS button.
2. Download this project and open a terminal in its folder.
3. Install and start the game:

```bash
npm install
npm start
```

4. Open a second terminal in the same folder and start the tunnel:

```bash
npx --yes cloudflared tunnel --url http://localhost:3000
```

5. The tunnel prints an address that looks like `https://something.trycloudflare.com`. That is the public link.
6. On the same computer, open that address, choose **Host the show**, and share that browser window in Teams.
7. Paste the same address in the Teams chat so people can open it on their phones.
8. Leave both terminals running until the meeting is over. Closing the laptop ends the show.

If the tunnel command is blocked on a work network, use the Render steps below before the meeting.

### Leave a stable link up for free

[Render](https://render.com) can host this on a free web service. A free Render account does not require a credit card. The service sleeps after about 15 minutes of quiet and wakes in about a minute when someone opens it. Open the host link a couple of minutes before the meeting so it is awake. Keep the host tab open during the game so the show stays awake.

Render deploys from GitHub, GitLab, or Bitbucket. This project may be sitting in a private Cursor repo, so the one-time setup is: put the code on GitHub, then point Render at it.

1. Create a free GitHub account if you need one, and create a new empty repository. Leave it empty. Skip the generated README, so the repository has no commits yet.
2. In this project folder, send the code to that repository. Replace the URL with the one GitHub shows you.

If this folder is already a git project (it has a `.git` directory):

```bash
git remote add github https://github.com/YOUR-NAME/the-daily-recon.git
git push -u github HEAD:main
```

If you downloaded a zip and there is no `.git` directory:

```bash
git init
git add .
git commit -m "The Daily Recon"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/the-daily-recon.git
git push -u origin main
```

3. Sign up at [render.com](https://render.com).
4. In the Render dashboard, choose **New → Blueprint**.
5. Connect the GitHub repository. Render reads `render.yaml` from it.
6. When it asks for a plan, choose **Free**.
7. Wait until the deploy says it is live. Open the service URL. It ends in `.onrender.com`.
8. Choose **Host the show** and share that browser window.

If you would rather click through a web service instead of a blueprint:

- Runtime: **Node**
- Build command: `npm install`
- Start command: `npm start`
- Instance type: **Free**

The app listens on the port Render provides. Nothing else has to be set.

After a quiet stretch, the first person to open the link may see a short loading page. That is the free service waking up. Create the room after it is awake, then share the code.

## Run the tests

```bash
npm install
npm test
```

The tests cover scoring, the question bank, answer privacy (players do not receive the correct choice early), and a live game with a host and three players at once.

## For someone who wants to change the questions

The host screen editor is the easy way, and those edits last for that room.

To change the defaults in the project, edit `src/questions.js`. Categories are `thisorthat`, `snowflake`, `data`, and `medicaid`. This-or-that questions have two choices and no correct answer. The others have one correct choice and a short explanation that the room sees on the reveal. Keep the facts public and the wording work-friendly.

`npm start` serves the game at `http://localhost:3000` on that computer. `npm test` is the check before you share a new bank.
