import React, { useState, useEffect, useRef } from "react";

// ---------- helpers ----------

const ALT_ACTIONS = [
  "Drink a full glass of water, slowly.",
  "Step outside for 60 seconds, even just to a doorway.",
  "Text the person who knows you're trying to quit.",
  "Do 10 slow push-ups or squats.",
  "Splash cold water on your face.",
  "Name 5 things you can see right now.",
  "Stretch your arms overhead and hold for 20 seconds.",
  "Write one sentence about what you're feeling right now.",
];

const REDIRECT_TASKS = [
  "Do the dishes in your sink for 2 minutes.",
  "Text one person back you've been meaning to reply to.",
  "Tidy one surface — desk, table, one shelf.",
  "Fill a water bottle and drink half of it.",
  "Write down 3 things on your mind right now, just a list.",
  "Step outside and walk to the end of the street and back.",
  "Stretch for 2 minutes — neck, shoulders, back.",
  "Pick one small task you've been avoiding and start it for 2 minutes.",
];

const SUGAR_SUBSTITUTES = [
  "Have a piece of fruit instead — apple, banana, whatever's around.",
  "A handful of nuts or yogurt can take the edge off real hunger.",
  "Try a glass of water first — sometimes it's thirst, not hunger.",
  "If you have it, plain protein (eggs, cheese) will satisfy this better than sugar will.",
];

function pickRandom(arr, excludeIdx) {
  let idx = Math.floor(Math.random() * arr.length);
  if (idx === excludeIdx && arr.length > 1) idx = (idx + 1) % arr.length;
  return idx;
}

function daysBetween(a, b) {
  const ms = b - a;
  return ms / (1000 * 60 * 60 * 24);
}

function formatDuration(days) {
  const d = Math.floor(days);
  const hours = Math.floor((days - d) * 24);
  if (d === 0) {
    const mins = Math.floor(days * 24 * 60);
    if (mins < 60) return `${Math.max(mins, 0)} min`;
    return `${hours} hr`;
  }
  if (d === 1) return `1 day, ${hours} hr`;
  return `${d} days`;
}

// Each habit preset maps to an intervention category.
// 'craving' = physiological urge, breathing helps (smoking, vaping, alcohol)
// 'autopilot' = boredom/trigger-driven, breathing is a non-sequitur (doomscrolling)
// 'appetite' = mixed, worth checking if it's real hunger first (sugar)
const CATEGORY_BY_PRESET = {
  Smoking: "craving",
  Vaping: "craving",
  Alcohol: "craving",
  Doomscrolling: "autopilot",
  Sugar: "appetite",
  Other: "craving",
};

const COLORS = {
  bg: "#1B2430",
  surface: "#232E3D",
  surfaceLight: "#2B3747",
  bone: "#F2EDE4",
  slate: "#8C97A3",
  sage: "#3D6B5C",
  sageLight: "#5C9683",
  clay: "#C0734F",
  clayLight: "#D89270",
  border: "rgba(242,237,228,0.10)",
};

const fontDisplay = `"Fraunces", "Georgia", serif`;
const fontBody = `"Inter", -apple-system, sans-serif`;

const panelStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15,19,25,0.97)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 50,
  padding: 24,
  overflowY: "auto",
};

const primaryBtn = {
  width: "100%",
  padding: "14px",
  borderRadius: 10,
  border: "none",
  background: COLORS.sage,
  color: COLORS.bone,
  fontFamily: fontBody,
  fontSize: 15,
  fontWeight: 500,
  cursor: "pointer",
};

const ghostLinkBtn = {
  background: "none",
  border: "none",
  color: COLORS.sageLight,
  fontFamily: fontBody,
  fontSize: 13,
  cursor: "pointer",
  textDecoration: "underline",
};

const closeLinkBtn = {
  marginTop: 28,
  background: "none",
  border: "none",
  color: COLORS.slate,
  fontFamily: fontBody,
  fontSize: 13,
  cursor: "pointer",
  opacity: 0.6,
};

