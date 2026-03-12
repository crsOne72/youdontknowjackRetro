import { useState, useEffect, useRef, useCallback } from "react";
import { speak, stopSpeaking } from "./utils/elevenLabs";

const ROUNDS = 7;
const TIME_PER_QUESTION = 20;

const HOST_INTROS = [
  "Willkommen bei 'Du Hast Keinen Plan, Jack!' — dem Quiz, bei dem dein Ego leidet.",
  "Na, bereit zum Scheitern? ... Wunderbar. Los geht's!",
  "Ah, frisches Opfer. ... Ich meine, Kandidat. Willkommen!",
];

const HOST_CORRECT = [
  "Nicht schlecht! ... Hast du etwa heimlich Google offen?",
  "Wow! ... Sogar ein blindes Huhn findet mal ein Korn.",
  "Korrekt! ... Ich bin fast so überrascht wie du.",
  "Richtig! ... Dein Gehirn funktioniert ja doch noch.",
  "Na sowas! ... Einstein hätte gestaunt.",
  "Ding, ding, ding! ... Wir haben einen Gewinner — für diese eine Frage.",
];

const HOST_WRONG = [
  "FALSCH! ... Aber hey, wenigstens bist du konsequent.",
  "Oh nein. ... Das war — das war wirklich schlecht.",
  "Autsch. ... Das tat selbst mir weh, und ich bin ein Computer.",
  "Falsch! ... Hast du die Frage überhaupt gelesen?",
  "Nope! ... Nicht mal annähernd. Versuch's mit Raten — oh warte, das hast du ja.",
  "Das war so falsch, ... ich muss mich kurz hinsetzen.",
];

const HOST_TIMEOUT = [
  "ZEIT VORBEI! ... Schlafen kannst du später.",
  "Tick, tock — zu spät! ... War wohl zu schwer, hm?",
  "Die Zeit ist um! ... Dein Gehirn hat den Chat verlassen.",
];

const HOST_BETWEEN = [
  "Nächste Frage. Versuch diesmal, nicht zu googeln.",
  "Weiter geht's! Der Schmerz hört nie auf.",
  "Okay, nächste Runde. Spannung ist greifbar. Oder ist das Schweiß?",
  "Und weiter! Du schaffst das. Wahrscheinlich. Vielleicht.",
];

