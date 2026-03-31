import { useState, useEffect } from "react";

const GOAL = 3;
const XP_PER_LEVEL = 100;
const XP_PER_QUEST = 40;

const COLORS = [
  { bg: "#fce4ec", border: "#f48fb1", check: "#e91e8c", text: "#880e4f", shine: "#fff0f5" },
  { bg: "#e8f5e9", border: "#a5d6a7", check: "#43a047", text: "#1b5e20", shine: "#f0fff1" },
  { bg: "#e3f2fd", border: "#90caf9", check: "#1e88e5", text: "#0d47a1", shine: "#f0f8ff" },
  { bg: "#fff8e1", border: "#ffe082", check: "#f9a825", text: "#e65100", shine: "#fffdf0" },
  { bg: "#f3e5f5", border: "#ce93d8", check: "#8e24aa", text: "#4a148c", shine: "#fdf0ff" },
  { bg: "#e0f7fa", border: "#80deea", check: "#00acc1", text: "#006064", shine: "#f0fdff" },
  { bg: "#fbe9e7", border: "#ffab91", check: "#f4511e", text: "#bf360c", shine: "#fff4f0" },
  { bg: "#f9fbe7", border: "#e6ee9c", check: "#9ccc65", text: "#33691e", shine: "#fdfff0" },
];

const DEFAULT_HABITS = [
  "5,000 steps","10,000 steps","eyesight massage","hand massage","nail massage",
  "eyelid massage","flossing","gasha","night-time sleep mask","80oz of water",
  "read 20 mins","tidy up 1 area","meditate for 5 mins","go for a walk outside",
  "stretch or do yoga","no screen time after 9pm",
];

const LEVEL_TITLES = ["seedling","sprout","blossom","garden keeper","nature whisperer",
  "stargazer","dream weaver","cloud walker","sky sage","celestial"];
const getLevelTitle = lvl => LEVEL_TITLES[Math.min(lvl - 1, LEVEL_TITLES.length - 1)];
const todayStr = () => new Date().toISOString().slice(0, 10);

// --- Storage helpers (localStorage for PWA) ---
const load = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
};
const save = (key, val) => {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
};

// --- SVG Components ---
const Cloud = ({ cx, cy, scale = 1, tint = "white", opacity = 1 }) => {
  const s = scale;
  return (
    <g transform={`translate(${cx},${cy}) scale(${s})`} opacity={opacity}>
      <ellipse cx="0" cy="12" rx="52" ry="22" fill={tint} stroke="#e0d0f0" strokeWidth={1.2/s}/>
      <ellipse cx="-22" cy="4" rx="26" ry="24" fill={tint} stroke="#e0d0f0" strokeWidth={1.2/s}/>
      <ellipse cx="6" cy="-2" rx="30" ry="26" fill={tint} stroke="#e0d0f0" strokeWidth={1.2/s}/>
      <ellipse cx="30" cy="6" rx="24" ry="22" fill={tint} stroke="#e0d0f0" strokeWidth={1.2/s}/>
      <ellipse cx="0" cy="12" rx="52" ry="22" fill="white" opacity="0.3"/>
    </g>
  );
};

const FlameIcon = ({ lit }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8 14c-3 0-5-2-5-4.5C3 7 4.5 5.5 5 4c.3 1 1 1.5 1 1.5C6 4 7 2 8 1c0 2 2 3 2 5 .5-.5.5-1.5.5-1.5C12 6 13 8 13 9.5 13 12 11 14 8 14z"
      fill={lit ? "#f9a825" : "#d0c0e8"} stroke={lit ? "#e65100" : "#b8a8d0"} strokeWidth="0.8"/>
    {lit && <path d="M8 12c-1.5 0-2.5-1-2.5-2.2C5.5 8.5 6.5 8 7 7.2c0 .8.5 1.2 1 1.2C8 7.5 8.5 7 8.5 6.5 9.5 7 10 8 10 9c0 1.5-1 3-2 3z" fill="#fff176" opacity="0.7"/>}
  </svg>
);

const StarIcon = ({ filled }) => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <polygon points="6.5,1 8,5 12,5.5 9,8 10,12 6.5,10 3,12 4,8 1,5.5 5,5"
      fill={filled ? "#f9a825" : "#e0d0f4"} stroke={filled ? "#e65100" : "#c8b8e8"} strokeWidth="0.8"/>
  </svg>
);