const eyebrowStyle = {
  color: COLORS.slate,
  fontFamily: fontBody,
  fontSize: 13,
  letterSpacing: 0.5,
  textTransform: "uppercase",
  marginBottom: 16,
};

// ---------- breathing ring ----------

function BreathingRing({ phase, secondsLeft }) {
  const scale = phase === "in" ? 1.35 : phase === "hold" ? 1.35 : 0.85;
  const label = phase === "in" ? "Breathe in" : phase === "hold" ? "Hold" : "Breathe out";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
      <div style={{ width: 200, height: 200, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", border: `1px solid ${COLORS.border}` }} />
        <div
          style={{
            width: 110,
            height: 110,
            borderRadius: "50%",
            background: COLORS.sage,
            transform: `scale(${scale})`,
            transition: "transform 3.6s ease-in-out",
            opacity: 0.85,
          }}
        />
        <div style={{ position: "absolute", color: COLORS.bone, fontFamily: fontBody, fontSize: 15, letterSpacing: 0.3 }}>{label}</div>
      </div>
      <div style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 13 }}>{secondsLeft}s left</div>
    </div>
  );
}

function useBreathingCycle(active, totalCycles, onDone) {
  const [phase, setPhase] = useState("in");
  const [secondsLeft, setSecondsLeft] = useState(4);
  const timerRef = useRef(null);
  const cycleRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    const sequence = [
      { phase: "in", dur: 4 },
      { phase: "hold", dur: 2 },
      { phase: "out", dur: 5 },
    ];
    let seqIdx = 0;
    let secs = sequence[0].dur;
    cycleRef.current = 0;
    setPhase(sequence[0].phase);
    setSecondsLeft(secs);

    timerRef.current = setInterval(() => {
      secs -= 1;
      if (secs <= 0) {
        seqIdx += 1;
        if (seqIdx >= sequence.length) {
          seqIdx = 0;
          cycleRef.current += 1;
          if (cycleRef.current >= totalCycles) {
            clearInterval(timerRef.current);
            onDone();
            return;
          }
        }
        secs = sequence[seqIdx].dur;
        setPhase(sequence[seqIdx].phase);
      }
      setSecondsLeft(secs);
    }, 1000);

    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const stop = () => clearInterval(timerRef.current);
  return { phase, secondsLeft, stop };
}

// ---------- onboarding ----------

