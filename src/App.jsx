import React, { useEffect, useRef, useState } from "react";
import "./App.css";

export default function TypecraftApp() {
  const [page, setPage] = useState("home");
  const [fullName, setFullName] = useState("");
  const [playerName, setPlayerName] = useState("");

  const [level, setLevel] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [currentText, setCurrentText] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const [danger, setDanger] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  const timerRef = useRef(null);
  const correctSoundRef = useRef(null);
  const alarmSoundRef = useRef(null);
  const emergencyStartedRef = useRef(false);

  // ADMIN MODE
  const [isAdmin, setIsAdmin] = useState(false);
  const ADMIN_PASSWORD = "admin9700"; // change your admin password here

  // LEADERBOARD 
  const [leaderboard, setLeaderboard] = useState(() => {
    const raw = localStorage.getItem("typecraft_leaderboard");
    return raw ? JSON.parse(raw) : [];
  });

  // CONTENT
  const level1Words = [
    "HTML","CSS","JavaScript","React","Node","Express","MongoDB",
    "API","DOM","Bootstrap","Git","GitHub","Frontend","Backend","Linux","Schema"
  ];
  const level2Sentences = [
    "React helps build interactive user interfaces",
    "Node and Express run the backend server",
    "CSS makes the website look beautiful",
    "APIs allow frontend and backend to communicate",
    "React is a JavaScript library for building UI",
  "Node.js runs JavaScript on the server",
  "Frontend connects with backend using APIs",
  "MongoDB stores data in JSON like documents",
  "Express is a backend framework for Node"
  ];

  const settings = { 1: { start: 15, bonus: 2 }, 2: { start: 40, bonus: 7 } };

  // NO REPEAT SELECTOR 
  const usedL1 = useRef([]);
  const usedL2 = useRef([]);

  function pickNoRepeat(arr, usedRef) {
    const available = arr.filter(x => !usedRef.current.includes(x));
    if (available.length === 0) usedRef.current = [];
    const pool = available.length ? available : arr;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    if (!usedRef.current.includes(choice)) usedRef.current.push(choice);
    return choice;
  }

  // UNLOCK AUDIO ON FIRST INTERACTION 
  useEffect(() => {
    if (correctSoundRef.current) correctSoundRef.current.volume = 0.65;
    if (alarmSoundRef.current) alarmSoundRef.current.volume = 0.75;
  }, []);

  // START LEVEL
  function startLevel(n) {
    if (n === 1) { setScore1(0); setScore2(0); usedL1.current = []; usedL2.current = []; }

    clearInterval(timerRef.current);
    emergencyStartedRef.current = false;
    setDanger(false);
    setLevel(n);
    setPage("playing");
    setUserInput("");
    setTimeLeft(settings[n].start);

    // Unlock audio permission silently
    if (soundOn) {
      correctSoundRef.current.play().catch(()=>{});
      correctSoundRef.current.pause();
    }

    setCurrentText(n === 1 ? pickNoRepeat(level1Words, usedL1) : pickNoRepeat(level2Sentences, usedL2));

    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          endLevel();
          return 0;
        }

        const next = t - 1;

        if (next <= 10) {
          setDanger(true);
          if (!emergencyStartedRef.current && soundOn) {
            emergencyStartedRef.current = true;
            alarmSoundRef.current.currentTime = 0;
            alarmSoundRef.current.play().catch(()=>{});
          }
        } else {
          setDanger(false);
          emergencyStartedRef.current = false;
          alarmSoundRef.current.pause();
        }

        return next;
      });
    }, 1000);
  }

  // CORRECT HANDLING
  function handleCorrect() {
    if (soundOn) {
      correctSoundRef.current.currentTime = 0;
      correctSoundRef.current.play().catch(()=>{});
    }
    if (level === 1) setScore1(s => s + 1);
    if (level === 2) setScore2(s => s + 1);
    setTimeLeft(t => t + settings[level].bonus);
    setCurrentText(level === 1 ? pickNoRepeat(level1Words, usedL1) : pickNoRepeat(level2Sentences, usedL2));
    setUserInput("");
  }

  // LIVE TYPING CHECK
  useEffect(() => {
    if (!currentText) return;
    setIsWrong(!currentText.startsWith(userInput));
    if (userInput === currentText) handleCorrect();
  }, [userInput, currentText]);

  // LEVEL END 
  function endLevel() { setDanger(false); alarmSoundRef.current.pause(); setPage("summary"); }
  function totalScore() { return score1 + score2; }

  // SAVE SCORE 
  function saveScore() {
    const name = playerName || fullName || "Player";
    const total = totalScore();
    const list = [...leaderboard];
    const existing = list.find(p => p.name === name);
    if (existing) existing.score = Math.max(existing.score, total);
    else list.push({ name, score: total });
    list.sort((a,b)=>b.score-a.score);
    const top10 = list.slice(0,10);
    setLeaderboard(top10);
    localStorage.setItem("typecraft_leaderboard", JSON.stringify(top10));
  }

  function finishToLeaderboard() { saveScore(); setPage("leaderboard"); }

  function goHome() { clearInterval(timerRef.current); setDanger(false); setPage("home"); }

  return (
    <div className={`game-container ${danger ? "danger-flash" : ""}`}>
      
      {/* SOUND TOGGLE */}
      <button className="sound-toggle icon" onClick={() => {
        setSoundOn(s => {
          if (s) { correctSoundRef.current.pause(); alarmSoundRef.current.pause(); }
          return !s;
        });
      }}>
        {soundOn ? "🔈" : "🔇"}
      </button>

      {/* HOME */}
      {page==="home" && (
        <div className="center-card">
          <h2>Welcome to TypeCraft</h2>
          <p className="subtitle-text">Enter your full name to begin</p>

          <input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Enter Your full name here"/>

          <button className="start-btn" onClick={() => fullName.trim() && (setPlayerName(fullName.trim()), startLevel(1))}>
            Start Game
          </button>

          <button className="abort-btn" onClick={() => {
            const pass = prompt("Enter Admin Password:");
            if (pass === ADMIN_PASSWORD) { setIsAdmin(true); alert("✅ Admin Access Granted"); }
            else alert("❌ Incorrect Password");
          }}>Admin Login</button>

          <div className="rules-box">
            <b>⚡ Rules</b>
            <ul>
              <li>Level 1 → 15s, +2s per correct word</li>
              <li>Level 2 → 40s, +7s per correct sentence</li>
              <li>No repeated words or sentences in a level</li>
              <li>Typing must be manual (no copy/paste)</li>
              <li>If you abort, your best score is still saved</li>
            </ul>
          </div>
        </div>
      )}

      {/* playing */}
      {page==="playing" && (
        <div className="center-card">
          <h2>Level {level}</h2>
          <p>⏳ {timeLeft}s &nbsp; ⭐ Score: {totalScore()}</p>

          <div className="word-box">
            {currentText.split("").map((ch,i)=>(
              <span key={i} className={
                userInput[i] == null ? "" : userInput[i] === ch ? "correct-char" : "wrong-char"
              }>{ch}</span>
            ))}
          </div>

          <input
            className={isWrong ? "wrong-input" : ""}
            value={userInput}
            onChange={e=>setUserInput(e.target.value)}
            onPaste={e=>e.preventDefault()}
            onCopy={e=>e.preventDefault()}
            autoFocus
            placeholder="Type here..."
          />

          <button className="abort-btn" onClick={finishToLeaderboard}>Abort</button>
        </div>
      )}

      {/* SUMMARY */}  
      {page==="summary" && (
        <div className="center-card">
          <h2>Level {level} Complete ✅</h2>
          <p>Total Score: {totalScore()}</p>

          {level===1 && <button className="start-btn" onClick={()=>startLevel(2)}>Start Level 2</button>}
          {level===2 && <button className="start-btn" onClick={finishToLeaderboard}>Finish & Save</button>}

          <button className="abort-btn" onClick={finishToLeaderboard}>Abort</button>
        </div>
      )}

      {/* LEADERBOARD */}
      {page==="leaderboard" && (
        <div className="leaderboard-page">
          <h2>🏆 Leaderboard</h2>
          <ol>
            {leaderboard.map((p, idx)=>(
              <li key={p.name} className={idx===0?"gold":idx===1?"silver":idx===2?"bronze":""}>
                {idx===0 && "🥇 "}{idx===1 && "🥈 "}{idx===2 && "🥉 "}
                {p.name} — {p.score}

                {isAdmin && (
                  <button
                    className="delete-btn"
                    onClick={() => {
                      const updated = leaderboard.filter(x => x.name !== p.name);
                      setLeaderboard(updated);
                      localStorage.setItem("typecraft_leaderboard", JSON.stringify(updated));
                    }}>
                    ✖
                  </button>
                )}
              </li>
            ))}
          </ol>

          <button className="start-btn" onClick={()=>startLevel(1)}>Play Again</button>
          <button className="abort-btn" onClick={goHome}>Home</button>
        </div>
      )}

      {/* SOUNDS */}
      <audio ref={correctSoundRef} src="/notification.wav" preload="auto" />
      <audio ref={alarmSoundRef} src="/alarm.wav" preload="auto" loop />
    </div>
  );
}

