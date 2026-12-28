import React, { useEffect, useState } from "react";
import { supabase, isConfigured } from "./supabase";
import { Trophy, ShieldCheck, UserRound, LogOut, Coins, Activity, BookOpen, Users } from "lucide-react";

function Brand() {
  return <div className="brand"><div className="brand-mark"><Trophy size={25}/></div><div><b>AK CRICKET ARENA</b><small>CRICKET • COMMUNITY • QUIZ</small></div></div>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [targetId, setTargetId] = useState("");
  const [points, setPoints] = useState("100");
  const [reason, setReason] = useState("Admin adjustment");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProfile();
    else { setProfile(null); setUsers([]); }
  }, [session]);

  async function loadProfile() {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
    if (error) { setNotice(error.message); return; }
    setProfile(data);
    if (data.role === "admin") loadAdminData();
  }

  async function loadAdminData() {
    const [{ data: u, error: ue }, { data: h, error: he }] = await Promise.all([
      supabase.from("profiles").select("id, display_name, email, points, created_at").order("created_at", { ascending: false }),
      supabase.from("point_ledger").select("id, user_id, delta, reason, created_at").order("created_at", { ascending: false }).limit(30)
    ]);
    if (ue) setNotice(ue.message); else setUsers(u || []);
    if (he) setNotice(he.message); else setHistory(h || []);
  }

  async function authenticate(e) {
    e.preventDefault(); setLoading(true); setNotice("");
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: displayName } }
        });
        if (error) throw error;
        setNotice("Registration submitted. If email confirmation is enabled, verify your email before logging in.");
        setMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) { setNotice(err.message || "Something went wrong."); }
    finally { setLoading(false); }
  }

  async function signOut() { await supabase.auth.signOut(); setNotice("You have signed out."); }

  async function adjustPoints(e) {
    e.preventDefault(); setNotice("");
    const amount = Number(points);
    if (!targetId || !Number.isInteger(amount) || amount <= 0) {
      setNotice("Select a user and enter a positive whole number of points."); return;
    }
    const { error } = await supabase.rpc("admin_adjust_points", {
      target_user_id: targetId, point_change: amount, change_reason: reason
    });
    if (error) setNotice(error.message);
    else { setNotice("Quiz Points updated and recorded in the audit ledger."); loadAdminData(); }
  }

  async function removePoints(e) {
    e.preventDefault(); setNotice("");
    const amount = Number(points);
    if (!targetId || !Number.isInteger(amount) || amount <= 0) {
      setNotice("Select a user and enter a positive whole number of points."); return;
    }
    const { error } = await supabase.rpc("admin_adjust_points", {
      target_user_id: targetId, point_change: -amount, change_reason: reason
    });
    if (error) setNotice(error.message);
    else { setNotice("Quiz Points updated and recorded in the audit ledger."); loadAdminData(); }
  }

  if (!isConfigured) return <main className="page"><header><Brand/></header><section className="hero"><span className="eyebrow">WEBSITE STARTER</span><h1>Your cricket community starts here.</h1><p>Connect your Supabase project to enable registration, secure sign-in, user profiles and the admin dashboard.</p><div className="notice">Setup needed: copy <code>.env.example</code> to <code>.env</code> and add your Supabase Project URL and anon key. Follow README.md.</div></section><FeatureGrid/></main>;

  return <main className="page">
    <header><Brand/>{session && <button className="ghost" onClick={signOut}><LogOut size={16}/> Sign out</button>}</header>
    {!session ? <section className="auth-wrap">
      <div className="hero compact"><span className="eyebrow">WELCOME TO THE ARENA</span><h1>Cricket brings us together.</h1><p>Follow cricket information, explore team stats and take part in free knowledge quizzes.</p></div>
      <form className="panel auth" onSubmit={authenticate}>
        <h2>{mode === "login" ? "User Login" : "Create Account"}</h2>
        {mode === "register" && <label>Display name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} required maxLength="60"/></label>}
        <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength="8" autoComplete={mode === "login" ? "current-password" : "new-password"}/></label>
        <button className="primary" disabled={loading}>{loading ? "Please wait…" : mode === "login" ? "Login" : "Register"}</button>
        <p className="muted">{mode === "login" ? "New here?" : "Already registered?"} <button type="button" className="text-btn" onClick={()=>setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Login"}</button></p>
      </form>
    </section> : <section className="content">
      <div className="welcome"><div><span className="eyebrow">{profile?.role === "admin" ? "SUPER ADMIN" : "MEMBER DASHBOARD"}</span><h1>Hello, {profile?.display_name || session.user.email}</h1><p>Welcome to AK Cricket Arena.</p></div><div className="points-card"><Coins/><small>Quiz Points</small><b>{profile?.points ?? 0}</b></div></div>
      {profile?.role === "admin" ? <AdminPanel users={users} targetId={targetId} setTargetId={setTargetId} points={points} setPoints={setPoints} reason={reason} setReason={setReason} adjustPoints={adjustPoints} removePoints={removePoints} history={history} reload={loadAdminData}/> : <FeatureGrid/>}
      <div className="notice">Quiz Points are non-transferable, have no cash value and cannot be redeemed or withdrawn.</div>
    </section>}
    {notice && <div className="toast">{notice}</div>}
    <footer>© {new Date().getFullYear()} AK Cricket Arena · Virtual quiz points only</footer>
  </main>;
}