function Onboarding({ onCreate }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [cost, setCost] = useState("");
  const [unit, setUnit] = useState("day");
  const [negotiatedSession, setNegotiatedSession] = useState(false);
  const presets = ["Smoking", "Doomscrolling", "Sugar", "Alcohol", "Vaping", "Other"];
  const [preset, setPreset] = useState(null);

  const category = preset ? CATEGORY_BY_PRESET[preset] : null;
  const isLastStep = category === "autopilot" ? 4 : 3;

  const canNext0 = preset !== null && (preset !== "Other" || name.trim().length > 0);
  const canNext1 = why.trim().length >= 8;

  const finalize = () =>
    onCreate({
      name: name.trim() || preset,
      category,
      negotiatedSession: category === "autopilot" ? negotiatedSession : false,
      why: why.trim(),
      costAmount: parseFloat(cost) || 0,
      costUnit: unit,
      startedAt: Date.now(),
      log: [],
    });

  return (
    <div style={{ maxWidth: 420, margin: "0 auto", padding: "60px 24px" }}>
      <p style={{ color: COLORS.sageLight, fontFamily: fontBody, fontSize: 13, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
        Step {step + 1} of {isLastStep}
      </p>

      {step === 0 && (
        <div>
          <h1 style={{ fontFamily: fontDisplay, color: COLORS.bone, fontSize: 28, fontWeight: 500, marginBottom: 12 }}>
            What are you quitting?
          </h1>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>
            One habit at a time. You can add more later.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPreset(p);
                  if (p !== "Other") setName(p);
                  else setName("");
                }}
                style={{
                  padding: "14px 12px",
                  borderRadius: 10,
                  border: `1px solid ${preset === p ? COLORS.sageLight : COLORS.border}`,
                  background: preset === p ? "rgba(61,107,92,0.18)" : COLORS.surface,
                  color: COLORS.bone,
                  fontFamily: fontBody,
                  fontSize: 14,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {p}
              </button>
            ))}
          </div>
          {preset === "Other" && (
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name the habit"
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: 10,
                border: `1px solid ${COLORS.border}`,
                background: COLORS.surface,
                color: COLORS.bone,
                fontFamily: fontBody,
                fontSize: 15,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          )}
          <button
            disabled={!canNext0}
            onClick={() => setStep(1)}
            style={{ marginTop: 28, ...primaryBtn, background: canNext0 ? COLORS.sage : COLORS.surfaceLight, color: canNext0 ? COLORS.bone : COLORS.slate, cursor: canNext0 ? "pointer" : "default" }}
          >
            Continue
          </button>
        </div>
      )}

      {step === 1 && (
        <div>
          <h1 style={{ fontFamily: fontDisplay, color: COLORS.bone, fontSize: 28, fontWeight: 500, marginBottom: 12 }}>
            Why does this matter to you?
          </h1>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>
            Write this for the version of you who'll have an urge later tonight. Be specific — this comes back to you in the hard moment.
          </p>
          <textarea
            autoFocus
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            placeholder="e.g. I want to run a 5k with my daughter without stopping to catch my breath."
            rows={4}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 10,
              border: `1px solid ${COLORS.border}`,
              background: COLORS.surface,
              color: COLORS.bone,
              fontFamily: fontBody,
              fontSize: 15,
              outline: "none",
              resize: "none",
              boxSizing: "border-box",
              lineHeight: 1.5,
            }}
          />
          <div style={{ display: "flex", gap: 10, marginTop: 28 }}>
            <button onClick={() => setStep(0)} style={{ padding: "14px 18px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}>
              Back
            </button>
            <button
              disabled={!canNext1}
              onClick={() => setStep(2)}
              style={{ flex: 1, ...primaryBtn, background: canNext1 ? COLORS.sage : COLORS.surfaceLight, color: canNext1 ? COLORS.bone : COLORS.slate, cursor: canNext1 ? "pointer" : "default" }}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 2 && category === "autopilot" && (
        <div>
          <h1 style={{ fontFamily: fontDisplay, color: COLORS.bone, fontSize: 28, fontWeight: 500, marginBottom: 12 }}>
            One more thing for doomscrolling
          </h1>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 15, lineHeight: 1.6, marginBottom: 20 }}>
            Scrolling usually isn't a craving spike — it's autopilot. The default here is a quick redirect to something else. There's also an optional mode where, if you decide you really do want to scroll, the app sets a timer with you instead of fighting you on it.
          </p>
          <button
            onClick={() => setNegotiatedSession((v) => !v)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              borderRadius: 10,
              border: `1px solid ${negotiatedSession ? COLORS.sageLight : COLORS.border}`,
              background: negotiatedSession ? "rgba(61,107,92,0.18)" : COLORS.surface,
              color: COLORS.bone,
              fontFamily: fontBody,
              fontSize: 14,
              cursor: "pointer",
              marginBottom: 28,
              textAlign: "left",
            }}
          >
            <span>Offer a timed scroll session as an option</span>
            <span
              style={{
                width: 40,
                height: 22,
                borderRadius: 12,
                background: negotiatedSession ? COLORS.sage : COLORS.surfaceLight,
                position: "relative",
                flexShrink: 0,
                marginLeft: 12,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  left: negotiatedSession ? 20 : 2,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: COLORS.bone,
                  transition: "left 0.15s ease",
                }}
              />
            </span>
          </button>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 12, lineHeight: 1.5, marginBottom: 28, marginTop: -16 }}>
            You can turn this off anytime. If it makes the urge screen feel like a wall instead of a tool, switch back to redirect-only.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setStep(1)} style={{ padding: "14px 18px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}>
              Back
            </button>
            <button onClick={() => setStep(3)} style={{ flex: 1, ...primaryBtn }}>
              Continue
            </button>
          </div>
        </div>
      )}

      {((step === 2 && category !== "autopilot") || step === 3) && (
        <div>
          <h1 style={{ fontFamily: fontDisplay, color: COLORS.bone, fontSize: 28, fontWeight: 500, marginBottom: 12 }}>
            What does this cost you?
          </h1>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>
            Optional, but seeing the number add up is its own kind of motivation. Use any currency, or skip if it doesn't apply.
          </p>
          <div style={{ display: "flex", gap: 10, marginBottom: 28 }}>
            <input
              value={cost}
              onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="0"
              inputMode="decimal"
              style={{ flex: 1, padding: "12px 14px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: COLORS.surface, color: COLORS.bone, fontFamily: fontBody, fontSize: 15, outline: "none", boxSizing: "border-box" }}
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              style={{ padding: "12px 14px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: COLORS.surface, color: COLORS.bone, fontFamily: fontBody, fontSize: 15, outline: "none" }}
            >
              <option value="day" style={{ color: "#000" }}>per day</option>
              <option value="week" style={{ color: "#000" }}>per week</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setStep(category === "autopilot" ? 2 : 1)} style={{ padding: "14px 18px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}>
              Back
            </button>
            <button onClick={finalize} style={{ flex: 1, ...primaryBtn }}>
              Start my streak
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- shared bits ----------

function ChoiceList({ options, onPick }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }}>
      {options.map((opt) => (
        <button
          key={opt.label}
          onClick={() => onPick(opt.value)}
          style={{
            padding: "14px 16px",
            borderRadius: 10,
            border: `1px solid ${COLORS.border}`,
            background: COLORS.surface,
            color: COLORS.bone,
            fontFamily: fontBody,
            fontSize: 14,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function CheckInStep({ onResolve }) {
  return (
    <>
      <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, marginBottom: 32 }}>How did that go?</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <button onClick={() => onResolve("held")} style={{ padding: "16px", borderRadius: 10, border: `1px solid ${COLORS.sageLight}`, background: "rgba(61,107,92,0.15)", color: COLORS.bone, fontFamily: fontBody, fontSize: 15, fontWeight: 500, cursor: "pointer" }}>
          The urge passed. I'm okay.
        </button>
        <button onClick={() => onResolve("slipped")} style={{ padding: "16px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}>
          I slipped.
        </button>
      </div>
    </>
  );
}

// ---------- craving flow (smoking / vaping / alcohol) ----------

function CravingFlow({ habit, onResolve, onCancel }) {
  const [stage, setStage] = useState("breathing");
  const { phase, secondsLeft, stop } = useBreathingCycle(stage === "breathing", 4, () => setStage("why"));
  const [altIdx, setAltIdx] = useState(() => pickRandom(ALT_ACTIONS, -1));

  return (
    <div style={panelStyle}>
      <div style={{ maxWidth: 400, width: "100%", textAlign: "center" }}>
        {stage === "breathing" && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, marginBottom: 32 }}>
              You're having an urge. Let's slow down first.
            </p>
            <BreathingRing phase={phase} secondsLeft={secondsLeft} />
            <button
              onClick={() => {
                stop();
                setStage("why");
              }}
              style={{ ...closeLinkBtn, marginTop: 36, textDecoration: "underline" }}
            >
              Skip ahead
            </button>
          </>
        )}

        {stage === "why" && (
          <>
            <p style={eyebrowStyle}>Your reason</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 24, lineHeight: 1.45, marginBottom: 40 }}>"{habit.why}"</p>
            <button onClick={() => setStage("action")} style={primaryBtn}>
              Still here. Show me what to do next.
            </button>
          </>
        )}

        {stage === "action" && (
          <>
            <p style={eyebrowStyle}>Do this right now</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 16 }}>{ALT_ACTIONS[altIdx]}</p>
            <button onClick={() => setAltIdx(pickRandom(ALT_ACTIONS, altIdx))} style={{ ...ghostLinkBtn, marginBottom: 36, display: "block", marginLeft: "auto", marginRight: "auto" }}>
              Suggest something else
            </button>
            <button onClick={() => setStage("check")} style={primaryBtn}>
              Done. Check in.
            </button>
          </>
        )}

        {stage === "check" && <CheckInStep onResolve={onResolve} />}

        <button onClick={onCancel} style={closeLinkBtn}>
          Close
        </button>
      </div>
    </div>
  );
}

// ---------- appetite flow (sugar) ----------

function AppetiteFlow({ habit, onResolve, onCancel }) {
  const [stage, setStage] = useState("hunger");
  const [subIdx, setSubIdx] = useState(() => pickRandom(SUGAR_SUBSTITUTES, -1));
  const [altIdx, setAltIdx] = useState(() => pickRandom(ALT_ACTIONS, -1));
  const [secondsLeft, setSecondsLeft] = useState(90);
  const timerRef = useRef(null);

  useEffect(() => {
    if (stage !== "delay") return;
    setSecondsLeft(90);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          setStage("why");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage]);

  return (
    <div style={panelStyle}>
      <div style={{ maxWidth: 400, width: "100%", textAlign: "center" }}>
        {stage === "hunger" && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 28 }}>
              Quick check before anything else —
            </p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, marginBottom: 24 }}>Are you actually hungry?</p>
            <ChoiceList
              options={[
                { label: "Yes, I haven't eaten in a while", value: "hungry" },
                { label: "No, it's something else — stress, boredom, habit", value: "not_hungry" },
              ]}
              onPick={(v) => setStage(v === "hungry" ? "substitute" : "delay")}
            />
          </>
        )}

        {stage === "substitute" && (
          <>
            <p style={eyebrowStyle}>If you're genuinely hungry</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 16 }}>{SUGAR_SUBSTITUTES[subIdx]}</p>
            <button onClick={() => setSubIdx(pickRandom(SUGAR_SUBSTITUTES, subIdx))} style={{ ...ghostLinkBtn, marginBottom: 36, display: "block", marginLeft: "auto", marginRight: "auto" }}>
              Suggest something else
            </button>
            <button onClick={() => setStage("check")} style={primaryBtn}>
              Done. Check in.
            </button>
          </>
        )}

        {stage === "delay" && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, marginBottom: 28 }}>
              Give it 90 seconds. Sugar urges that aren't real hunger usually fade fast.
            </p>
            <p style={{ color: COLORS.sageLight, fontFamily: fontDisplay, fontSize: 40, fontWeight: 500, marginBottom: 12 }}>{secondsLeft}s</p>
            <button onClick={() => setStage("why")} style={{ ...closeLinkBtn, textDecoration: "underline" }}>
              Skip ahead
            </button>
          </>
        )}

        {stage === "why" && (
          <>
            <p style={eyebrowStyle}>Your reason</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 24, lineHeight: 1.45, marginBottom: 40 }}>"{habit.why}"</p>
            <button onClick={() => setStage("action")} style={primaryBtn}>
              Still here. Show me what to do next.
            </button>
          </>
        )}

        {stage === "action" && (
          <>
            <p style={eyebrowStyle}>Do this right now</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 16 }}>{ALT_ACTIONS[altIdx]}</p>
            <button onClick={() => setAltIdx(pickRandom(ALT_ACTIONS, altIdx))} style={{ ...ghostLinkBtn, marginBottom: 36, display: "block", marginLeft: "auto", marginRight: "auto" }}>
              Suggest something else
            </button>
            <button onClick={() => setStage("check")} style={primaryBtn}>
              Done. Check in.
            </button>
          </>
        )}

        {stage === "check" && <CheckInStep onResolve={onResolve} />}

        <button onClick={onCancel} style={closeLinkBtn}>
          Close
        </button>
      </div>
    </div>
  );
}

