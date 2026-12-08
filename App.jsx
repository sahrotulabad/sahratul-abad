import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import {
  BookOpen, LayoutDashboard, Users, GraduationCap, CalendarCheck, ClipboardList,
  Wallet, HeartHandshake, Megaphone, FileText, LogOut, Menu, X, ShieldCheck,
  CircleUserRound, RefreshCw, AlertCircle, Plus
} from "lucide-react";

const NAV = [
  ["Dashboard", LayoutDashboard], ["Data Santri", Users], ["Data Guru", GraduationCap],
  ["Absensi", CalendarCheck], ["Akademik", ClipboardList], ["Keuangan", Wallet],
  ["Donasi", HeartHandshake], ["Pengumuman", Megaphone], ["Laporan", FileText]
];
const ORG = "Yayasan Pendidikan Sahratul Abad";
const UNIT = "Diniyah Islamiyah Sahratul Abad";

function Login({ onLogin }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  async function submit(e) {
    e.preventDefault(); setError("");
    if (!supabase) { setError("Koneksi database belum diatur. Ikuti petunjuk di README."); return; }
    setBusy(true);
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    setBusy(false);
    if(error) setError(error.message); else onLogin(data.user);
  }
  return <main className="login-wrap"><form className="login-card" onSubmit={submit}>
    <div className="brand-mark"><BookOpen size={30}/></div>
    <div className="eyebrow">SISTEM INFORMASI PENDIDIKAN</div>
    <h1>SAHRATUL ABAD</h1><p className="muted">Masuk ke portal yayasan</p>
    <label>Email akun</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" required />
    <label>Kata sandi</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Masukkan kata sandi" required />
    {error && <div className="error"><AlertCircle size={16}/>{error}</div>}
    <button className="primary full" disabled={busy}>{busy?"Memproses…":"Masuk"}</button>
    <p className="tiny muted">Akun dibuat oleh pengurus melalui sistem autentikasi Supabase.</p>
  </form></main>;
}

function App() {
  const [session,setSession]=useState(null);
  const [profile,setProfile]=useState(null);
  const [page,setPage]=useState("Dashboard");
  const [mobileOpen,setMobileOpen]=useState(false);
  const [loading,setLoading]=useState(true);
  const [notice,setNotice]=useState("");
  const [stats,setStats]=useState({students:0,teachers:0,announcements:0});
  const [recent,setRecent]=useState([]);

  useEffect(()=>{
    if(!supabase){setLoading(false);return;}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    if(!session?.user || !supabase) {setProfile(null);return;}
    let alive=true;
    (async()=>{
      const {data,error}=await supabase.from("profiles").select("full_name,role,unit_id,units(name)").eq("id",session.user.id).single();
      if(alive){ if(error) setNotice("Profil belum tersedia. Minta pengurus melengkapi profil akun."); else setProfile(data); }
    })();
    return ()=>{alive=false;};
  },[session]);

  const role=profile?.role || "pending";
  const allowed=useMemo(()=>{
    if(role==="admin") return NAV.map(x=>x[0]);
    if(role==="teacher") return ["Dashboard","Data Santri","Absensi","Akademik","Pengumuman"];
    if(role==="guardian") return ["Dashboard","Akademik","Absensi","Pengumuman"];
    return ["Dashboard"];
  },[role]);

  async function loadDashboard(){
    if(!supabase || !profile) return;
    const unitId=profile.unit_id;
    const [s,t,a,ann]=await Promise.all([
      supabase.from("students").select("id",{count:"exact",head:true}).eq("unit_id",unitId).eq("active",true),
      supabase.from("teachers").select("id",{count:"exact",head:true}).eq("unit_id",unitId).eq("active",true),
      supabase.from("announcements").select("id",{count:"exact",head:true}).eq("unit_id",unitId),
      supabase.from("announcements").select("title,body,created_at").eq("unit_id",unitId).order("created_at",{ascending:false}).limit(4)
    ]);
    setStats({students:s.count||0,teachers:t.count||0,announcements:a.count||0});
    setRecent(ann.data||[]);
  }
  useEffect(()=>{loadDashboard();},[profile]);

  async function logout(){await supabase?.auth.signOut();setSession(null);setProfile(null);}
  if(loading) return <div className="loading">Memuat SAHRATUL ABAD…</div>;
  if(!session) return <Login onLogin={u=>setSession({user:u})}/>;
  if(!supabase) return <Login onLogin={()=>{}}/>;

  const active=page;
  const navItems=NAV.filter(([name])=>allowed.includes(name));
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="side-brand"><div className="brand-mark small"><BookOpen/></div><div><b>SAHRATUL ABAD</b><small>Portal Pendidikan</small></div><button className="icon-btn close-nav" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="unit-label">UNIT AKTIF</div><div className="unit-name">{profile?.units?.name||UNIT}</div>
      <nav>{navItems.map(([name,Icon])=><button key={name} className={`nav-item ${active===name?"selected":""}`} onClick={()=>{setPage(name);setMobileOpen(false);}}><Icon size={18}/>{name}</button>)}</nav>
      <div className="sidebar-bottom"><ShieldCheck size={16}/><span>Akses: {role==="admin"?"Pengurus":role==="teacher"?"Guru":role==="guardian"?"Wali Santri":"Menunggu pengaturan"}</span></div>
    </aside>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div><b>{ORG}</b><small>Dusun Repok Pancor · Sigerongan · Lingsar · Lombok Barat</small></div><button className="profile-btn" onClick={logout}><CircleUserRound size={18}/><span>{profile?.full_name||session.user.email}</span><LogOut size={16}/></button></header>
      <section className="content">
        {notice&&<div className="notice"><AlertCircle size={16}/>{notice}</div>}
        {active==="Dashboard" ? <Dashboard profile={profile} stats={stats} recent={recent} refresh={loadDashboard}/> : <ModulePage page={active} role={role} unitId={profile?.unit_id}/>}
      </section>
      <footer>SAHRATUL ABAD <span>•</span> Mendidik dengan ilmu, membangun masa depan</footer>
    </main>
  </div>;
}