const CATEGORIES_POOL = [
  "Unnützes Wissen", "Film & Fernsehen", "Wissenschaft für Dummies",
  "Geschichte (die langweilige Art)", "Popkultur-Müll", "Essen & Trinken",
  "Sport (für Couchpotatoes)", "Musik (die keiner hört)", "Geografie für Verlorene",
  "Technik & Gadgets", "Kurioses aus aller Welt", "Sprache & Wortspiele",
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const QUESTION_BANK = [
  {
    category: "Unnützes Wissen",
    question: "Welches Tier kann seinen eigenen Kopf nicht drehen und muss stattdessen den ganzen Körper bewegen?",
    answers: ["Die Eule", "Das Krokodil", "Der Goldfisch", "Deine Schwiegermutter"],
    correct: 0,
    value: 1000,
    hostNote: "Eulen können ihren Kopf zwar 270° drehen, aber technisch gesehen drehen sie den Hals, nicht den Kopf... okay, das zählt wohl doch."
  },
  {
    category: "Wissenschaft für Dummies",
    question: "Was passiert, wenn man eine Rosine in ein Glas Champagner wirft?",
    answers: ["Sie explodiert (nicht wirklich)", "Sie tanzt auf und ab", "Sie löst sich auf", "Der Champagner wird zu Traubensaft"],
    correct: 1,
    value: 2000,
    hostNote: "Die CO₂-Bläschen haften sich an die raue Oberfläche, treiben sie hoch, platzen oben, und sie sinkt wieder. Party-Trick des Jahrhunderts!"
  },
  {
    category: "Geschichte (die langweilige Art)",
    question: "Was war in den 1800ern ein beliebtes Heilmittel gegen quasi ALLES?",
    answers: ["Kokain", "Blutegel UND Kokain", "Quecksilber", "Alle drei, weil warum nicht"],
    correct: 3,
    value: 3000,
    hostNote: "Die Medizin des 19. Jahrhunderts war im Grunde: 'Wir haben keine Ahnung, aber probier mal DAS.' Gute Zeiten."
  },
  {
    category: "Film & Fernsehen",
    question: "In welchem Film sagt NIEMAND jemals den berühmten Satz 'Luke, ich bin dein Vater'?",
    answers: ["Toy Story", "Star Wars", "Der Pate", "Kevin allein zu Haus"],
    correct: 1,
    value: 2000,
    hostNote: "Der echte Satz ist 'Nein, ICH bin dein Vater.' Dein ganzes Leben war eine Lüge. Gern geschehen."
  },
  {
    category: "Popkultur-Müll",
    question: "Welches Spielzeug wurde in den 90ern von der CIA als potenzielle Sicherheitsbedrohung eingestuft?",
    answers: ["Tamagotchi", "Furby", "Beanie Babies", "Pokémon-Karten"],
    correct: 1,
    value: 4000,
    hostNote: "Furbys wurden aus NSA-Gebäuden verbannt, weil man dachte, sie könnten Gespräche aufnehmen. Paranoia oder berechtigte Angst vor Plüschtieren?"
  },
  {
    category: "Essen & Trinken",
    question: "Welches Lebensmittel überlebt buchstäblich ALLES und verdirbt nie?",
    answers: ["Nutella (leider doch)", "Honig", "Dosenwurst", "Hartgeld (ist kein Essen)"],
    correct: 1,
    value: 1000,
    hostNote: "Man hat 3000 Jahre alten Honig in ägyptischen Gräbern gefunden. Noch essbar. Im Gegensatz zu dem Zeug in deinem Kühlschrank."
  },
  {
    category: "Geografie für Verlorene",
    question: "Welches Land hat mehr Pyramiden als Ägypten?",
    answers: ["Mexiko", "Sudan", "Peru", "Pyramidenland (existiert nicht)"],
    correct: 1,
    value: 3000,
    hostNote: "Sudan hat über 200 Pyramiden, Ägypten nur ~130. Marketing ist halt alles."
  },
  {
    category: "Technik & Gadgets",
    question: "Was war die ursprüngliche Farbe des IBM-Logos, bevor sie blau wurden?",
    answers: ["Rot", "Grün", "Es war schon immer blau, du Witzbold", "Beige (wie ihre Computer)"],
    correct: 0,
    value: 2000,
    hostNote: "Big Red wäre definitiv ein anderer Vibe gewesen. 'Big Blue' klingt aber auch nach einem traurigen Wal."
  },
  {
    category: "Kurioses aus aller Welt",
    question: "In welchem Land ist es illegal, mit nur EINER Sandale Auto zu fahren?",
    answers: ["Deutschland (natürlich)", "Spanien", "Japan", "Australien"],
    correct: 1,
    value: 2000,
    hostNote: "In Spanien: Entweder beide Sandalen oder keine. Flip-Flop-Anarchie wird nicht toleriert."
  },
  {
    category: "Musik (die keiner hört)",
    question: "Welches Instrument wurde ursprünglich 'Regenzauber' genannt?",
    answers: ["Der Regenmacher (Rainstick)", "Die Trommel", "Das Didgeridoo", "Die Triangel (lol)"],
    correct: 0,
    value: 1000,
    hostNote: "Überraschung: Das Instrument, das wie Regen klingt, hieß mal Regenzauber. Kreativität war damals optional."
  },
  {
    category: "Sprache & Wortspiele",
    question: "Welches deutsche Wort wurde unverändert ins Englische übernommen und beschreibt Freude am Leid anderer?",
    answers: ["Zeitgeist", "Schadenfreude", "Kindergarten", "Angst"],
    correct: 1,
    value: 1000,
    hostNote: "Schadenfreude: Das Gefühl, das du hast, wenn jemand anderes diese Frage falsch beantwortet."
  },
  {
    category: "Sport (für Couchpotatoes)",
    question: "Welche Sportart wurde ursprünglich mit einem Fußball gespielt?",
    answers: ["Tennis", "Basketball", "Volleyball", "Bowling"],
    correct: 1,
    value: 2000,
    hostNote: "James Naismith hatte keinen Basketball, also nahm er einen Fußball und zwei Pfirsichkörbe. Improvisation at its finest."
  },
  {
    category: "Unnützes Wissen",
    question: "Wie viele Geschmacksrichtungen kann die menschliche Zunge WIRKLICH unterscheiden?",
    answers: ["4 (süß, sauer, salzig, bitter)", "5 (plus umami)", "Über 20 verschiedene", "Hängt davon ab, wie betrunken man ist"],
    correct: 1,
    value: 3000,
    hostNote: "Umami wurde erst 1908 entdeckt. Die ersten vier Geschmäcker fühlten sich danach sicher ziemlich basic."
  },
  {
    category: "Wissenschaft für Dummies",
    question: "Was ist schwerer: ein Kilo Stahl oder ein Kilo Federn?",
    answers: ["Stahl, offensichtlich", "Federn, wegen dem Luftwiderstand", "Gleich schwer, du Troll", "Die Last dieser Frage auf meiner Seele"],
    correct: 2,
    value: 1000,
    hostNote: "Ein Kilo ist ein Kilo. Aber die Schande, wenn man diese Frage falsch beantwortet, wiegt definitiv mehr."
  },
  {
    category: "Geschichte (die langweilige Art)",
    question: "Wer hat die Toilette mit Wasserspülung erfunden?",
    answers: ["Thomas Crapper", "Sir John Harington", "König Ludwig XIV", "Ein anonymer Held"],
    correct: 1,
    value: 4000,
    hostNote: "Sir John Harington erfand sie 1596. Thomas Crapper hat sie nur vermarktet. Die wahre Geschichte hinter dem Thron."
  },
  {
    category: "Film & Fernsehen",
    question: "Welcher Disney-Film hat den höchsten Bodycount?",
    answers: ["Der König der Löwen", "Mulan", "Atlantis", "Bambi (emotional gesehen)"],
    correct: 1,
    value: 3000,
    hostNote: "Mulan legt eine komplette Armee flach. Disney: Wo Träume wahr werden... und Armeen sterben."
  },
  {
    category: "Technik & Gadgets",
    question: "Wofür stand 'Yahoo' ursprünglich?",
    answers: ["Yet Another Hierarchical Officious Oracle", "You Always Have Other Options", "Your Amazing Helper Online", "Es war einfach ein Ausruf"],
    correct: 0,
    value: 4000,
    hostNote: "'Yet Another Hierarchical Officious Oracle' — weil 'Wir sind Google, nur schlechter' noch nicht verfügbar war."
  },
  {
    category: "Kurioses aus aller Welt",
    question: "In welchem Land regnet es durchschnittlich an 320 Tagen im Jahr?",
    answers: ["England (fühlst sich so an)", "Kolumbien", "Island", "Norwegen"],
    correct: 1,
    value: 3000,
    hostNote: "Tutunendó in Kolumbien: Wo Regenschirme nicht optional sind, sondern Überlebensausrüstung."
  },
  {
    category: "Essen & Trinken",
    question: "Welches beliebte Getränk enthielt bis 1903 tatsächlich Kokain?",
    answers: ["Fanta", "Coca-Cola", "Dr Pepper", "Jägermeister"],
    correct: 1,
    value: 1000,
    hostNote: "Coca-Cola: Erst mit Kokain, dann ohne. Der originale Energy-Drink. 'Open Happiness' hatte damals eine ganz andere Bedeutung."
  },
  {
    category: "Popkultur-Müll",
    question: "Welches Videospiel-Unternehmen begann als Spielkarten-Hersteller im Jahr 1889?",
    answers: ["Sega", "Atari", "Nintendo", "Sony"],
    correct: 2,
    value: 2000,
    hostNote: "Nintendo machte Spielkarten, bevor es cool war. 137 Jahre später jagen wir immer noch Pilze."
  },
  {
    category: "Geografie für Verlorene",
    question: "Welche Hauptstadt liegt am nächsten am Äquator?",
    answers: ["Nairobi", "Quito", "Singapur", "Bogotá"],
    correct: 2,
    value: 4000,
    hostNote: "Singapur liegt nur 137 km nördlich des Äquators. Quito ist nah dran, aber nah zählt nur bei Handgranaten."
  },
];

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateQuestions() {
  const shuffled = shuffleArray(QUESTION_BANK);
  return shuffled.slice(0, ROUNDS).map((q, i) => ({
    ...q,
    value: [1000, 1000, 2000, 2000, 3000, 3000, 4000][i],
  }));
}

// CRT Scanline overlay
const CRTOverlay = () => (
  <div style={{
    position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
    background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.15) 0px, rgba(0,0,0,0.15) 1px, transparent 1px, transparent 3px)",
    pointerEvents: "none", zIndex: 9999,
  }} />
);

