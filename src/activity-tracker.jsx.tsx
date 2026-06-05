import { useState, useEffect } from "react";

const STORAGE_KEY = "akshith_tracker_v1";

const DEFAULT_BLOCKS = [
  { id: "wake",      label: "Wake Up",     icon: "⚡", time: "5:30 AM",             color: "#e8ff47", category: "routine" },
  { id: "breakfast", label: "Breakfast",   icon: "🥣", time: "6:00 AM",             color: "#4ade80", category: "meal" },
  { id: "gym",       label: "Gym Session", icon: "🏋️", time: "11:30 AM – 1:30 PM", color: "#ff6b35", category: "fitness" },
  { id: "lunch",     label: "Lunch",       icon: "🍗", time: "2:00 PM",             color: "#4ade80", category: "meal" },
  { id: "nap",       label: "Nap",         icon: "😴", time: "2:30 – 5:00 PM",      color: "#47c8ff", category: "rest", nightOnly: true },
  { id: "study",     label: "Study",       icon: "💻", time: "5:00 – 10:00 PM",     color: "#a78bfa", category: "study" },
  { id: "dinner",    label: "Dinner",      icon: "🍳", time: "8:00 PM",             color: "#4ade80", category: "meal" },
  { id: "sleep",     label: "Sleep",       icon: "🌙", time: "10:00 PM",  nightTime: "12:30 AM", color: "#64748b", category: "rest" },
];

const MACRO_TARGETS = { cal: 1960, protein: 207, carbs: 120, fat: 60 };

const MEALS = {
  breakfast: { name: "Breakfast", items: ["Oats 40g", "Chia 10g", "Whey 2 scoops", "Blueberries 50g"], cal: 570, protein: 62, carbs: 50, fat: 12 },
  lunch:     { name: "Lunch",     items: ["Chicken 250g", "2 Boiled Eggs"],                              cal: 480, protein: 72, carbs: 2,  fat: 17 },
  dinner:    { name: "Dinner",    items: ["Chicken 250g", "2 Boiled Eggs"],                              cal: 480, protein: 72, carbs: 2,  fat: 17 },
};

const SUPPS = [
  { id: "creatine",  label: "Creatine 5g",     when: "Pre-gym" },
  { id: "multi",     label: "Multivitamin",     when: "Breakfast" },
  { id: "d3k2",      label: "D3 + K2",          when: "Breakfast" },
  { id: "mag",       label: "Magnesium",        when: "Before sleep" },
  { id: "biotin",    label: "Biotin",           when: "Any meal" },
];

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
}

function getWeekDates() {
  const today = new Date();
  const day = today.getDay();
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - day + i);
    dates.push(d);
  }
  return dates;
}

function dateKey(d) {
  return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
}

function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}
function saveStore(s) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

function getDayData(store, key) {
  return store[key] || { blocks: {}, supps: {}, water: 0, notes: "", nightShift: false, mood: 0 };
}