// ---------- autopilot flow (doomscrolling) ----------

function AutopilotFlow({ habit, onResolve, onCancel }) {
  // stage: 'trigger' -> 'choice' (if negotiatedSession enabled) -> 'redirect' | 'timer' -> 'check'
  const [stage, setStage] = useState("trigger");
  const [taskIdx, setTaskIdx] = useState(() => pickRandom(REDIRECT_TASKS, -1));
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [timerCheckpoint, setTimerCheckpoint] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (stage !== "timer" || timerCheckpoint) return;
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          setTimerCheckpoint(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage, timerCheckpoint]);

  const startTimer = (mins) => {
    setSecondsLeft(mins * 60);
    setTimerCheckpoint(false);
    setStage("timer");
  };

  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;

  return (
    <div style={panelStyle}>
      <div style={{ maxWidth: 400, width: "100%", textAlign: "center" }}>
        {stage === "trigger" && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 28 }}>
              You picked up your phone. What was happening right before that?
            </p>
            <ChoiceList
              options={[
                { label: "I was bored, looking for something to do", value: "bored" },
                { label: "Avoiding something I should be doing", value: "avoiding" },
                { label: "Honestly, just habit — didn't even decide to", value: "habit" },
                { label: "Saw a notification", value: "notification" },
              ]}
              onPick={() => setStage(habit.negotiatedSession ? "choice" : "redirect")}
            />
          </>
        )}

        {stage === "choice" && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, lineHeight: 1.4, marginBottom: 28 }}>
              What do you want to do?
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button onClick={() => setStage("redirect")} style={primaryBtn}>
                Give me something else to do instead
              </button>
              <button
                onClick={() => startTimer(3)}
                style={{ padding: "16px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.bone, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}
              >
                I'll scroll, but set a 3-minute timer with me
              </button>
            </div>
          </>
        )}

        {stage === "redirect" && (
          <>
            <p style={eyebrowStyle}>Do this instead</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 16 }}>{REDIRECT_TASKS[taskIdx]}</p>
            <button onClick={() => setTaskIdx(pickRandom(REDIRECT_TASKS, taskIdx))} style={{ ...ghostLinkBtn, marginBottom: 36, display: "block", marginLeft: "auto", marginRight: "auto" }}>
              Suggest something else
            </button>
            <button onClick={() => setStage("check")} style={primaryBtn}>
              Done. Check in.
            </button>
          </>
        )}

        {stage === "timer" && !timerCheckpoint && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, marginBottom: 24 }}>
              Go ahead. The app isn't locking you out — just checking back in with you.
            </p>
            <p style={{ color: COLORS.sageLight, fontFamily: fontDisplay, fontSize: 44, fontWeight: 500, marginBottom: 36 }}>
              {mm}:{ss.toString().padStart(2, "0")}
            </p>
            <button
              onClick={() => {
                clearInterval(timerRef.current);
                setStage("check");
              }}
              style={{ ...closeLinkBtn, textDecoration: "underline" }}
            >
              I'm done early
            </button>
          </>
        )}

        {stage === "timer" && timerCheckpoint && (
          <>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 20, lineHeight: 1.4, marginBottom: 28 }}>
              Time's up. Still scrolling, or good to stop?
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button onClick={() => setStage("check")} style={primaryBtn}>
                Good to stop
              </button>
              <button
                onClick={() => startTimer(3)}
                style={{ padding: "16px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.bone, fontFamily: fontBody, fontSize: 15, cursor: "pointer" }}
              >
                Give me 3 more minutes
              </button>
            </div>
          </>
        )}

        {stage === "check" && <CheckInStep onResolve={onResolve} />}

        <button onClick={onCancel} style={closeLinkBtn}>
          Close
        </button>
      </div>
    </div>
  );
}