function FeatureGrid() {
  const items = [
    [Activity, "Match Center", "Follow fixtures, scores and match information."],
    [Trophy, "Team Statistics", "Explore team records and historical performance."],
    [BookOpen, "Cricket Quiz", "Test cricket knowledge with free quizzes."],
    [Users, "Community", "A public place for cricket fans."]
  ];
  return <div className="features">{items.map(([Icon,title,desc])=><article className="feature" key={title}><Icon/><h3>{title}</h3><p>{desc}</p></article>)}</div>;
}

function AdminPanel({users,targetId,setTargetId,points,setPoints,reason,setReason,adjustPoints,removePoints,history,reload}) {
  return <div className="admin-grid">
    <section className="panel">
      <div className="panel-title"><ShieldCheck/><div><h2>Super Admin Panel</h2><p>Manage user quiz points and review activity.</p></div></div>
      <form onSubmit={adjustPoints} className="stack">
        <label>Select user<select value={targetId} onChange={e=>setTargetId(e.target.value)} required><option value="">Choose a user</option>{users.map(u=><option key={u.id} value={u.id}>{u.display_name || u.email || u.id} · {u.points} pts</option>)}</select></label>
        <label>Points<input type="number" min="1" step="1" value={points} onChange={e=>setPoints(e.target.value)} required/></label>
        <label>Reason<input value={reason} onChange={e=>setReason(e.target.value)} maxLength="120" required/></label>
        <div className="button-row"><button className="primary" type="submit">Add Points</button><button className="danger" type="button" onClick={removePoints}>Remove Points</button></div>
      </form>
    </section>
    <section className="panel">
      <div className="panel-title"><UserRound/><div><h2>Registered Users</h2><p>{users.length} user profiles</p></div><button className="small ghost" onClick={reload}>Refresh</button></div>
      <div className="user-list">{users.map(u=><div className="user-row" key={u.id}><div><b>{u.display_name || "Member"}</b><small>{u.email || u.id.slice(0,8)}</small></div><strong>{u.points} pts</strong></div>)}</div>
    </section>
    <section className="panel full">
      <h2>Recent Points Activity</h2>
      <div className="user-list">{history.length ? history.map(h=><div className="user-row" key={h.id}><div><b>{h.reason}</b><small>{new Date(h.created_at).toLocaleString()}</small></div><strong className={h.delta >= 0 ? "positive" : "negative"}>{h.delta > 0 ? "+" : ""}{h.delta}</strong></div>) : <p className="muted">No activity yet.</p>}</div>
    </section>
  </div>;
}