const XpBar = ({ pct, done }) => (
  <div style={{ position:"relative", height:18, borderRadius:99, background:"#e8d8f8", border:"2px solid #c9a8e8", overflow:"hidden" }}>
    <div style={{ position:"absolute", inset:0, borderRadius:99, background: done ? "linear-gradient(90deg,#a8e8b8,#60d080)" : "linear-gradient(90deg,#f8b8d8,#d898f8)", width:`${pct}%`, transition:"width 0.5s cubic-bezier(.34,1.56,.64,1)", boxShadow: done ? "inset 0 2px 0 #c8f8d8" : "inset 0 2px 0 #fcd8f0" }}/>
    <div style={{ position:"absolute", inset:0, background:"repeating-linear-gradient(90deg,transparent,transparent 18px,rgba(255,255,255,0.18) 18px,rgba(255,255,255,0.18) 20px)" }}/>
  </div>
);

const card = (extra = {}) => ({
  background: "rgba(255,255,255,0.65)", border: "2px solid #dcc8f8",
  borderRadius: 16, padding: "12px 14px", backdropFilter: "blur(6px)", ...extra
});

// --- Main App ---
export default function App() {
  const [tab, setTab] = useState("quest");
  const [habits, setHabits] = useState(() =>
    load("habits-v1", { habits: DEFAULT_HABITS.map((name, i) => ({ id: i, name, checked: false, color: COLORS[i % COLORS.length] })), nextId: DEFAULT_HABITS.length }).habits
  );
  const [nextId, setNextId] = useState(() =>
    load("habits-v1", { nextId: DEFAULT_HABITS.length }).nextId
  );
  const [newHabit, setNewHabit] = useState("");
  const [popIds, setPopIds] = useState([]);

  const [xp, setXp] = useState(() => load("gamestate-v1", {}).xp || 0);
  const [streak, setStreak] = useState(() => load("gamestate-v1", {}).streak || 0);
  const [lastQuestDate, setLastQuestDate] = useState(() => load("gamestate-v1", {}).lastQuestDate || null);
  const [completionCounts, setCompletionCounts] = useState(() => load("gamestate-v1", {}).completionCounts || {});
  const [questClaimed, setQuestClaimed] = useState(() => load("gamestate-v1", {}).lastQuestDate === todayStr());

  const [xpAnim, setXpAnim] = useState(null);
  const [levelUp, setLevelUp] = useState(false);

  const checked = habits.filter(h => h.checked).length;
  const questDone = checked >= GOAL;
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpInLevel = xp % XP_PER_LEVEL;
  const xpPct = Math.round((xpInLevel / XP_PER_LEVEL) * 100);
  const questBarPct = Math.min(Math.round((checked / GOAL) * 100), 100);
  const streakDots = Array.from({ length: 7 }, (_, i) => i < (streak % 7 === 0 && streak > 0 ? 7 : streak % 7));

  const saveHabits = (h, nid) => save("habits-v1", { habits: h, nextId: nid });
  const saveGame = (newXp, newStreak, newCounts, newDate) =>
    save("gamestate-v1", { xp: newXp, streak: newStreak, lastQuestDate: newDate, completionCounts: newCounts });

  const toggle = id => {
    const updated = habits.map(h => h.id === id ? { ...h, checked: !h.checked } : h);
    setHabits(updated); saveHabits(updated, nextId);
    setPopIds(p => [...p, id]);
    setTimeout(() => setPopIds(p => p.filter(x => x !== id)), 350);
  };

  const claimReward = () => {
    if (questClaimed || !questDone) return;
    const prevLvl = Math.floor(xp / XP_PER_LEVEL) + 1;
    const newXp = xp + XP_PER_QUEST;
    const newLvl = Math.floor(newXp / XP_PER_LEVEL) + 1;
    const today = todayStr();
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const newStreak = lastQuestDate === yesterday ? streak + 1 : 1;
    const newCounts = { ...completionCounts };
    habits.filter(h => h.checked).forEach(h => { newCounts[h.name] = (newCounts[h.name] || 0) + 1; });
    setXp(newXp); setStreak(newStreak); setQuestClaimed(true);
    setLastQuestDate(today); setCompletionCounts(newCounts);
    setXpAnim(`+${XP_PER_QUEST} xp`);
    setTimeout(() => setXpAnim(null), 1800);
    saveGame(newXp, newStreak, newCounts, today);
    if (newLvl > prevLvl) setTimeout(() => { setLevelUp(true); setTimeout(() => setLevelUp(false), 2200); }, 400);
  };

  const remove = id => { const u = habits.filter(h => h.id !== id); setHabits(u); saveHabits(u, nextId); };

  const add = () => {
    const name = newHabit.trim(); if (!name) return;
    const nid = nextId;
    const u = [...habits, { id: nid, name, checked: false, color: COLORS[nid % COLORS.length] }];
    setHabits(u); setNextId(nid + 1); setNewHabit(""); saveHabits(u, nid + 1);
  };

  const reset = () => {
    const u = habits.map(h => ({ ...h, checked: false }));
    setHabits(u); setQuestClaimed(false); saveHabits(u, nextId);
  };

  const sortedStats = Object.entries(completionCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxCount = sortedStats[0]?.[1] || 1;

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(150deg,#fde8f5 0%,#f0e0ff 20%,#dceeff 50%,#d6f5f0 75%,#fef0e0 100%)", padding:"0.5rem" }}>
      <svg style={{ position:"fixed", top:0, left:0, width:"100%", height:"300px", pointerEvents:"none", overflow:"visible", zIndex:0 }}>
        <Cloud cx={70} cy={55} scale={0.85} tint="#fef0fa" opacity={0.95}/>
        <Cloud cx="75%" cy={40} scale={0.7} tint="#f0e8ff" opacity={0.9}/>
        <Cloud cx="45%" cy={90} scale={0.55} tint="#e8f4ff" opacity={0.8}/>
      </svg>

      {levelUp && (
        <div style={{ position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)", background:"rgba(255,255,255,0.96)", border:"3px solid #d898f8", borderRadius:20, padding:"20px 36px", textAlign:"center", zIndex:99, boxShadow:"0 4px 0 #d0a8f8" }}>
          <div style={{ fontSize:28 }}>✨</div>
          <div style={{ fontSize:20, fontWeight:500, color:"#6040a0", marginTop:4 }}>level up!</div>
          <div style={{ fontSize:14, color:"#a080c0", marginTop:2 }}>you are now a {getLevelTitle(level)}</div>
        </div>
      )}

      <div style={{ maxWidth:460, margin:"0 auto", padding:"1.5rem 1rem 3rem", position:"relative", zIndex:1, fontFamily:"var(--font-sans)" }}>

        <div style={{ textAlign:"center", marginBottom:"1rem" }}>
          <div style={{ fontSize:12, letterSpacing:3, color:"#b090d0", fontWeight:500, textTransform:"uppercase", marginBottom:4 }}>today's quest</div>
          <h1 style={{ margin:0, fontSize:26, fontWeight:500, color:"#6040a0", letterSpacing:1 }}>daily habits</h1>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:"1rem" }}>
          <div style={card()}>
            <div style={{ fontSize:11, color:"#a080c0", textTransform:"uppercase", letterSpacing:2, marginBottom:6 }}>level {level}</div>
            <div style={{ fontSize:16, fontWeight:500, color:"#6040a0", marginBottom:2 }}>{getLevelTitle(level)}</div>
            <div style={{ fontSize:11, color:"#b090d0", marginBottom:8 }}>{xpInLevel} / {XP_PER_LEVEL} xp</div>
            <div style={{ position:"relative", height:10, borderRadius:99, background:"#e8d8f8", border:"1.5px solid #c9a8e8", overflow:"hidden" }}>
              <div style={{ height:"100%", borderRadius:99, background:"linear-gradient(90deg,#d898f8,#9060e0)", width:`${xpPct}%`, transition:"width 0.6s cubic-bezier(.34,1.56,.64,1)", boxShadow:"inset 0 2px 0 #f0d0ff" }}/>
            </div>
            {xpAnim && <div style={{ fontSize:13, color:"#8e24aa", fontWeight:500, marginTop:6, textAlign:"center" }}>{xpAnim}</div>}
          </div>
          <div style={card({ border:"2px solid #ffd8a8" })}>
            <div style={{ fontSize:11, color:"#e09050", textTransform:"uppercase", letterSpacing:2, marginBottom:6 }}>streak</div>
            <div style={{ display:"flex", alignItems:"baseline", gap:6, marginBottom:6 }}>
              <FlameIcon lit={streak > 0}/>
              <span style={{ fontSize:22, fontWeight:500, color: streak > 0 ? "#e65100" : "#c0a8d0", lineHeight:1 }}>{streak}</span>
              <span style={{ fontSize:12, color:"#b09080" }}>days</span>
            </div>
            <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
              {streakDots.map((lit, i) => <StarIcon key={i} filled={lit}/>)}
            </div>
            <div style={{ fontSize:11, color:"#c09080", marginTop:5 }}>this week</div>
          </div>
        </div>

        <div style={{ display:"flex", gap:6, marginBottom:"1rem", background:"rgba(255,255,255,0.55)", border:"2px solid #dcc8f8", borderRadius:14, padding:4 }}>
          {["quest","stats"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex:1, padding:"7px 0", borderRadius:10, border:"none", cursor:"pointer", fontSize:13, fontWeight:500, background: tab===t ? "rgba(216,152,248,0.35)" : "transparent", color: tab===t ? "#5030a0" : "#a080c0", transition:"background 0.2s" }}>
              {t === "quest" ? "today's quest" : "habit stats"}
            </button>
          ))}
        </div>

        {tab === "quest" && (
          <>
            <div style={card({ marginBottom:"1rem" })}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  <span style={{ fontSize:13, color:"#9070c0", fontWeight:500 }}>quest progress</span>
                  <span style={{ fontSize:11, fontWeight:500, padding:"2px 8px", background: questDone?"#e0f8e8":"#f0e4ff", color: questDone?"#2e7d32":"#7040b0", border:`1.5px solid ${questDone?"#a5d6a7":"#c8a8e8"}`, borderRadius:99 }}>{checked} / {GOAL}</span>
                </div>
                <span style={{ fontSize:12, color: questDone?"#43a047":"#a080c0", fontWeight: questDone?500:400 }}>
                  {questDone ? (questClaimed ? "claimed!" : "ready!") : `${GOAL - checked} more`}
                </span>
              </div>
              <XpBar pct={questBarPct} done={questDone}/>
              {questDone && !questClaimed && (
                <button onClick={claimReward} style={{ marginTop:10, width:"100%", padding:"9px 0", borderRadius:12, background:"linear-gradient(90deg,#f8b8d8,#d898f8)", border:"2px solid #c888e8", cursor:"pointer", fontSize:14, fontWeight:500, color:"#5030a0", boxShadow:"0 3px 0 #c888e8" }}>
                  claim reward — +{XP_PER_QUEST} xp
                </button>
              )}
              {questClaimed && <div style={{ marginTop:8, textAlign:"center", fontSize:13, color:"#43a047", fontWeight:500 }}>reward claimed! see you tomorrow.</div>}
            </div>

            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {habits.map(h => {
                const popping = popIds.includes(h.id);
                return (
                  <div key={h.id} onClick={() => toggle(h.id)} style={{ display:"flex", alignItems:"center", gap:10, background: h.checked ? h.color.bg : "rgba(255,255,255,0.7)", border:`2px solid ${h.checked ? h.color.border : "#e8d8f8"}`, borderRadius:14, padding:"10px 12px", cursor:"pointer", transform: popping?"scale(1.03)":"scale(1)", transition:"transform 0.15s cubic-bezier(.34,1.56,.64,1), background 0.2s, border 0.2s", boxShadow: h.checked?`0 2px 0 ${h.color.border}`:"0 2px 0 #e0d0f0", backdropFilter:"blur(4px)", position:"relative", overflow:"hidden" }}>
                    {h.checked && <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${h.color.border},${h.color.check})`, borderRadius:"14px 14px 0 0" }}/>}
                    <div style={{ width:24, height:24, borderRadius:8, flexShrink:0, border:`2px solid ${h.checked?h.color.check:"#c8a8e8"}`, background: h.checked?h.color.check:h.color.shine, display:"flex", alignItems:"center", justifyContent:"center", boxShadow: h.checked?`0 2px 0 ${h.color.border}`:"0 2px 0 #e0d0f0", transition:"all 0.15s" }}>
                      {h.checked && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span style={{ flex:1, fontSize:14, color: h.checked?h.color.text:"#5040a0", textDecoration: h.checked?"line-through":"none", opacity: h.checked?0.75:1, userSelect:"none" }}>{h.name}</span>
                    <button onClick={e => { e.stopPropagation(); remove(h.id); }} style={{ background:"none", border:"none", cursor:"pointer", color:"#c0a8e0", fontSize:18, lineHeight:1, padding:"2px 4px" }}>×</button>
                  </div>
                );
              })}
            </div>

            <div style={{ display:"flex", gap:8, marginTop:"1.2rem" }}>
              <input type="text" placeholder="add a new habit..." value={newHabit} onChange={e => setNewHabit(e.target.value)} onKeyDown={e => e.key === "Enter" && add()}/>
              <button onClick={add} style={{ fontSize:14, padding:"0 16px", background:"rgba(255,255,255,0.75)", border:"2px solid #dcc8f8", borderRadius:12, color:"#7050b0", fontWeight:500, cursor:"pointer", whiteSpace:"nowrap" }}>+ add</button>
            </div>
            <div style={{ marginTop:"1rem", textAlign:"center" }}>
              <button onClick={reset} style={{ fontSize:12, color:"#b090d0", background:"none", border:"none", cursor:"pointer", textDecoration:"underline", opacity:0.7 }}>reset for a new day</button>
            </div>
          </>
        )}

        {tab === "stats" && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:"1rem" }}>
              {[
                { label:"total completions", value: Object.values(completionCounts).reduce((a,b)=>a+b,0) },
                { label:"quests completed", value: Math.floor(xp / XP_PER_QUEST) },
                { label:"day streak", value: `${streak}d` },
              ].map(s => (
                <div key={s.label} style={{ background:"rgba(255,255,255,0.65)", border:"2px solid #dcc8f8", borderRadius:14, padding:"10px", backdropFilter:"blur(6px)", textAlign:"center" }}>
                  <div style={{ fontSize:20, fontWeight:500, color:"#6040a0" }}>{s.value}</div>
                  <div style={{ fontSize:10, color:"#a080c0", marginTop:3, lineHeight:1.3 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={card({ marginBottom:"1rem" })}>
              <div style={{ fontSize:13, fontWeight:500, color:"#6040a0", marginBottom:12 }}>most completed habits</div>
              {sortedStats.length === 0 ? (
                <div style={{ fontSize:13, color:"#b090d0", textAlign:"center", padding:"12px 0" }}>complete some quests to see your stats!</div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {sortedStats.map(([name, count], i) => {
                    const c = COLORS[i % COLORS.length];
                    return (
                      <div key={name}>
                        <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:4 }}>
                          <span style={{ color:"#5040a0", flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", paddingRight:8 }}>{name}</span>
                          <span style={{ color:"#9070c0", fontWeight:500, flexShrink:0 }}>{count}×</span>
                        </div>
                        <div style={{ height:10, borderRadius:99, background:"#f0e8ff", overflow:"hidden", border:`1px solid ${c.border}` }}>
                          <div style={{ height:"100%", borderRadius:99, background:`linear-gradient(90deg,${c.border},${c.check})`, width:`${Math.round((count/maxCount)*100)}%`, transition:"width 0.6s cubic-bezier(.34,1.56,.64,1)" }}/>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={card()}>
              <div style={{ fontSize:13, fontWeight:500, color:"#6040a0", marginBottom:10 }}>all-time rank</div>
              {sortedStats.length === 0 ? (
                <div style={{ fontSize:13, color:"#b090d0", textAlign:"center" }}>no data yet</div>
              ) : sortedStats.map(([name, count], i) => (
                <div key={name} style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom: i < sortedStats.length-1 ? "1px solid #ede0ff" : "none" }}>
                  <div style={{ width:22, height:22, borderRadius:8, background: i===0?"#fff8e1":i===1?"#f5f5f5":"#fce8e0", border:`1.5px solid ${i===0?"#ffe082":i===1?"#e0e0e0":"#ffab91"}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:500, color: i===0?"#f9a825":i===1?"#9e9e9e":"#f4511e", flexShrink:0 }}>{i+1}</div>
                  <span style={{ flex:1, fontSize:13, color:"#5040a0", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{name}</span>
                  <span style={{ fontSize:12, color:"#9070c0", flexShrink:0 }}>{count} times</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}