// Glitch text effect
const GlitchText = ({ children, style = {} }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const iv = setInterval(() => {
      if (Math.random() > 0.92) {
        setOffset({ x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 2 });
        setTimeout(() => setOffset({ x: 0, y: 0 }), 80);
      }
    }, 100);
    return () => clearInterval(iv);
  }, []);
  return (
    <span style={{ position: "relative", display: "inline-block", ...style }}>
      <span style={{
        position: "absolute", left: offset.x, top: offset.y,
        color: "#ff004d", opacity: 0.7, clipPath: "inset(10% 0 60% 0)",
      }}>{children}</span>
      <span style={{
        position: "absolute", left: -offset.x, top: -offset.y,
        color: "#00e5ff", opacity: 0.7, clipPath: "inset(50% 0 10% 0)",
      }}>{children}</span>
      <span style={{ position: "relative" }}>{children}</span>
    </span>
  );
};

const FONT_LINK = "https://fonts.googleapis.com/css2?family=Bangers&family=Permanent+Marker&family=Press+Start+2P&family=Space+Mono:wght@400;700&display=swap";

export default function YouDontKnowJack() {
  const [phase, setPhase] = useState("title"); // title, intro, category, question, result, gameover, jackattack_intro, jackattack
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [timer, setTimer] = useState(TIME_PER_QUESTION);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [hostMessage, setHostMessage] = useState("");
  const [showCorrect, setShowCorrect] = useState(false);
  const [streak, setStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState({ correct: 0, wrong: 0, timeout: 0 });
  const [fadeIn, setFadeIn] = useState(true);
  const [jackAttackScore, setJackAttackScore] = useState(0);
  const [jaWord, setJaWord] = useState("");
  const [jaOptions, setJaOptions] = useState([]);
  const [jaCorrectIdx, setJaCorrectIdx] = useState(-1);
  const [jaRound, setJaRound] = useState(0);
  const [jaFeedback, setJaFeedback] = useState(null);
  const [jaTimeLeft, setJaTimeLeft] = useState(0);
  const [hostNoteRevealed, setHostNoteRevealed] = useState(false);
  const timerRef = useRef(null);
  const jaTimerRef = useRef(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.href = FONT_LINK;
    link.rel = "stylesheet";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  const startGame = () => {
    stopSpeaking();
    const qs = generateQuestions();
    setQuestions(qs);
    setCurrentQ(0);
    setScore(0);
    setStreak(0);
    setAnsweredCount({ correct: 0, wrong: 0, timeout: 0 });
    const msg = pick(HOST_INTROS);
    setHostMessage(msg);
    speak(msg);
    setPhase("intro");
    setFadeIn(true);
  };

  const formatForTTS = (hostNote) =>
    hostNote ? `Übrigens: ${hostNote}` : null;

  const showCategory = (questionIndex = 0) => {
    setFadeIn(true);
    setPhase("category");
    const q = questions[questionIndex];
    if (q) speak(`Kategorie: ${q.category}. ... ${q.value.toLocaleString()} Dollar.`);
    setTimeout(() => startQuestion(), 2200);
  };

  const startQuestion = () => {
    setSelectedAnswer(null);
    setShowCorrect(false);
    setTimer(TIME_PER_QUESTION);
    setFadeIn(true);
    setPhase("question");

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleTimeout = () => {
    const msg = pick(HOST_TIMEOUT);
    setHostMessage(msg);
    setHostNoteRevealed(false);
    const currentQuestion = questions[currentQ];
    const noteTTS = formatForTTS(currentQuestion?.hostNote);
    speak(msg, {
      onEnd: () => {
        if (noteTTS) {
          setHostNoteRevealed(true);
          speak(noteTTS);
        }
      },
    });
    setShowCorrect(true);
    setStreak(0);
    setAnsweredCount((p) => ({ ...p, timeout: p.timeout + 1 }));
    setPhase("result");
  };

  const handleAnswer = (idx) => {
    if (selectedAnswer !== null || phase !== "question") return;
    clearInterval(timerRef.current);
    setSelectedAnswer(idx);
    const q = questions[currentQ];
    const isCorrect = idx === q.correct;

    if (isCorrect) {
      const bonus = streak >= 2 ? Math.floor(q.value * 0.5) : 0;
      const timeBonus = Math.floor((timer / TIME_PER_QUESTION) * q.value * 0.3);
      setScore((s) => s + q.value + bonus + timeBonus);
      setStreak((s) => s + 1);
      const msg = pick(HOST_CORRECT) + (bonus > 0 ? ` STREAK-BONUS: +$${bonus.toLocaleString()}!` : "") + ` (Zeitbonus: +$${timeBonus.toLocaleString()})`;
      setHostMessage(msg);
      setHostNoteRevealed(false);
      const noteTTS = formatForTTS(q.hostNote);
      speak(msg, {
        onEnd: () => {
          if (noteTTS) {
            setHostNoteRevealed(true);
            speak(noteTTS);
          }
        },
      });
      setAnsweredCount((p) => ({ ...p, correct: p.correct + 1 }));
    } else {
      setScore((s) => s - Math.floor(q.value / 2));
      setStreak(0);
      const msg = pick(HOST_WRONG);
      setHostMessage(msg);
      setHostNoteRevealed(false);
      const noteTTS = formatForTTS(q.hostNote);
      speak(msg, {
        onEnd: () => {
          if (noteTTS) {
            setHostNoteRevealed(true);
            speak(noteTTS);
          }
        },
      });
      setAnsweredCount((p) => ({ ...p, wrong: p.wrong + 1 }));
    }
    setShowCorrect(true);
    setPhase("result");
  };

  const nextQuestion = () => {
    if (currentQ + 1 >= ROUNDS) {
      setPhase("jackattack_intro");
      const msg = "Und jetzt... der Jack Attack! Finde die passenden Paare, bevor die Zeit abläuft!";
      setHostMessage(msg);
      speak(msg);
      return;
    }
    setCurrentQ((c) => c + 1);
    setHostMessage(pick(HOST_BETWEEN));
    showCategory(currentQ + 1);
  };

  // --- Jack Attack ---
  const JA_PAIRS = [
    { clue: "Hauptstadt von Frankreich", match: "Paris", fakes: ["Lyon", "Berlin", "Madrid", "Zürich"] },
    { clue: "H₂O", match: "Wasser", fakes: ["Feuer", "Luft", "Salz", "Dampf"] },
    { clue: "Gelbes Obst mit Schale", match: "Banane", fakes: ["Tomate", "Gurke", "Birne", "Kiwi"] },
    { clue: "Erster Mensch auf dem Mond", match: "Armstrong", fakes: ["Aldrin", "Gagarin", "Glenn", "Musk"] },
    { clue: "Vier Jahreszeiten", match: "Vivaldi", fakes: ["Mozart", "Bach", "Beethoven", "Händel"] },
    { clue: "König des Dschungels", match: "Löwe", fakes: ["Tiger", "Elefant", "Gorilla", "Schlange"] },
  ];

  const startJackAttack = () => {
    setJackAttackScore(0);
    setJaRound(0);
    setJaTimeLeft(30);
    setPhase("jackattack");
    runJackAttackRound(0);

    if (jaTimerRef.current) clearInterval(jaTimerRef.current);
    jaTimerRef.current = setInterval(() => {
      setJaTimeLeft((p) => {
        if (p <= 1) {
          clearInterval(jaTimerRef.current);
          endGame();
          return 0;
        }
        return p - 1;
      });
    }, 1000);
  };

  const runJackAttackRound = (round) => {
    if (round >= JA_PAIRS.length) {
      clearInterval(jaTimerRef.current);
      endGame();
      return;
    }
    const pair = JA_PAIRS[round];
    setJaWord(pair.clue);
    const allOpts = shuffleArray([pair.match, ...pair.fakes.slice(0, 3)]);
    setJaOptions(allOpts);
    setJaCorrectIdx(allOpts.indexOf(pair.match));
    setJaFeedback(null);
    setJaRound(round);
  };

  const handleJackAttackAnswer = (idx) => {
    if (jaFeedback !== null) return;
    const isCorrect = idx === jaCorrectIdx;
    setJaFeedback(isCorrect ? "correct" : "wrong");
    if (isCorrect) {
      setJackAttackScore((s) => s + 2000);
      setScore((s) => s + 2000);
    } else {
      setJackAttackScore((s) => s - 1000);
      setScore((s) => s - 1000);
    }
    setTimeout(() => {
      const next = jaRound + 1;
      if (next >= JA_PAIRS.length) {
        clearInterval(jaTimerRef.current);
        endGame();
      } else {
        runJackAttackRound(next);
      }
    }, 800);
  };

  const endGame = () => {
    setPhase("gameover");
    let msg;
    if (score > 20000) msg = "Unglaublich! Du bist entweder ein Genie oder ein sehr guter Betrüger.";
    else if (score > 10000) msg = "Nicht übel! Du hast tatsächlich ein funktionierendes Gehirn. Respekt.";
    else if (score > 0) msg = "Naja... du hast wenigstens nicht alles verloren. Kleine Siege, oder?";
    else msg = "Oh wow. Das war... das war wirklich historisch schlecht. Gratulation dazu.";
    setHostMessage(msg);
    speak(msg);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (jaTimerRef.current) clearInterval(jaTimerRef.current);
      stopSpeaking();
    };
  }, []);

  const q = questions[currentQ];

  const bg = {
    background: "radial-gradient(ellipse at center, #1a0a2e 0%, #0d0015 60%, #000000 100%)",
    minHeight: "100vh", width: "100%", color: "#e0e0e0",
    fontFamily: "'Space Mono', monospace",
    position: "relative", overflow: "hidden",
  };

  const neonGlow = (color) => `0 0 7px ${color}, 0 0 20px ${color}, 0 0 40px ${color}`;

  const btnBase = {
    padding: "16px 24px", border: "2px solid #ff004d", background: "rgba(255,0,77,0.08)",
    color: "#ff004d", fontFamily: "'Press Start 2P', monospace", fontSize: "11px",
    cursor: "pointer", transition: "all 0.2s", textAlign: "left", lineHeight: 1.6,
    borderRadius: "2px", width: "100%", boxSizing: "border-box",
  };

  const btnHover = {
    background: "rgba(255,0,77,0.25)", boxShadow: neonGlow("#ff004d"),
  };

  const containerStyle = {
    maxWidth: 760, margin: "0 auto", padding: "30px 20px",
    display: "flex", flexDirection: "column", alignItems: "center",
    justifyContent: "center", minHeight: "100vh",
    animation: fadeIn ? "fadeInUp 0.5s ease" : "none",
  };

  const keyframes = `
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(30px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(-40px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes jackFlash {
      0% { text-shadow: 0 0 10px #ffe600, 0 0 30px #ffe600; }
      50% { text-shadow: 0 0 20px #ff004d, 0 0 60px #ff004d; }
      100% { text-shadow: 0 0 10px #ffe600, 0 0 30px #ffe600; }
    }
    @keyframes timerPulse { 0%,100%{ transform:scale(1); } 50%{ transform:scale(1.15); } }
    body { margin:0; padding:0; background:#000; }
  `;

  return (
    <div style={bg}>
      <style>{keyframes}</style>
      <CRTOverlay />
      <div style={containerStyle}>

        {/* ====== TITLE SCREEN ====== */}
        {phase === "title" && (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 14, color: "#ff004d", fontFamily: "'Press Start 2P'", marginBottom: 20, letterSpacing: 4 }}>
              PRÄSENTIERT
            </div>
            <h1 style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(48px, 10vw, 96px)",
              color: "#ffe600", textShadow: neonGlow("#ffe600"),
              lineHeight: 1, margin: "0 0 8px 0", letterSpacing: 3,
            }}>
              <GlitchText>DU HAST KEINEN</GlitchText>
            </h1>
            <h1 style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(64px, 14vw, 130px)",
              color: "#ff004d", textShadow: neonGlow("#ff004d"),
              lineHeight: 1, margin: "0 0 30px 0", letterSpacing: 6,
            }}>
              <GlitchText>PLAN, JACK!</GlitchText>
            </h1>
            <div style={{
              fontFamily: "'Permanent Marker', cursive", fontSize: 18, color: "#00e5ff",
              textShadow: neonGlow("#00e5ff"), marginBottom: 50, opacity: 0.8,
            }}>
              Das Quiz, bei dem dein Ego leidet.
            </div>
            <button
              onClick={startGame}
              style={{
                ...btnBase, width: "auto", padding: "20px 50px",
                fontSize: 14, textAlign: "center", border: "3px solid #ffe600",
                color: "#ffe600", background: "rgba(255,230,0,0.08)",
                animation: "pulse 2s infinite",
              }}
              onMouseEnter={(e) => { e.target.style.background = "rgba(255,230,0,0.3)"; e.target.style.boxShadow = neonGlow("#ffe600"); }}
              onMouseLeave={(e) => { e.target.style.background = "rgba(255,230,0,0.08)"; e.target.style.boxShadow = "none"; }}
            >
              ▶ SPIEL STARTEN
            </button>
            <div style={{ marginTop: 30, fontSize: 10, color: "#666", fontFamily: "'Press Start 2P'" }}>
              {ROUNDS} Fragen + Jack Attack
            </div>
          </div>
        )}

        {/* ====== INTRO ====== */}
        {phase === "intro" && (
          <div style={{ textAlign: "center" }}>
            <div style={{
              background: "rgba(255,0,77,0.1)", border: "1px solid #ff004d",
              padding: "30px 40px", maxWidth: 550, borderRadius: 4,
              fontFamily: "'Permanent Marker', cursive", fontSize: 22,
              color: "#ff004d", textShadow: "0 0 10px rgba(255,0,77,0.5)",
              lineHeight: 1.6, marginBottom: 40,
            }}>
              "{hostMessage}"
            </div>
            <button
              onClick={showCategory}
              style={{ ...btnBase, width: "auto", padding: "16px 40px", textAlign: "center" }}
              onMouseEnter={(e) => Object.assign(e.target.style, btnHover)}
              onMouseLeave={(e) => { e.target.style.background = btnBase.background; e.target.style.boxShadow = "none"; }}
            >
              LOS GEHT'S →
            </button>
          </div>
        )}

        {/* ====== CATEGORY ====== */}
        {phase === "category" && q && (
          <div style={{ textAlign: "center", animation: "fadeInUp 0.4s ease" }}>
            <div style={{ fontSize: 11, color: "#666", fontFamily: "'Press Start 2P'", marginBottom: 16 }}>
              FRAGE {currentQ + 1} VON {ROUNDS}
            </div>
            <div style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(36px, 6vw, 64px)",
              color: "#00e5ff", textShadow: neonGlow("#00e5ff"),
              animation: "jackFlash 1.5s infinite",
            }}>
              {q.category}
            </div>
            <div style={{
              marginTop: 16, fontFamily: "'Permanent Marker'", fontSize: 28,
              color: "#ffe600", textShadow: "0 0 15px rgba(255,230,0,0.5)",
            }}>
              ${q.value.toLocaleString()}
            </div>
          </div>
        )}

        {/* ====== QUESTION ====== */}
        {phase === "question" && q && (
          <div style={{ width: "100%", maxWidth: 650 }}>
            {/* Timer & Score bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 10, color: "#00e5ff", fontFamily: "'Press Start 2P'" }}>
                FRAGE {currentQ + 1}/{ROUNDS}
              </div>
              <div style={{
                fontSize: timer <= 5 ? 20 : 16, fontFamily: "'Press Start 2P'",
                color: timer <= 5 ? "#ff004d" : "#ffe600",
                animation: timer <= 5 ? "timerPulse 0.5s infinite" : "none",
                textShadow: timer <= 5 ? neonGlow("#ff004d") : "none",
              }}>
                {timer}s
              </div>
              <div style={{ fontSize: 10, color: "#ffe600", fontFamily: "'Press Start 2P'" }}>
                ${score.toLocaleString()}
              </div>
            </div>

            {/* Timer bar */}
            <div style={{ width: "100%", height: 4, background: "#1a1a2e", marginBottom: 30, borderRadius: 2 }}>
              <div style={{
                width: `${(timer / TIME_PER_QUESTION) * 100}%`,
                height: "100%", borderRadius: 2, transition: "width 1s linear",
                background: timer <= 5 ? "#ff004d" : timer <= 10 ? "#ffe600" : "#00e5ff",
                boxShadow: `0 0 10px ${timer <= 5 ? "#ff004d" : timer <= 10 ? "#ffe600" : "#00e5ff"}`,
              }} />
            </div>

            {/* Category chip */}
            <div style={{
              display: "inline-block", padding: "4px 12px", background: "rgba(0,229,255,0.1)",
              border: "1px solid #00e5ff", borderRadius: 2, fontSize: 10,
              color: "#00e5ff", fontFamily: "'Press Start 2P'", marginBottom: 20,
            }}>
              {q.category} — ${q.value.toLocaleString()}
            </div>

            {/* Question */}
            <h2 style={{
              fontFamily: "'Permanent Marker', cursive", fontSize: "clamp(20px, 3.5vw, 30px)",
              color: "#fff", lineHeight: 1.5, marginBottom: 32,
              textShadow: "0 0 20px rgba(255,255,255,0.1)",
            }}>
              {q.question}
            </h2>

            {/* Answers */}
            <div style={{ display: "grid", gap: 12 }}>
              {q.answers.map((a, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  style={{
                    ...btnBase,
                    animationDelay: `${i * 0.1}s`,
                    animation: `slideIn 0.3s ease ${i * 0.1}s both`,
                    borderColor: selectedAnswer === i
                      ? (i === q.correct ? "#00ff88" : "#ff004d")
                      : "#ff004d",
                    background: selectedAnswer === i
                      ? (i === q.correct ? "rgba(0,255,136,0.15)" : "rgba(255,0,77,0.15)")
                      : btnBase.background,
                  }}
                  onMouseEnter={(e) => { if (selectedAnswer === null) Object.assign(e.target.style, btnHover); }}
                  onMouseLeave={(e) => { if (selectedAnswer === null) { e.target.style.background = btnBase.background; e.target.style.boxShadow = "none"; } }}
                >
                  <span style={{ color: "#ffe600", marginRight: 12 }}>{["①", "②", "③", "④"][i]}</span>
                  {a}
                </button>
              ))}
            </div>

            {streak >= 2 && (
              <div style={{
                marginTop: 16, textAlign: "center", fontSize: 10,
                color: "#ffe600", fontFamily: "'Press Start 2P'",
                animation: "pulse 1s infinite",
              }}>
                🔥 STREAK x{streak} — Nächster Bonus: +50%!
              </div>
            )}
          </div>
        )}

        {/* ====== RESULT ====== */}
        {phase === "result" && q && (
          <div style={{ width: "100%", maxWidth: 650, textAlign: "center" }}>
            {/* Host message */}
            <div style={{
              background: "rgba(255,0,77,0.08)", border: "1px solid rgba(255,0,77,0.3)",
              padding: "24px 32px", borderRadius: 4, marginBottom: 30,
              fontFamily: "'Permanent Marker', cursive", fontSize: 20,
              color: "#ff004d", lineHeight: 1.6,
            }}>
              "{hostMessage}"
            </div>

            {/* Correct answer highlight */}
            {showCorrect && (
              <div style={{
                padding: "16px 24px", marginBottom: 16,
                border: "2px solid #00ff88", borderRadius: 4,
                background: "rgba(0,255,136,0.08)", textAlign: "left",
              }}>
                <div style={{ fontSize: 10, color: "#00ff88", fontFamily: "'Press Start 2P'", marginBottom: 8 }}>
                  ✓ RICHTIGE ANTWORT:
                </div>
                <div style={{ fontSize: 16, color: "#00ff88", fontFamily: "'Space Mono'", fontWeight: 700 }}>
                  {q.answers[q.correct]}
                </div>
              </div>
            )}

            {/* Host note / fun fact – erscheint synchron zur Sprachausgabe */}
            {hostNoteRevealed && q?.hostNote && (
              <div style={{
                padding: "16px 24px", marginBottom: 30,
                border: "1px solid rgba(0,229,255,0.3)", borderRadius: 4,
                background: "rgba(0,229,255,0.05)", textAlign: "left",
                fontSize: 14, color: "#00e5ff", fontFamily: "'Space Mono'", lineHeight: 1.6,
                animation: "fadeInUp 0.4s ease",
              }}>
                💡 {q.hostNote}
              </div>
            )}

            {/* Score */}
            <div style={{
              fontSize: 14, fontFamily: "'Press Start 2P'",
              color: "#ffe600", marginBottom: 30,
              textShadow: "0 0 10px rgba(255,230,0,0.5)",
            }}>
              KONTOSTAND: ${score.toLocaleString()}
            </div>

            <button
              onClick={nextQuestion}
              style={{ ...btnBase, width: "auto", padding: "16px 40px", textAlign: "center", display: "inline-block" }}
              onMouseEnter={(e) => Object.assign(e.target.style, btnHover)}
              onMouseLeave={(e) => { e.target.style.background = btnBase.background; e.target.style.boxShadow = "none"; }}
            >
              {currentQ + 1 >= ROUNDS ? "→ JACK ATTACK!" : "NÄCHSTE FRAGE →"}
            </button>
          </div>
        )}

        {/* ====== JACK ATTACK INTRO ====== */}
        {phase === "jackattack_intro" && (
          <div style={{ textAlign: "center" }}>
            <h2 style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(48px, 10vw, 80px)",
              color: "#ffe600", textShadow: neonGlow("#ffe600"),
              animation: "jackFlash 0.8s infinite", margin: "0 0 20px 0",
            }}>
              <GlitchText>JACK ATTACK!</GlitchText>
            </h2>
            <div style={{
              fontFamily: "'Permanent Marker'", fontSize: 20, color: "#ff004d",
              marginBottom: 20, lineHeight: 1.6,
            }}>
              "{hostMessage}"
            </div>
            <div style={{
              fontSize: 12, color: "#00e5ff", fontFamily: "'Space Mono'",
              marginBottom: 40, lineHeight: 1.8,
            }}>
              Du siehst einen Hinweis und vier Antworten.<br />
              Wähle die richtige — SCHNELL!<br />
              Richtig: +$2.000 | Falsch: -$1.000<br />
              Du hast 30 Sekunden für alle Runden!
            </div>
            <button
              onClick={startJackAttack}
              style={{
                ...btnBase, width: "auto", padding: "20px 50px",
                textAlign: "center", border: "3px solid #ffe600",
                color: "#ffe600", background: "rgba(255,230,0,0.08)",
                fontSize: 14, animation: "pulse 1.5s infinite",
              }}
              onMouseEnter={(e) => { e.target.style.background = "rgba(255,230,0,0.3)"; e.target.style.boxShadow = neonGlow("#ffe600"); }}
              onMouseLeave={(e) => { e.target.style.background = "rgba(255,230,0,0.08)"; e.target.style.boxShadow = "none"; }}
            >
              ▶ JACK ATTACK STARTEN
            </button>
          </div>
        )}

        {/* ====== JACK ATTACK ====== */}
        {phase === "jackattack" && (
          <div style={{ width: "100%", maxWidth: 650, textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ fontSize: 10, color: "#00e5ff", fontFamily: "'Press Start 2P'" }}>
                JACK ATTACK
              </div>
              <div style={{
                fontSize: jaTimeLeft <= 5 ? 20 : 16, fontFamily: "'Press Start 2P'",
                color: jaTimeLeft <= 5 ? "#ff004d" : "#ffe600",
                animation: jaTimeLeft <= 5 ? "timerPulse 0.5s infinite" : "none",
              }}>
                {jaTimeLeft}s
              </div>
              <div style={{ fontSize: 10, color: "#ffe600", fontFamily: "'Press Start 2P'" }}>
                ${score.toLocaleString()}
              </div>
            </div>

            <div style={{ width: "100%", height: 4, background: "#1a1a2e", marginBottom: 30, borderRadius: 2 }}>
              <div style={{
                width: `${(jaTimeLeft / 30) * 100}%`,
                height: "100%", borderRadius: 2, transition: "width 1s linear",
                background: jaTimeLeft <= 5 ? "#ff004d" : "#ffe600",
                boxShadow: `0 0 10px ${jaTimeLeft <= 5 ? "#ff004d" : "#ffe600"}`,
              }} />
            </div>

            <div style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(28px, 5vw, 48px)",
              color: "#00e5ff", textShadow: neonGlow("#00e5ff"),
              marginBottom: 30, padding: "20px",
              border: "2px solid #00e5ff", borderRadius: 4,
              background: "rgba(0,229,255,0.05)",
            }}>
              {jaWord}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {jaOptions.map((opt, i) => (
                <button
                  key={`${jaRound}-${i}`}
                  onClick={() => handleJackAttackAnswer(i)}
                  style={{
                    ...btnBase,
                    textAlign: "center", fontSize: 14, padding: "20px",
                    fontFamily: "'Permanent Marker', cursive",
                    borderColor: jaFeedback !== null && i === jaCorrectIdx ? "#00ff88"
                      : jaFeedback === "wrong" && i !== jaCorrectIdx ? "#ff004d" : "#ff004d",
                    background: jaFeedback !== null && i === jaCorrectIdx ? "rgba(0,255,136,0.2)"
                      : jaFeedback === "wrong" ? "rgba(255,0,77,0.1)" : btnBase.background,
                    animation: `slideIn 0.2s ease ${i * 0.05}s both`,
                  }}
                  onMouseEnter={(e) => { if (!jaFeedback) Object.assign(e.target.style, btnHover); }}
                  onMouseLeave={(e) => { if (!jaFeedback) { e.target.style.background = btnBase.background; e.target.style.boxShadow = "none"; } }}
                >
                  {opt}
                </button>
              ))}
            </div>

            {jaFeedback && (
              <div style={{
                marginTop: 20, fontSize: 14, fontFamily: "'Press Start 2P'",
                color: jaFeedback === "correct" ? "#00ff88" : "#ff004d",
                animation: "fadeInUp 0.2s ease",
              }}>
                {jaFeedback === "correct" ? "+$2.000!" : "-$1.000!"}
              </div>
            )}
          </div>
        )}

        {/* ====== GAME OVER ====== */}
        {phase === "gameover" && (
          <div style={{ textAlign: "center" }}>
            <h2 style={{
              fontFamily: "'Bangers', cursive", fontSize: "clamp(36px, 8vw, 64px)",
              color: "#ffe600", textShadow: neonGlow("#ffe600"),
              margin: "0 0 20px 0",
            }}>
              SPIEL VORBEI!
            </h2>

            <div style={{
              fontFamily: "'Press Start 2P'", fontSize: "clamp(24px, 5vw, 40px)",
              color: score >= 0 ? "#00ff88" : "#ff004d",
              textShadow: neonGlow(score >= 0 ? "#00ff88" : "#ff004d"),
              margin: "20px 0",
            }}>
              ${score.toLocaleString()}
            </div>

            <div style={{
              background: "rgba(255,0,77,0.08)", border: "1px solid rgba(255,0,77,0.3)",
              padding: "24px 32px", borderRadius: 4, marginBottom: 30, maxWidth: 500,
              fontFamily: "'Permanent Marker', cursive", fontSize: 20,
              color: "#ff004d", lineHeight: 1.6, display: "inline-block",
            }}>
              "{hostMessage}"
            </div>

            {/* Stats */}
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16,
              marginBottom: 40, maxWidth: 450, marginLeft: "auto", marginRight: "auto",
            }}>
              {[
                { label: "RICHTIG", value: answeredCount.correct, color: "#00ff88" },
                { label: "FALSCH", value: answeredCount.wrong, color: "#ff004d" },
                { label: "TIMEOUT", value: answeredCount.timeout, color: "#ffe600" },
              ].map((s) => (
                <div key={s.label} style={{
                  border: `1px solid ${s.color}`, borderRadius: 4, padding: 16,
                  background: `${s.color}08`,
                }}>
                  <div style={{ fontSize: 28, fontFamily: "'Bangers'", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 8, fontFamily: "'Press Start 2P'", color: s.color, marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <button
              onClick={startGame}
              style={{
                ...btnBase, width: "auto", padding: "20px 50px",
                fontSize: 14, textAlign: "center", border: "3px solid #ffe600",
                color: "#ffe600", background: "rgba(255,230,0,0.08)",
              }}
              onMouseEnter={(e) => { e.target.style.background = "rgba(255,230,0,0.3)"; e.target.style.boxShadow = neonGlow("#ffe600"); }}
              onMouseLeave={(e) => { e.target.style.background = "rgba(255,230,0,0.08)"; e.target.style.boxShadow = "none"; }}
            >
              ▶ NOCHMAL SPIELEN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