function UrgeFlow({ habit, onResolve, onCancel }) {
  if (habit.category === "autopilot") return <AutopilotFlow habit={habit} onResolve={onResolve} onCancel={onCancel} />;
  if (habit.category === "appetite") return <AppetiteFlow habit={habit} onResolve={onResolve} onCancel={onCancel} />;
  return <CravingFlow habit={habit} onResolve={onResolve} onCancel={onCancel} />;
}

// ---------- relapse trigger modal ----------

function RelapseModal({ onSubmit, onSkip }) {
  const [trigger, setTrigger] = useState(null);
  const options = ["Stress", "Social situation", "Boredom", "Habit / routine moment", "Tired", "Other"];
  return (
    <div style={panelStyle}>
      <div style={{ maxWidth: 400, width: "100%" }}>
        <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, lineHeight: 1.4, marginBottom: 8 }}>
          Okay. That happened — it doesn't erase your progress.
        </p>
        <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
          Your streak restarts today, but your total days quit keep counting. If you can, naming what led here helps next time.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => setTrigger(opt)}
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                border: `1px solid ${trigger === opt ? COLORS.sageLight : COLORS.border}`,
                background: trigger === opt ? "rgba(61,107,92,0.18)" : "transparent",
                color: COLORS.bone,
                fontFamily: fontBody,
                fontSize: 14,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {opt}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onSkip} style={{ padding: "14px 18px", borderRadius: 10, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 14, cursor: "pointer" }}>
            Skip
          </button>
          <button
            disabled={!trigger}
            onClick={() => onSubmit(trigger)}
            style={{ flex: 1, padding: "14px", borderRadius: 10, border: "none", background: trigger ? COLORS.sage : COLORS.surfaceLight, color: trigger ? COLORS.bone : COLORS.slate, fontFamily: fontBody, fontSize: 14, fontWeight: 500, cursor: trigger ? "pointer" : "default" }}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- home ----------