function Dashboard({profile,stats,recent,refresh}) {
  const cards=[["Santri Aktif",stats.students,Users],["Guru Aktif",stats.teachers,GraduationCap],["Pengumuman",stats.announcements,Megaphone]];
  return <><div className="page-heading"><div><div className="eyebrow">RINGKASAN UNIT</div><h2>Assalamu'alaikum, {profile?.full_name||"Pengguna"}!</h2><p>Selamat datang di sistem informasi pendidikan.</p></div><button className="outline" onClick={refresh}><RefreshCw size={16}/> Perbarui</button></div>
    <div className="stats">{cards.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-icon"><Icon/></div><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="panel"><div className="panel-head"><div><h3>Informasi terbaru</h3><p>Pengumuman dari unit pendidikan</p></div><Megaphone/></div>
      {recent.length?recent.map((r,i)=><article className="announcement" key={i}><b>{r.title}</b><p>{r.body}</p><small>{new Date(r.created_at).toLocaleDateString("id-ID")}</small></article>):<div className="empty">Belum ada pengumuman yang ditampilkan.</div>}
    </div>
  </>;
}

function ModulePage({page,role,unitId}) {
  const [rows,setRows]=useState([]); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  const [showForm,setShowForm]=useState(false); const [name,setName]=useState(""); const [extra,setExtra]=useState("");
  const config={
    "Data Santri":{table:"students",title:"Data Santri",desc:"Daftar santri pada unit pendidikan ini.",fields:"full_name,student_number,class_name,active"},
    "Data Guru":{table:"teachers",title:"Data Guru",desc:"Daftar tenaga pengajar.",fields:"full_name,phone,subject,active"},
    "Pengumuman":{table:"announcements",title:"Pengumuman",desc:"Informasi untuk guru dan wali santri.",fields:"title,body,created_at"}
  }[page];
  useEffect(()=>{
    if(!config||!supabase||!unitId)return;
    setBusy(true);
    supabase.from(config.table).select(config.fields).eq("unit_id",unitId).order("created_at",{ascending:false}).limit(100)
      .then(({data,error})=>{setRows(data||[]);setError(error?.message||"");setBusy(false);});
  },[page,unitId]);
  async function addRecord(e){
    e.preventDefault(); if(!config||!supabase)return;
    const payload={unit_id:unitId,...(page==="Pengumuman"?{title:name,body:extra,created_by:(await supabase.auth.getUser()).data.user.id}:{full_name:name,...(page==="Data Santri"?{class_name:extra}:{subject:extra})})};
    const {error}=await supabase.from(config.table).insert(payload);
    if(error)setError(error.message);else{setName("");setExtra("");setShowForm(false);const {data}=await supabase.from(config.table).select(config.fields).eq("unit_id",unitId).order("created_at",{ascending:false}).limit(100);setRows(data||[]);}
  }
  if(page==="Absensi"||page==="Akademik"||page==="Keuangan"||page==="Donasi"||page==="Laporan"){
    return <div className="panel"><div className="eyebrow">MODUL {page.toUpperCase()}</div><h2>{page}</h2><p className="muted">Kerangka modul sudah disiapkan. Tahap berikutnya adalah membuat formulir transaksi, validasi, dan laporan untuk modul ini.</p><div className="notice"><AlertCircle size={16}/>Belum aktif untuk pencatatan resmi. Data belum disimpan dari halaman ini.</div></div>;
  }
  return <div className="panel"><div className="page-heading"><div><div className="eyebrow">ADMINISTRASI UNIT</div><h2>{config?.title}</h2><p>{config?.desc}</p></div>{role==="admin"||role==="teacher"?<button className="primary" onClick={()=>setShowForm(!showForm)}><Plus size={16}/> Tambah</button>:null}</div>
    {showForm&&<form className="inline-form" onSubmit={addRecord}><input value={name} onChange={e=>setName(e.target.value)} placeholder={page==="Pengumuman"?"Judul pengumuman":"Nama lengkap"} required/><input value={extra} onChange={e=>setExtra(e.target.value)} placeholder={page==="Data Santri"?"Kelas":page==="Data Guru"?"Mata pelajaran":"Isi pengumuman"} required/><button className="primary">Simpan</button></form>}
    {error&&<div className="error"><AlertCircle size={16}/>{error}</div>}
    {busy?<div className="empty">Memuat data…</div>:rows.length?<div className="table-wrap"><table><thead><tr>{Object.keys(rows[0]).map(k=><th key={k}>{k.replaceAll("_"," ")}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{Object.values(r).map((v,j)=><td key={j}>{String(v??"—")}</td>)}</tr>)}</tbody></table></div>:<div className="empty">Belum ada data. Tambahkan data pertama jika akun memiliki izin.</div>}
  </div>;
}
export default App;