export default function App() {
  const [store, setStore] = useState(loadStore);
  const [tab, setTab] = useState("today");
  const todayKey = getTodayKey();
  const day = getDayData(store, todayKey);

  function updateDay(patch) {
    const updated = { ...store, [todayKey]: { ...day, ...patch } };
    setStore(updated);
    saveStore(updated);
  }

  function toggleBlock(id) {
    updateDay({ blocks: { ...day.blocks, [id]: !day.blocks[id] } });
  }
  function toggleSupp(id) {
    updateDay({ supps: { ...day.supps, [id]: !day.supps[id] } });
  }
  function setWater(v) { updateDay({ water: Math.max(0, Math.min(12, v)) }); }

  const completedBlocks = DEFAULT_BLOCKS.filter(b => day.blocks[b.id]).length;
  const totalBlocks = DEFAULT_BLOCKS.filter(b => !b.nightOnly || day.nightShift).length;
  const progress = Math.round((completedBlocks / totalBlocks) * 100);

  const mealsLogged = ["breakfast","lunch","dinner"].filter(m => day.blocks[m]).length;
  const totalCal = mealsLogged === 3 ? MACRO_TARGETS.cal : Object.entries(MEALS).filter(([k]) => day.blocks[k]).reduce((a,[,v]) => a+v.cal, 0);
  const totalProtein = Object.entries(MEALS).filter(([k]) => day.blocks[k]).reduce((a,[,v]) => a+v.protein, 0);

  const weekDates = getWeekDates();
  const today = new Date();

  return (
    <div style={styles.root}>
      {/* Noise overlay */}
      <div style={styles.noise} />

      {/* Header */}
      <header style={styles.header}>
        <div>
          <div style={styles.headerEyebrow}>DAILY TRACKER · {new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</div>
          <div style={styles.headerTitle}>AKSHITH<span style={{color:"#e8ff47"}}>.</span></div>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.progressRing}>
            <svg width="72" height="72" viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="30" fill="none" stroke="#1e1e1e" strokeWidth="5"/>
              <circle cx="36" cy="36" r="30" fill="none" stroke="#e8ff47" strokeWidth="5"
                strokeDasharray={`${2*Math.PI*30}`}
                strokeDashoffset={`${2*Math.PI*30*(1-progress/100)}`}
                strokeLinecap="round"
                transform="rotate(-90 36 36)"
                style={{transition:"stroke-dashoffset 0.6s ease"}}
              />
              <text x="36" y="41" textAnchor="middle" fill="#e8ff47" fontSize="15" fontFamily="'Bebas Neue',sans-serif" letterSpacing="1">{progress}%</text>
            </svg>
          </div>
          <div style={styles.progressLabel}>Day<br/>Complete</div>
        </div>
      </header>

      {/* Tabs */}
      <div style={styles.tabs}>
        {["today","nutrition","week","supplements"].map(t => (
          <button key={t} style={{...styles.tab, ...(tab===t ? styles.tabActive : {})}} onClick={()=>setTab(t)}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      <div style={styles.body}>

        {/* ===== TODAY ===== */}
        {tab === "today" && (
          <div>
            {/* Night shift toggle */}
            <div style={styles.toggleRow}>
              <span style={styles.toggleLabel}>Night Shift Day</span>
              <div style={{...styles.toggle, background: day.nightShift ? "#47c8ff22" : "#1a1a1a", border: `1px solid ${day.nightShift?"#47c8ff":"#2a2a2a"}`}}
                onClick={()=>updateDay({nightShift:!day.nightShift})}>
                <div style={{...styles.toggleDot, transform: day.nightShift ? "translateX(20px)" : "translateX(0px)", background: day.nightShift?"#47c8ff":"#444"}}/>
              </div>
            </div>

            {/* Blocks */}
            <div style={styles.blockGrid}>
              {DEFAULT_BLOCKS.filter(b => !b.nightOnly || day.nightShift).map(block => {
                const done = !!day.blocks[block.id];
                return (
                  <div key={block.id} style={{...styles.block, ...(done ? {background:"#161616", borderColor:block.color+"44"} : {})}}
                    onClick={()=>toggleBlock(block.id)}>
                    <div style={{...styles.blockBar, background: block.color}} />
                    <div style={styles.blockCheck}>
                      {done
                        ? <div style={{...styles.checkCircle, background:block.color, borderColor:block.color}}>✓</div>
                        : <div style={{...styles.checkCircle, background:"transparent", borderColor:"#333", color:"transparent"}}>✓</div>
                      }
                    </div>
                    <div style={styles.blockIcon}>{block.icon}</div>
                    <div style={styles.blockInfo}>
                      <div style={{...styles.blockLabel, color: done ? block.color : "#ccc"}}>{block.label}</div>
                      <div style={styles.blockTime}>{day.nightShift && block.nightTime ? block.nightTime : block.time}</div>
                    </div>
                    {done && <div style={{...styles.doneBadge, color:block.color, borderColor:block.color+"66"}}>DONE</div>}
                  </div>
                );
              })}
            </div>

            {/* Water tracker */}
            <div style={styles.card}>
              <div style={styles.cardTitle}>💧 Water Intake</div>
              <div style={styles.waterRow}>
                <button style={styles.waterBtn} onClick={()=>setWater(day.water-1)}>−</button>
                <div style={styles.waterGlasses}>
                  {Array.from({length:12}).map((_,i)=>(
                    <div key={i} onClick={()=>setWater(i+1)}
                      style={{...styles.glass, background: i < day.water ? "#47c8ff" : "#1e1e1e", borderColor: i < day.water ? "#47c8ff" : "#2a2a2a"}} />
                  ))}
                </div>
                <button style={styles.waterBtn} onClick={()=>setWater(day.water+1)}>+</button>
              </div>
              <div style={styles.waterLabel}>{day.water * 250}ml / 3000ml target</div>
            </div>

            {/* Mood */}
            <div style={styles.card}>
              <div style={styles.cardTitle}>⚡ Energy Level</div>
              <div style={styles.moodRow}>
                {[1,2,3,4,5].map(m => (
                  <div key={m} style={{...styles.moodBtn, background: day.mood>=m?"#e8ff4722":"transparent", borderColor:day.mood>=m?"#e8ff47":"#2a2a2a", color:day.mood>=m?"#e8ff47":"#444"}}
                    onClick={()=>updateDay({mood:m})}>
                    {m}
                  </div>
                ))}
              </div>
              <div style={styles.waterLabel}>{["","Low 😔","Below avg","Average ⚡","High 💪","Beast mode 🔥"][day.mood] || "Tap to rate"}</div>
            </div>

            {/* Notes */}
            <div style={styles.card}>
              <div style={styles.cardTitle}>📝 Notes</div>
              <textarea
                style={styles.notes}
                placeholder="Anything to log today — PRs, how gym felt, sleep quality..."
                value={day.notes || ""}
                onChange={e=>updateDay({notes:e.target.value})}
              />
            </div>
          </div>
        )}

        {/* ===== NUTRITION ===== */}
        {tab === "nutrition" && (
          <div>
            {/* Macro progress */}
            <div style={styles.macroGrid}>
              {[
                {label:"CALORIES", val: Object.entries(MEALS).filter(([k])=>day.blocks[k]).reduce((a,[,v])=>a+v.cal,0), target:MACRO_TARGETS.cal, unit:"kcal", color:"#e8ff47"},
                {label:"PROTEIN",  val: totalProtein,   target:MACRO_TARGETS.protein, unit:"g",    color:"#ff6b35"},
                {label:"CARBS",    val: Object.entries(MEALS).filter(([k])=>day.blocks[k]).reduce((a,[,v])=>a+v.carbs,0), target:MACRO_TARGETS.carbs, unit:"g", color:"#47c8ff"},
                {label:"FAT",      val: Object.entries(MEALS).filter(([k])=>day.blocks[k]).reduce((a,[,v])=>a+v.fat,0),   target:MACRO_TARGETS.fat, unit:"g",   color:"#4ade80"},
              ].map(m=>(
                <div key={m.label} style={styles.macroCard}>
                  <div style={{...styles.macroLabel, color:m.color}}>{m.label}</div>
                  <div style={styles.macroVal}>{m.val}<span style={styles.macroUnit}>{m.unit}</span></div>
                  <div style={styles.macroBar}>
                    <div style={{...styles.macroFill, width:`${Math.min(100,Math.round(m.val/m.target*100))}%`, background:m.color}}/>
                  </div>
                  <div style={styles.macroTarget}>{Math.round(m.val/m.target*100)}% of {m.target}{m.unit}</div>
                </div>
              ))}
            </div>

            {/* Meal cards */}
            {Object.entries(MEALS).map(([key, meal])=>{
              const done = !!day.blocks[key];
              const colors = {breakfast:"#e8ff47", lunch:"#ff6b35", dinner:"#47c8ff"};
              const c = colors[key];
              return (
                <div key={key} style={{...styles.mealCard, borderColor: done ? c+"55" : "#222"}} onClick={()=>toggleBlock(key)}>
                  <div style={{...styles.blockBar, background:c, top:0, bottom:0, left:0, height:"auto", borderRadius:"4px 0 0 4px"}}/>
                  <div style={styles.mealHeader}>
                    <div>
                      <div style={{...styles.mealName, color: done?c:"#ccc"}}>{meal.name}</div>
                      <div style={styles.mealItems}>{meal.items.join(" · ")}</div>
                    </div>
                    <div style={{...styles.checkCircle, background:done?c:"transparent", borderColor:done?c:"#333", color:done?"#000":"transparent", marginLeft:"auto", flexShrink:0}}>✓</div>
                  </div>
                  <div style={styles.mealMacros}>
                    <span style={styles.mealMacro}><b style={{color:"#e8ff47"}}>{meal.cal}</b> kcal</span>
                    <span style={styles.mealMacro}><b style={{color:"#ff6b35"}}>{meal.protein}g</b> protein</span>
                    <span style={styles.mealMacro}><b style={{color:"#47c8ff"}}>{meal.carbs}g</b> carbs</span>
                    <span style={styles.mealMacro}><b style={{color:"#4ade80"}}>{meal.fat}g</b> fat</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ===== WEEK ===== */}
        {tab === "week" && (
          <div>
            <div style={styles.weekGrid}>
              {weekDates.map(d => {
                const key = dateKey(d);
                const data = getDayData(store, key);
                const isToday = key === todayKey;
                const done = DEFAULT_BLOCKS.filter(b=>data.blocks[b.id]).length;
                const pct = Math.round(done / DEFAULT_BLOCKS.length * 100);
                const dayName = d.toLocaleDateString("en-US",{weekday:"short"}).toUpperCase();
                const dayNum = d.getDate();
                return (
                  <div key={key} style={{...styles.weekCard, borderColor: isToday?"#e8ff47":"#222", background: isToday?"#161600":"#111"}}>
                    <div style={{fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:2, color:isToday?"#e8ff47":"#555"}}>{dayName}</div>
                    <div style={{fontFamily:"'Bebas Neue',sans-serif", fontSize:28, color:isToday?"#e8ff47":"#aaa", lineHeight:1}}>{dayNum}</div>
                    <svg width="40" height="40" viewBox="0 0 40 40" style={{margin:"8px 0"}}>
                      <circle cx="20" cy="20" r="16" fill="none" stroke="#1e1e1e" strokeWidth="3"/>
                      <circle cx="20" cy="20" r="16" fill="none" stroke={isToday?"#e8ff47":"#4ade80"} strokeWidth="3"
                        strokeDasharray={`${2*Math.PI*16}`}
                        strokeDashoffset={`${2*Math.PI*16*(1-pct/100)}`}
                        strokeLinecap="round" transform="rotate(-90 20 20)"/>
                      <text x="20" y="24" textAnchor="middle" fill={isToday?"#e8ff47":"#4ade80"} fontSize="9" fontFamily="'Bebas Neue',sans-serif">{pct}%</text>
                    </svg>
                    <div style={{fontFamily:"monospace", fontSize:10, color:"#555"}}>{done}/{DEFAULT_BLOCKS.length} tasks</div>
                    {data.mood > 0 && <div style={{fontSize:14, marginTop:4}}>{"⚡".repeat(data.mood)}</div>}
                  </div>
                );
              })}
            </div>

            {/* Weekly stats */}
            <div style={styles.card}>
              <div style={styles.cardTitle}>📊 Week Summary</div>
              {["gym","breakfast","lunch","dinner","study","sleep"].map(id=>{
                const block = DEFAULT_BLOCKS.find(b=>b.id===id);
                const count = weekDates.filter(d=>getDayData(store,dateKey(d)).blocks[id]).length;
                return (
                  <div key={id} style={styles.statRow}>
                    <span style={styles.statIcon}>{block?.icon}</span>
                    <span style={styles.statLabel}>{block?.label}</span>
                    <div style={styles.statDots}>
                      {weekDates.map((d,i)=>(
                        <div key={i} style={{...styles.statDot, background: getDayData(store,dateKey(d)).blocks[id] ? (block?.color||"#4ade80") : "#1e1e1e", borderColor: getDayData(store,dateKey(d)).blocks[id] ? (block?.color||"#4ade80") : "#2a2a2a"}}/>
                      ))}
                    </div>
                    <span style={{...styles.statCount, color: count>=5?"#4ade80":count>=3?"#e8ff47":"#ff6b35"}}>{count}/7</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== SUPPLEMENTS ===== */}
        {tab === "supplements" && (
          <div>
            <div style={{fontFamily:"monospace", fontSize:11, color:"#555", letterSpacing:2, marginBottom:16}}>TAP TO LOG · TODAY</div>
            {SUPPS.map(s=>{
              const done = !!day.supps[s.id];
              return (
                <div key={s.id} style={{...styles.suppCard, borderColor:done?"#4ade8044":"#222", background:done?"#0d1a0d":"#111"}}
                  onClick={()=>toggleSupp(s.id)}>
                  <div style={{...styles.suppDot, background:done?"#4ade80":"transparent", borderColor:done?"#4ade80":"#333", color:done?"#000":"transparent"}}>✓</div>
                  <div>
                    <div style={{fontSize:14, color:done?"#4ade80":"#ccc", fontWeight:600}}>{s.label}</div>
                    <div style={{fontFamily:"monospace", fontSize:11, color:"#555", marginTop:2}}>{s.when}</div>
                  </div>
                  {done && <div style={{marginLeft:"auto", fontFamily:"monospace", fontSize:10, color:"#4ade80", border:"1px solid #4ade8044", padding:"2px 8px", borderRadius:2}}>TAKEN</div>}
                </div>
              );
            })}

            <div style={{...styles.card, marginTop:20}}>
              <div style={styles.cardTitle}>💊 Supplement Summary</div>
              <div style={{fontFamily:"monospace", fontSize:12, color:"#555", lineHeight:2}}>
                {SUPPS.filter(s=>day.supps[s.id]).length}/{SUPPS.length} taken today<br/>
                {SUPPS.filter(s=>!day.supps[s.id]).length > 0
                  ? <span style={{color:"#ff6b35"}}>Remaining: {SUPPS.filter(s=>!day.supps[s.id]).map(s=>s.label).join(", ")}</span>
                  : <span style={{color:"#4ade80"}}>All supplements logged ✓</span>
                }
              </div>
            </div>

            <div style={{...styles.card, marginTop:12}}>
              <div style={styles.cardTitle}>📋 Stack Notes</div>
              <div style={{fontFamily:"monospace", fontSize:11, color:"#666", lineHeight:2}}>
                {[
                  "→ Creatine: take pre-gym, no need to cycle",
                  "→ D3+K2: fat-soluble, always with a meal",
                  "→ Magnesium: 30 min before sleep, not with calcium",
                  "→ Biotin: consistent daily timing preferred",
                  "→ Multi: with breakfast, not empty stomach",
                ].map((n,i)=><div key={i}>{n}</div>)}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Bottom stat bar */}
      <div style={styles.statBar}>
        <div style={styles.statBarItem}>
          <div style={{...styles.statBarVal, color:"#e8ff47"}}>{completedBlocks}/{totalBlocks}</div>
          <div style={styles.statBarLabel}>Tasks</div>
        </div>
        <div style={styles.statBarItem}>
          <div style={{...styles.statBarVal, color:"#4ade80"}}>{Object.entries(MEALS).filter(([k])=>day.blocks[k]).reduce((a,[,v])=>a+v.cal,0)}</div>
          <div style={styles.statBarLabel}>kcal</div>
        </div>
        <div style={styles.statBarItem}>
          <div style={{...styles.statBarVal, color:"#47c8ff"}}>{day.water * 250}ml</div>
          <div style={styles.statBarLabel}>Water</div>
        </div>
        <div style={styles.statBarItem}>
          <div style={{...styles.statBarVal, color:"#ff6b35"}}>{SUPPS.filter(s=>day.supps[s.id]).length}/{SUPPS.length}</div>
          <div style={styles.statBarLabel}>Supps</div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  root: {
    background: "#0a0a0a",
    minHeight: "100vh",
    color: "#f0f0f0",
    fontFamily: "'DM Sans', sans-serif",
    maxWidth: 480,
    margin: "0 auto",
    paddingBottom: 80,
    position: "relative",
  },
  noise: {
    position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999, opacity: 0.4,
    backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.08'/%3E%3C/svg%3E\")",
  },
  header: {
    padding: "32px 20px 20px",
    borderBottom: "1px solid #1a1a1a",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "linear-gradient(180deg, #0f0f0f 0%, #0a0a0a 100%)",
  },
  headerEyebrow: { fontFamily: "monospace", fontSize: 10, color: "#555", letterSpacing: 2, marginBottom: 4 },
  headerTitle: { fontFamily: "'Bebas Neue', sans-serif", fontSize: 48, letterSpacing: 3, lineHeight: 1, color: "#f0f0f0" },
  headerRight: { display: "flex", alignItems: "center", gap: 10 },
  progressRing: {},
  progressLabel: { fontFamily: "monospace", fontSize: 10, color: "#555", letterSpacing: 1, lineHeight: 1.6 },
  tabs: {
    display: "flex",
    borderBottom: "1px solid #1a1a1a",
    background: "#0a0a0a",
    position: "sticky", top: 0, zIndex: 100,
  },
  tab: {
    flex: 1, padding: "12px 4px", background: "none", border: "none", color: "#555",
    fontFamily: "monospace", fontSize: 9, letterSpacing: 1.5, cursor: "pointer",
    borderBottom: "2px solid transparent", transition: "all 0.2s",
  },
  tabActive: { color: "#e8ff47", borderBottomColor: "#e8ff47" },
  body: { padding: "20px 16px" },

  toggleRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, padding: "12px 16px", background: "#111", borderRadius: 4, border: "1px solid #1e1e1e" },
  toggleLabel: { fontFamily: "monospace", fontSize: 11, color: "#888", letterSpacing: 1 },
  toggle: { width: 44, height: 24, borderRadius: 12, cursor: "pointer", position: "relative", transition: "all 0.2s", display: "flex", alignItems: "center", padding: "0 3px" },
  toggleDot: { width: 18, height: 18, borderRadius: "50%", transition: "all 0.2s" },

  blockGrid: { display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 },
  block: {
    display: "flex", alignItems: "center", gap: 12,
    background: "#111", border: "1px solid #1e1e1e", borderRadius: 4,
    padding: "14px 16px", cursor: "pointer", position: "relative",
    overflow: "hidden", transition: "all 0.15s",
  },
  blockBar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 3, borderRadius: "4px 0 0 4px" },
  blockCheck: { flexShrink: 0 },
  checkCircle: {
    width: 22, height: 22, borderRadius: "50%", border: "2px solid",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 11, fontWeight: 700, transition: "all 0.2s", color: "#000",
  },
  blockIcon: { fontSize: 20, flexShrink: 0 },
  blockInfo: { flex: 1 },
  blockLabel: { fontSize: 14, fontWeight: 600, marginBottom: 2, transition: "color 0.2s" },
  blockTime: { fontFamily: "monospace", fontSize: 10, color: "#555", letterSpacing: 0.5 },
  doneBadge: { fontFamily: "monospace", fontSize: 9, letterSpacing: 2, border: "1px solid", padding: "2px 6px", borderRadius: 2 },

  card: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 4, padding: 20, marginBottom: 12 },
  cardTitle: { fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 1, color: "#ccc", marginBottom: 14 },

  waterRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 8 },
  waterBtn: { background: "#1e1e1e", border: "1px solid #2a2a2a", color: "#aaa", width: 32, height: 32, borderRadius: 4, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  waterGlasses: { display: "flex", gap: 5, flex: 1, flexWrap: "wrap" },
  glass: { width: 18, height: 22, borderRadius: 3, border: "1px solid", cursor: "pointer", transition: "all 0.15s" },
  waterLabel: { fontFamily: "monospace", fontSize: 11, color: "#555", letterSpacing: 1 },

  moodRow: { display: "flex", gap: 8, marginBottom: 8 },
  moodBtn: { flex: 1, padding: "10px 0", border: "1px solid", borderRadius: 4, cursor: "pointer", fontFamily: "monospace", fontSize: 14, textAlign: "center", transition: "all 0.15s", fontWeight: 700 },

  notes: { width: "100%", background: "#0d0d0d", border: "1px solid #1e1e1e", borderRadius: 4, color: "#aaa", fontFamily: "monospace", fontSize: 12, padding: 12, resize: "none", height: 80, outline: "none", lineHeight: 1.6, boxSizing: "border-box" },

  macroGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 },
  macroCard: { background: "#111", border: "1px solid #1e1e1e", borderRadius: 4, padding: 16 },
  macroLabel: { fontFamily: "monospace", fontSize: 9, letterSpacing: 2, marginBottom: 4 },
  macroVal: { fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, lineHeight: 1, marginBottom: 8 },
  macroUnit: { fontSize: 14, marginLeft: 2 },
  macroBar: { height: 3, background: "#1e1e1e", borderRadius: 2, marginBottom: 6 },
  macroFill: { height: "100%", borderRadius: 2, transition: "width 0.5s ease" },
  macroTarget: { fontFamily: "monospace", fontSize: 10, color: "#555" },

  mealCard: { background: "#111", border: "1px solid", borderRadius: 4, padding: "16px 16px 16px 20px", marginBottom: 10, position: "relative", cursor: "pointer", transition: "all 0.15s", overflow: "hidden" },
  mealHeader: { display: "flex", alignItems: "center", gap: 12, marginBottom: 10 },
  mealName: { fontSize: 15, fontWeight: 600, marginBottom: 2, transition: "color 0.2s" },
  mealItems: { fontFamily: "monospace", fontSize: 10, color: "#555" },
  mealMacros: { display: "flex", gap: 12, fontFamily: "monospace", fontSize: 10, color: "#666" },
  mealMacro: {},

  weekGrid: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 16 },
  weekCard: { background: "#111", border: "1px solid", borderRadius: 4, padding: "10px 6px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 },

  statRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 },
  statIcon: { fontSize: 16, flexShrink: 0 },
  statLabel: { fontFamily: "monospace", fontSize: 11, color: "#888", width: 70, flexShrink: 0 },
  statDots: { display: "flex", gap: 5, flex: 1 },
  statDot: { width: 14, height: 14, borderRadius: "50%", border: "1px solid" },
  statCount: { fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 1, minWidth: 36, textAlign: "right" },

  suppCard: { background: "#111", border: "1px solid", borderRadius: 4, padding: "16px", marginBottom: 8, display: "flex", alignItems: "center", gap: 14, cursor: "pointer", transition: "all 0.15s" },
  suppDot: { width: 26, height: 26, borderRadius: "50%", border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, transition: "all 0.2s", flexShrink: 0 },

  statBar: {
    position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
    width: "100%", maxWidth: 480,
    background: "#0d0d0d", borderTop: "1px solid #1e1e1e",
    display: "flex", padding: "12px 0",
  },
  statBarItem: { flex: 1, textAlign: "center" },
  statBarVal: { fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: 1 },
  statBarLabel: { fontFamily: "monospace", fontSize: 9, color: "#555", letterSpacing: 1 },
};