function Home({ habits, activeIdx, setActiveIdx, onUrge, onAddHabit }) {
  const habit = habits[activeIdx];
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const streakStart = habit.lastRelapseAt || habit.startedAt;
  const streakDays = daysBetween(streakStart, now);
  const totalDays = daysBetween(habit.startedAt, now);
  const relapseCount = habit.log.filter((l) => l.type === "slipped").length;

  let saved = 0;
  if (habit.costAmount > 0) {
    const perDay = habit.costUnit === "day" ? habit.costAmount : habit.costAmount / 7;
    saved = perDay * streakDays;
  }

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "40px 24px 100px" }}>
      {habits.length > 1 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 28, overflowX: "auto" }}>
          {habits.map((h, i) => (
            <button
              key={i}
              onClick={() => setActiveIdx(i)}
              style={{
                padding: "8px 14px",
                borderRadius: 20,
                border: `1px solid ${i === activeIdx ? COLORS.sageLight : COLORS.border}`,
                background: i === activeIdx ? "rgba(61,107,92,0.18)" : "transparent",
                color: i === activeIdx ? COLORS.bone : COLORS.slate,
                fontFamily: fontBody,
                fontSize: 13,
                cursor: "pointer",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {h.name}
            </button>
          ))}
          <button onClick={onAddHabit} style={{ padding: "8px 14px", borderRadius: 20, border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.slate, fontFamily: fontBody, fontSize: 13, cursor: "pointer", flexShrink: 0 }}>
            + Add
          </button>
        </div>
      )}

      <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 13, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 }}>
        Quitting {habit.name}
      </p>
      <h1 style={{ fontFamily: fontDisplay, color: COLORS.bone, fontSize: 40, fontWeight: 500, margin: "0 0 4px" }}>{formatDuration(streakDays)}</h1>
      <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 14, marginBottom: 32 }}>
        current streak{relapseCount > 0 ? ` · ${formatDuration(totalDays)} since you started` : ""}
      </p>

      <div style={{ display: "grid", gridTemplateColumns: relapseCount > 0 ? "1fr 1fr" : "1fr", gap: 12, marginBottom: 40 }}>
        {habit.costAmount > 0 && (
          <div style={{ background: COLORS.surface, borderRadius: 12, padding: "16px 18px" }}>
            <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 12, marginBottom: 4 }}>Saved this streak</p>
            <p style={{ color: COLORS.sageLight, fontFamily: fontDisplay, fontSize: 22, fontWeight: 500 }}>{saved.toFixed(0)}</p>
          </div>
        )}
        {relapseCount > 0 && (
          <div style={{ background: COLORS.surface, borderRadius: 12, padding: "16px 18px" }}>
            <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 12, marginBottom: 4 }}>Times you've restarted</p>
            <p style={{ color: COLORS.bone, fontFamily: fontDisplay, fontSize: 22, fontWeight: 500 }}>{relapseCount}</p>
          </div>
        )}
      </div>

      <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 13, lineHeight: 1.6, marginBottom: 40, fontStyle: "italic" }}>"{habit.why}"</p>

      {habit.log.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <p style={{ color: COLORS.slate, fontFamily: fontBody, fontSize: 12, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 12 }}>Recent activity</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {habit.log
              .slice(-5)
              .reverse()
              .map((entry, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: COLORS.surface, borderRadius: 8, fontFamily: fontBody, fontSize: 13 }}>
                  <span style={{ color: entry.type === "held" ? COLORS.sageLight : COLORS.clayLight }}>
                    {entry.type === "held" ? "Urge held" : `Slip${entry.trigger ? ` · ${entry.trigger}` : ""}`}
                  </span>
                  <span style={{ color: COLORS.slate }}>{new Date(entry.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      <button
        onClick={onUrge}
        style={{
          position: "fixed",
          bottom: 28,
          left: "50%",
          transform: "translateX(-50%)",
          width: "calc(100% - 48px)",
          maxWidth: 432,
          padding: "18px",
          borderRadius: 14,
          border: "none",
          background: COLORS.clay,
          color: "#FFF8F2",
          fontFamily: fontBody,
          fontSize: 16,
          fontWeight: 500,
          cursor: "pointer",
          boxShadow: "0 8px 24px rgba(192,115,79,0.35)",
        }}
      >
        I'm having an urge
      </button>
    </div>
  );
}

// ---------- root ----------

export default function QuitApp() {
  const [habits, setHabits] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showUrge, setShowUrge] = useState(false);
  const [showRelapse, setShowRelapse] = useState(false);

  const handleCreate = (habit) => {
    setHabits((prev) => [...prev, habit]);
    setActiveIdx(habits.length);
    setShowOnboarding(false);
  };

  const handleResolve = (result) => {
    setShowUrge(false);
    if (result === "held") {
      setHabits((prev) => {
        const next = [...prev];
        next[activeIdx] = { ...next[activeIdx], log: [...next[activeIdx].log, { type: "held", at: Date.now() }] };
        return next;
      });
    } else {
      setShowRelapse(true);
    }
  };

  const handleRelapseSubmit = (trigger) => {
    setHabits((prev) => {
      const next = [...prev];
      next[activeIdx] = { ...next[activeIdx], lastRelapseAt: Date.now(), log: [...next[activeIdx].log, { type: "slipped", at: Date.now(), trigger }] };
      return next;
    });
    setShowRelapse(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, fontFamily: fontBody }}>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@400;500;600&family=Inter:wght@400;500&display=swap" rel="stylesheet" />

      {showOnboarding || habits.length === 0 ? (
        <Onboarding onCreate={handleCreate} />
      ) : (
        <Home habits={habits} activeIdx={activeIdx} setActiveIdx={setActiveIdx} onUrge={() => setShowUrge(true)} onAddHabit={() => setShowOnboarding(true)} />
      )}

      {showUrge && <UrgeFlow habit={habits[activeIdx]} onResolve={handleResolve} onCancel={() => setShowUrge(false)} />}

      {showRelapse && <RelapseModal onSubmit={handleRelapseSubmit} onSkip={() => setShowRelapse(false)} />}
    </div>
  );
}
