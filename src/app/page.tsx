'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, GraduationCap, LayoutDashboard, ClipboardList, BarChart3, Settings, Star, Clock3, Trophy, Users, Plus, Trash2, Play, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Home, LogOut, Sparkles, Search, X, RotateCcw, BookMarked, Target, CalendarDays, Upload, Loader2, FileText, KeyRound } from 'lucide-react';
import AuthScreen from '@/components/AuthScreen';
import type { SessionUser } from '@/lib/types';
import { initialQuestions, type Question, type Grade, type Subject, type Difficulty } from '@/data/questions';

type Attempt = { id: string; date: string; grade: Grade; subject: Subject; difficulty: Difficulty; score: number; total: number; percent: number; studentId?: string; studentName?: string };
type StudentRow = { id: string; username: string; full_name: string; grade: number; created_at: string };
type GenQ = { topic: string; question: string; choices: string[]; answer: string; explanation: string };
type View = 'home' | 'subjects' | 'quiz' | 'results' | 'history' | 'teacher' | 'manage' | 'students';
const subjects: {name:Subject; icon:string; color:string; bg:string; description:string}[] = [
  {name:'English',icon:'📖',color:'#5b56d6',bg:'#eeedff',description:'Words, reading and grammar'},
  {name:'Filipino',icon:'🇵🇭',color:'#db5d76',bg:'#ffedf1',description:'Wika at panitikan'},
  {name:'Mathematics',icon:'🔢',color:'#e58a21',bg:'#fff2df',description:'Numbers and problem solving'},
  {name:'Science',icon:'🔬',color:'#168c70',bg:'#e3f8f1',description:'Discover the world around you'},
  {name:'Makabansa',icon:'🏞️',color:'#2f9e8f',bg:'#e0f7f4',description:'Ang ating bansa at komunidad'},
  {name:'GMRC',icon:'🤝',color:'#c26a1b',bg:'#fff0e0',description:'Good Manners and Right Conduct'},
  {name:'Music and Arts',icon:'🎨',color:'#9b4fd3',bg:'#f5e9ff',description:'Sing, play and create'},
  {name:'Physical Education and Health',icon:'🏃',color:'#d94f4f',bg:'#ffe9e9',description:'Stay active and healthy'},
  {name:'Araling Panlipunan',icon:'🌏',color:'#3982c8',bg:'#e8f3ff',description:'Kasaysayan at pamayanan'},
  {name:'EPP',icon:'🛠️',color:'#8a6d1d',bg:'#fff6d6',description:'Edukasyong Pantahanan at Pangkabuhayan'},
  {name:'MAPEH',icon:'🎵',color:'#7a4fd1',bg:'#f1eaff',description:'Music, Arts, PE and Health'}
];
const subjectsByGrade: Record<Grade, Subject[]> = {
  2: ['English','Filipino','Mathematics','Science','Makabansa','GMRC','Music and Arts','Physical Education and Health'],
  5: ['English','Filipino','Mathematics','Science','Araling Panlipunan','EPP','MAPEH','GMRC']
};
const difficulties: Difficulty[] = ['Easy','Average','Difficult'];
const getStored = <T,>(key:string, fallback:T):T => { if(typeof window==='undefined') return fallback; try { const v=localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } };

export default function HomePage() {
  const [view,setView] = useState<View>('home');
  const [user,setUser] = useState<SessionUser|null>(null);
  const [authChecked,setAuthChecked] = useState(false);
  const [students,setStudents] = useState<StudentRow[]>([]);
  const role = user?.role ?? 'student';
  const [grade,setGrade] = useState<Grade>(2);
  const [subject,setSubject] = useState<Subject>('English');
  const [quarter,setQuarter] = useState<number>(1);
  const [difficulty,setDifficulty] = useState<Difficulty>('Easy');
  const [questions,setQuestions] = useState<Question[]>(initialQuestions);
  const [attempts,setAttempts] = useState<Attempt[]>([]);
  const name = user?.name ?? '';
  const [quizItems,setQuizItems] = useState<Question[]>([]);
  const [answers,setAnswers] = useState<Record<string,string>>({});
  const [current,setCurrent] = useState(0);
  const [seconds,setSeconds] = useState(0);
  const [finished,setFinished] = useState(false);
  const [showAdd,setShowAdd] = useState(false);
  const [search,setSearch] = useState('');
  const [newQ,setNewQ] = useState({grade:2 as Grade,subject:'English' as Subject,quarter:1,topic:'',difficulty:'Easy' as Difficulty,question:'',choices:['','','',''],answer:'',explanation:''});
  const [showGen,setShowGen] = useState(false);
  const [genFile,setGenFile] = useState<File|null>(null);
  const [genOpts,setGenOpts] = useState({grade:2 as Grade,subject:'English' as Subject,quarter:1,difficulty:'Easy' as Difficulty,count:5,notes:''});
  const [genLoading,setGenLoading] = useState(false);
  const [genError,setGenError] = useState('');
  const [genResults,setGenResults] = useState<GenQ[]>([]);
  const [genPicked,setGenPicked] = useState<Record<number,boolean>>({});

  async function loadData(u:SessionUser){
    try {
      const [qr,ar]=await Promise.all([fetch('/api/questions'),fetch('/api/attempts')]);
      if(qr.ok){ const d=await qr.json(); setQuestions([...(d.questions as Question[]),...initialQuestions]); }
      if(ar.ok){ const d=await ar.json(); setAttempts(d.attempts); }
      if(u.role==='teacher'){ const sr=await fetch('/api/students'); if(sr.ok){ const d=await sr.json(); setStudents(d.students); } }
    } catch {}
  }
  function onAuthed(u:SessionUser){ setUser(u); if(u.grade) setGrade(u.grade); setView(u.role==='teacher'?'teacher':'home'); loadData(u); }
  async function logout(){ await fetch('/api/auth/logout',{method:'POST'}).catch(()=>{}); setUser(null); setAttempts([]); setStudents([]); setQuestions(initialQuestions); setView('home'); }
  useEffect(()=>{ fetch('/api/auth/me').then(r=>r.json()).then(d=>{ if(d.user) onAuthed(d.user); }).catch(()=>{}).finally(()=>setAuthChecked(true)); },[]);
  useEffect(()=>{ if(user?.role==='teacher'&&(view==='teacher'||view==='students')) loadData(user); },[view]);
  useEffect(()=>{ if(!subjectsByGrade[grade].includes(subject)) setSubject('English'); },[grade]);
  useEffect(()=>{ if(view!=='quiz'||finished) return; const timer=window.setInterval(()=>setSeconds(s=>s+1),1000); return ()=>window.clearInterval(timer); },[view,finished]);

  const matching = useMemo(()=>questions.filter(q=>q.grade===grade&&q.subject===subject&&q.quarter===quarter&&q.difficulty===difficulty),[questions,grade,subject,quarter,difficulty]);
  const gradeSubjects = subjectsByGrade[grade].map(n=>subjects.find(x=>x.name===n)!);
  const subjectCount = (s:Subject)=>questions.filter(q=>q.grade===grade&&q.subject===s).length;
  const totalCorrect = attempts.reduce((sum,a)=>sum+a.score,0);
  const totalAnswered = attempts.reduce((sum,a)=>sum+a.total,0);
  const average = attempts.length ? Math.round(attempts.reduce((s,a)=>s+a.percent,0)/attempts.length) : 0;
  const fmtTime = (n:number)=>`${Math.floor(n/60).toString().padStart(2,'0')}:${(n%60).toString().padStart(2,'0')}`;

  function startQuiz(){ if(!matching.length) return; const shuffled=[...matching].sort(()=>Math.random()-.5); setQuizItems(shuffled.slice(0,Math.min(10,shuffled.length))); setAnswers({}); setCurrent(0); setSeconds(0); setFinished(false); setView('quiz'); }
  function finishQuiz(){ setFinished(true); const score=quizItems.filter(q=>answers[q.id]===q.answer).length; const item:Attempt={id:crypto.randomUUID(),date:new Date().toISOString(),grade,subject,difficulty,score,total:quizItems.length,percent:Math.round(score/quizItems.length*100)}; if(role==='student'){ setAttempts(prev=>[item,...prev]); fetch('/api/attempts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({grade,subject,difficulty,score,total:quizItems.length})}).catch(()=>{}); } setView('results'); }
  async function saveQuestions(items:Question[]):Promise<boolean>{
    try {
      const res=await fetch('/api/questions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({questions:items})});
      if(!res.ok){ const d=await res.json().catch(()=>({})); alert(d.error||'Could not save.'); return false; }
      setQuestions(prev=>[...items,...prev]); return true;
    } catch { alert('Could not reach the server.'); return false; }
  }
  async function resetPassword(st:StudentRow){
    const pw=prompt(`New password for ${st.full_name} (at least 6 characters):`); if(!pw) return;
    if(pw.length<6){ alert('Password must be at least 6 characters.'); return; }
    const r=await fetch('/api/students',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:st.id,password:pw})});
    alert(r.ok?'Password changed.':'Could not change the password.');
  }
  async function removeStudent(st:StudentRow){
    if(!confirm(`Delete ${st.full_name} and all their quiz records? This cannot be undone.`)) return;
    const r=await fetch(`/api/students?id=${encodeURIComponent(st.id)}`,{method:'DELETE'});
    if(r.ok){ setStudents(p=>p.filter(x=>x.id!==st.id)); setAttempts(p=>p.filter(a=>a.studentId!==st.id)); } else alert('Could not delete the student.');
  }
  async function addQuestion(){ if(!newQ.question.trim()||newQ.choices.some(c=>!c.trim())||!newQ.answer||!newQ.choices.includes(newQ.answer)){alert('Complete the question, all four choices, and select an answer that matches one of the choices.');return;} const item:Question={...newQ,id:`custom-${Date.now()}`,quarter:newQ.quarter as 1|2|3|4}; if(!(await saveQuestions([item]))) return; setShowAdd(false); setNewQ({grade,subject,quarter,topic:'',difficulty:'Easy',question:'',choices:['','','',''],answer:'',explanation:''}); }
  function openGen(){ setGenFile(null); setGenError(''); setGenResults([]); setGenPicked({}); setShowGen(true); }
  async function generateFromFile(){
    if(!genFile){ setGenError('Please choose a file first.'); return; }
    setGenLoading(true); setGenError(''); setGenResults([]);
    try {
      const fd=new FormData();
      fd.append('file',genFile); fd.append('grade',String(genOpts.grade)); fd.append('subject',genOpts.subject);
      fd.append('difficulty',genOpts.difficulty); fd.append('count',String(genOpts.count)); fd.append('notes',genOpts.notes); 
      const res=await fetch('/api/generate',{method:'POST',body:fd});
      const data=await res.json().catch(()=>({error:'Unexpected server response.'}));
      if(!res.ok) throw new Error(data.error||'Something went wrong.');
      setGenResults(data.questions); setGenPicked(Object.fromEntries((data.questions as GenQ[]).map((_,i)=>[i,true])));
    } catch(e){ setGenError(e instanceof Error?e.message:'Something went wrong.'); }
    finally { setGenLoading(false); }
  }
  async function saveGenerated(){
    const stamp=Date.now();
    const items:Question[]=genResults.map((q,i)=>({...q,id:`custom-${stamp}-${i}`,grade:genOpts.grade,subject:genOpts.subject,quarter:genOpts.quarter as 1|2|3|4,difficulty:genOpts.difficulty})).filter((_,i)=>genPicked[i]);
    if(!items.length){ setGenError('Select at least one question to add.'); return; }
    if(!(await saveQuestions(items))){ setGenError('Could not save the questions. Please try again.'); return; } setShowGen(false);
  }
  function nav(next:View){setView(next);}
  const filteredQuestions=questions.filter(q=>(q.question+' '+q.topic+' '+q.subject).toLowerCase().includes(search.toLowerCase()));

  if(!authChecked) return <div className="loading-screen"><div className="brand-mark">📚</div><h1>LearnMate PH</h1><p>Getting your learning space ready...</p></div>;
  if(!user) return <AuthScreen onAuthed={onAuthed}/>;

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={()=>nav('home')}><span className="brand-icon">📚</span><span><b>LearnMate <i>PH</i></b><small>LEARN • PRACTICE • IMPROVE</small></span></button>
      <div className="role-badge">{role==='teacher'?<><Users size={16}/> Teacher account</>:<><GraduationCap size={16}/> Student account</>}</div>
      <div className="side-label">WORKSPACE</div>
      <nav className="nav-list">
        {role==='student'?<>
          <button className={view==='home'?'selected':''} onClick={()=>nav('home')}><LayoutDashboard/> Overview</button>
          <button className={view==='subjects'?'selected':''} onClick={()=>nav('subjects')}><BookOpen/> Subjects</button>
          <button className={view==='history'?'selected':''} onClick={()=>nav('history')}><ClipboardList/> Quiz history</button>
        </>:<>
          <button className={view==='teacher'?'selected':''} onClick={()=>nav('teacher')}><BarChart3/> Class overview</button>
          <button className={view==='students'?'selected':''} onClick={()=>nav('students')}><Users/> Students</button>
          <button className={view==='manage'?'selected':''} onClick={()=>nav('manage')}><Settings/> Manage questions</button>
          <button className={view==='subjects'?'selected':''} onClick={()=>nav('subjects')}><BookOpen/> Preview quizzes</button>
        </>}
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><span>🌈</span><b>Keep learning!</b><p>Every little step makes you stronger.</p><div className="mini-stars">⭐ ⭐ ⭐</div></div><div className="profile-row"><div className="avatar">{role==='student'?'🧒':'👩‍🏫'}</div><div className="profile-text"><b>{name}</b><small>{role==='student'?`Grade ${grade} learner`:'Teacher'}</small></div><button className="icon-button" title="Log out" onClick={logout}><LogOut size={17}/></button></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb"><span>LearnMate PH</span><span className="crumb-dot">/</span><b>{view==='home'?'Overview':view==='subjects'?'Subjects':view==='quiz'?'Quiz time':view==='results'?'Quiz results':view==='history'?'Quiz history':view==='teacher'?'Class overview':view==='students'?'Students':'Manage questions'}</b></div><div className="top-actions"><span className="today"><CalendarDays size={15}/> {new Date().toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'})}</span><div className="top-avatar">{role==='student'?'🧒':'👩‍🏫'}</div></div></header>
      <div className="content">
        {view==='home'&&<>
          <section className="welcome-banner"><div className="welcome-copy"><span className="eyebrow">✨ YOUR LEARNING ADVENTURE STARTS HERE</span><h1>Hello, {name}! <span className="wave">👋</span></h1><p>Ready to learn something amazing today? Pick a subject and let's do our best!</p><div className="welcome-actions"><button className="primary-button" onClick={()=>nav('subjects')}>Explore subjects <ChevronRight size={18}/></button><span className="welcome-note">Small steps lead to big dreams ⭐</span></div></div><div className="banner-art"><div className="sun-shape">☀️</div><div className="book-emoji">📚</div><div className="pencil-emoji">✏️</div><div className="cloud-emoji">☁️</div><div className="sparkle-one">✦</div><div className="sparkle-two">✧</div></div></section>
          <div className="section-heading"><div><span className="eyebrow">YOUR SPACE</span><h2>Learning overview</h2></div><button className="text-button" onClick={()=>nav('history')}>View history <ChevronRight size={16}/></button></div>
          <div className="stats-grid"><Stat icon={<Target/>} label="Quizzes completed" value={attempts.length.toString()} tint="lavender" note="Keep your streak going!"/><Stat icon={<Trophy/>} label="Average score" value={`${average}%`} tint="yellow" note="Your learning progress"/><Stat icon={<CheckCircle2/>} label="Correct answers" value={totalCorrect.toString()} tint="mint" note={`${totalAnswered} total questions tried`}/><Stat icon={<Star/>} label="Subjects" value={subjects.length.toString()} tint="pink" note="Explore and discover"/></div>
          <div className="section-heading subjects-heading"><div><span className="eyebrow">PICK YOUR FAVORITE</span><h2>Explore subjects</h2></div><button className="text-button" onClick={()=>nav('subjects')}>See all <ChevronRight size={16}/></button></div>
          <div className="subject-grid">{gradeSubjects.map(s=><button className="subject-card" key={s.name} onClick={()=>{setSubject(s.name);nav('subjects')}}><div className="subject-icon" style={{background:s.bg}}>{s.icon}</div><div className="subject-info"><b>{s.name}</b><small>{s.description}</small><span>{subjectCount(s.name)} practice questions</span></div><span className="card-arrow"><ChevronRight size={18}/></span></button>)}</div>
          <div className="bottom-tip"><span>💡</span><div><b>Learning tip</b><p>Try a little practice every day. Read each question carefully and remember: mistakes help us learn!</p></div></div>
        </>}

        {view==='subjects'&&<><PageTitle eyebrow="CHOOSE WHAT TO LEARN" title="Explore subjects" description={`Choose a subject for Grade ${grade}, then select a quarter and difficulty.`}/><div className="grade-row"><span className="filter-label">Your grade</span><button className={grade===2?'grade-pill active':'grade-pill'} onClick={()=>setGrade(2)}>Grade 2</button><button className={grade===5?'grade-pill active':'grade-pill'} onClick={()=>setGrade(5)}>Grade 5</button></div><div className="subject-grid large">{gradeSubjects.map(s=><button className={`subject-card ${subject===s.name?'chosen':''}`} key={s.name} onClick={()=>setSubject(s.name)}><div className="subject-icon" style={{background:s.bg}}>{s.icon}</div><div className="subject-info"><b>{s.name}</b><small>{s.description}</small><span>{subjectCount(s.name)} questions available</span></div><span className="card-arrow"><ChevronRight size={18}/></span></button>)}</div><section className="practice-panel"><div className="practice-heading"><div><span className="eyebrow">LET'S GET READY</span><h2>Set up your reviewer</h2><p>Customize your practice session before you begin.</p></div><div className="practice-emoji">🎒</div></div><div className="filter-grid"><label>Quarter<select value={quarter} onChange={e=>setQuarter(Number(e.target.value))}><option value={1}>Quarter 1</option><option value={2}>Quarter 2</option><option value={3}>Quarter 3</option><option value={4}>Quarter 4</option></select></label><label>Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value as Difficulty)}>{difficulties.map(d=><option key={d}>{d}</option>)}</select></label></div><div className="selected-summary"><span className="selected-subject-icon">{subjects.find(s=>s.name===subject)?.icon}</span><div><b>{subject} · Grade {grade}</b><small>Quarter {quarter} · {difficulty}</small></div><strong>{matching.length} <small>questions</small></strong></div><button className="primary-button start-button" disabled={!matching.length} onClick={startQuiz}><Play size={17} fill="currentColor"/> Start practice quiz</button>{!matching.length&&<p className="empty-note">No questions match these filters yet. Try another quarter or difficulty, or ask your teacher to add questions.</p>}</section></>}

        {view==='quiz'&&quizItems.length>0&&<><div className="quiz-topline"><button className="back-button" onClick={()=>{if(confirm('Leave this quiz? Your current answers will not be saved.'))nav('subjects')}}><ChevronLeft size={17}/> Exit quiz</button><span className="timer-chip"><Clock3 size={16}/> {fmtTime(seconds)}</span></div><section className="quiz-panel"><div className="quiz-meta"><span className="quiz-subject">{subjects.find(s=>s.name===subject)?.icon} {subject}</span><span>Grade {grade} · Quarter {quarter} · {difficulty}</span></div><div className="progress-line"><div style={{width:`${(current+1)/quizItems.length*100}%`}}/></div><div className="question-count">QUESTION {current+1} <span>OF {quizItems.length}</span></div><h1 className="question-title">{quizItems[current].question}</h1><div className="answer-list">{quizItems[current].choices.map((choice,i)=><button key={choice} className={`answer-option ${answers[quizItems[current].id]===choice?'picked':''}`} onClick={()=>setAnswers(prev=>({...prev,[quizItems[current].id]:choice}))}><span className="option-letter">{String.fromCharCode(65+i)}</span><span>{choice}</span>{answers[quizItems[current].id]===choice&&<CheckCircle2 className="option-check" size={20}/>}</button>)}</div><div className="quiz-footer"><span>{Object.keys(answers).length} of {quizItems.length} answered</span><div className="quiz-nav">{current>0&&<button className="secondary-button" onClick={()=>setCurrent(c=>c-1)}><ChevronLeft size={17}/> Previous</button>}{current<quizItems.length-1?<button className="primary-button" disabled={!answers[quizItems[current].id]} onClick={()=>setCurrent(c=>c+1)}>Next question <ChevronRight size={17}/></button>:<button className="primary-button finish-button" onClick={()=>{if(confirm('Submit your answers and see your result?'))finishQuiz()}}>Finish quiz <CheckCircle2 size={17}/></button>}</div></div></section><div className="quiz-encouragement">🌟 You're doing great! Take your time and do your best.</div></>}

        {view==='results'&&<><section className="result-hero"><div className="result-confetti">🎉</div><span className="eyebrow">QUIZ COMPLETED</span><h1>{attempts[0]?.percent>=80?'Amazing work!':attempts[0]?.percent>=50?'Good effort!':'Keep practicing!'}</h1><p>You finished your {subject} practice. Every try helps you grow!</p><div className="score-circle"><strong>{attempts[0]?.percent??0}%</strong><small>YOUR SCORE</small></div><div className="result-score-line"><span>{attempts[0]?.score??0} correct</span><span>{(attempts[0]?.total??0)-(attempts[0]?.score??0)} incorrect</span><span>{fmtTime(seconds)} time</span></div><div className="result-actions"><button className="primary-button" onClick={()=>nav('subjects')}><RotateCcw size={17}/> Try another quiz</button><button className="secondary-button" onClick={()=>nav('history')}>View history</button></div></section><div className="section-heading"><div><span className="eyebrow">LEARN FROM EVERY QUESTION</span><h2>Answer review</h2></div></div><div className="review-list">{quizItems.map((q,i)=>{const correct=answers[q.id]===q.answer;return <div className="review-item" key={q.id}><div className="review-status">{correct?<CheckCircle2 color="#169b72"/>:<XCircle color="#e05c68"/>}</div><div className="review-content"><b>{i+1}. {q.question}</b><p className={correct?'correct-text':'wrong-text'}>{correct?'Your answer: ':'Your answer: '}{answers[q.id]||'Not answered'}</p>{!correct&&<p className="correct-text">Correct answer: {q.answer}</p>}<small>💡 {q.explanation}</small></div></div>})}</div></>}

        {view==='history'&&<><PageTitle eyebrow="YOUR LEARNING JOURNEY" title="Quiz history" description="Look back at your practice sessions and celebrate your progress."/>{attempts.length===0?<EmptyState icon="📝" title="No quizzes yet" text="Your completed practice sessions will appear here." action="Find a quiz" onAction={()=>nav('subjects')}/>:<div className="history-table"><div className="history-head"><span>SUBJECT</span><span>GRADE & LEVEL</span><span>SCORE</span><span>DATE</span></div>{attempts.map(a=><div className="history-row" key={a.id}><div className="history-subject"><span>{subjects.find(s=>s.name===a.subject)?.icon}</span><b>{a.subject}</b></div><span>Grade {a.grade} · {a.difficulty}</span><div><b>{a.score}/{a.total}</b><small className="score-percent"> {a.percent}%</small></div><span>{new Date(a.date).toLocaleDateString()}</span></div>)}</div>}</>}

        {view==='teacher'&&<><PageTitle eyebrow="TEACHER WORKSPACE" title="Class overview" description="Practice activity from all of your students."/><div className="stats-grid"><Stat icon={<Users/>} label="Quiz attempts" value={attempts.length.toString()} tint="lavender" note="Saved practice sessions"/><Stat icon={<BarChart3/>} label="Average score" value={`${average}%`} tint="yellow" note="Across all attempts"/><Stat icon={<BookMarked/>} label="Question bank" value={questions.length.toString()} tint="mint" note="Available practice questions"/><Stat icon={<CheckCircle2/>} label="Answers correct" value={totalCorrect.toString()} tint="pink" note={`Out of ${totalAnswered} answered`}/></div><div className="teacher-panels"><section className="white-panel"><div className="panel-title"><div><h3>Recent quiz activity</h3><p>Latest student practice attempts</p></div><ClipboardList/></div>{attempts.length===0?<p className="muted-empty">No quiz activity yet. Complete a student quiz to see results here.</p>:attempts.slice(0,6).map(a=><div className="activity-row" key={a.id}><div className="activity-icon">{subjects.find(s=>s.name===a.subject)?.icon}</div><div><b>{a.subject}</b><small>{a.studentName?`${a.studentName} · `:''}Grade {a.grade} · {new Date(a.date).toLocaleString()}</small></div><strong>{a.percent}%</strong></div>)}</section><section className="white-panel"><div className="panel-title"><div><h3>Question bank</h3><p>Content available by grade</p></div><BookOpen/></div>{([2,5] as Grade[]).map(g=><div className="grade-progress" key={g}><div><b>Grade {g}</b><span>{questions.filter(q=>q.grade===g).length} questions</span></div><div className="thin-progress"><span style={{width:`${Math.min(100,questions.filter(q=>q.grade===g).length*4)}%`}}/></div></div>)}<button className="primary-button full-button" onClick={()=>nav('manage')}>Manage question bank <ChevronRight size={17}/></button></section></div><div className="notice-box">👩‍🏫 <div><b>Welcome back, {name}!</b><p>Open <b>Students</b> to see each learner's progress, or <b>Manage questions</b> to add or generate new practice questions.</p></div></div></>}

        {view==='manage'&&<><PageTitle eyebrow="CONTENT MANAGEMENT" title="Manage questions" description="Add practice questions for all students, generate them from a file, or remove custom questions."/><div className="manage-toolbar"><div className="search-box"><Search size={17}/><input placeholder="Search questions or topics..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="toolbar-buttons"><button className="secondary-button" onClick={openGen}><Sparkles size={17}/> Generate from file</button><button className="primary-button" onClick={()=>setShowAdd(true)}><Plus size={17}/> Add question</button></div></div><div className="question-bank-list">{filteredQuestions.map(q=><div className="bank-item" key={q.id}><div className="bank-subject-icon">{subjects.find(s=>s.name===q.subject)?.icon}</div><div className="bank-info"><b>{q.question}</b><small>Grade {q.grade} · {q.subject} · Q{q.quarter} · {q.topic} · {q.difficulty}</small><span>Answer: {q.answer}</span></div>{q.id.startsWith('custom-')?<button className="delete-button" title="Delete custom question" onClick={async()=>{ if(!confirm('Delete this custom question?')) return; const r=await fetch(`/api/questions?id=${encodeURIComponent(q.id)}`,{method:'DELETE'}); if(r.ok) setQuestions(prev=>prev.filter(x=>x.id!==q.id)); else alert('Could not delete the question.'); }}><Trash2 size={17}/></button>:<span className="sample-tag">SAMPLE</span>}</div>)}{filteredQuestions.length===0&&<EmptyState icon="🔎" title="No matching questions" text="Try another search term."/>}</div><p className="content-footnote">Sample questions are included for demonstration. Custom questions are saved online and shown to all students.</p></>}
        {view==='students'&&<><PageTitle eyebrow="TEACHER WORKSPACE" title="Students" description="See every student's progress. Reset a forgotten password or remove an account."/>{students.length===0?<EmptyState icon="🧒" title="No students yet" text="Students appear here after they create an account."/>:<div className="students-table"><div className="students-head"><span>STUDENT</span><span>GRADE</span><span>QUIZZES</span><span>AVERAGE</span><span>LAST ACTIVE</span><span/></div>{students.map(st=>{ const mine=attempts.filter(a=>a.studentId===st.id); const avg=mine.length?Math.round(mine.reduce((t,a)=>t+a.percent,0)/mine.length):null; return <div className="students-row" key={st.id}><div className="st-name"><b>{st.full_name}</b><small>@{st.username}</small></div><div>Grade {st.grade}</div><div>{mine.length}</div><div className="score-percent">{avg===null?'—':`${avg}%`}</div><div>{mine[0]?new Date(mine[0].date).toLocaleDateString():'—'}</div><div className="row-actions"><button className="icon-button" title="Reset password" onClick={()=>resetPassword(st)}><KeyRound size={16}/></button><button className="delete-button" title="Delete student" onClick={()=>removeStudent(st)}><Trash2 size={16}/></button></div></div>})}</div>}</>}
      </div>
    </main>

    {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><section className="add-modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">BUILD YOUR REVIEWER</span><h2>Add a question</h2></div><button className="icon-button" onClick={()=>setShowAdd(false)}><X/></button></div><div className="modal-fields"><div className="two-fields"><label>Grade<select value={newQ.grade} onChange={e=>{const g=Number(e.target.value) as Grade; setNewQ({...newQ,grade:g,subject:subjectsByGrade[g].includes(newQ.subject)?newQ.subject:'English'});}}><option value={2}>Grade 2</option><option value={5}>Grade 5</option></select></label><label>Subject<select value={newQ.subject} onChange={e=>setNewQ({...newQ,subject:e.target.value as Subject})}>{subjectsByGrade[newQ.grade].map(n=><option key={n}>{n}</option>)}</select></label></div><div className="two-fields"><label>Quarter<select value={newQ.quarter} onChange={e=>setNewQ({...newQ,quarter:Number(e.target.value)})}>{[1,2,3,4].map(n=><option key={n} value={n}>Quarter {n}</option>)}</select></label><label>Difficulty<select value={newQ.difficulty} onChange={e=>setNewQ({...newQ,difficulty:e.target.value as Difficulty})}>{difficulties.map(d=><option key={d}>{d}</option>)}</select></label></div><label>Topic<input value={newQ.topic} onChange={e=>setNewQ({...newQ,topic:e.target.value})} placeholder="e.g. Addition"/></label><label>Question<textarea rows={3} value={newQ.question} onChange={e=>setNewQ({...newQ,question:e.target.value})} placeholder="Write your question here..."/></label><div className="choices-label">Answer choices <small>Enter four choices, then select the correct answer below.</small></div>{newQ.choices.map((c,i)=><label className="choice-input" key={i}><span>{String.fromCharCode(65+i)}</span><input value={c} onChange={e=>setNewQ({...newQ,choices:newQ.choices.map((v,j)=>j===i?e.target.value:v)})} placeholder={`Choice ${String.fromCharCode(65+i)}`}/></label>)}<label>Correct answer<select value={newQ.answer} onChange={e=>setNewQ({...newQ,answer:e.target.value})}><option value="">Choose the correct answer</option>{newQ.choices.filter(c=>c.trim()).map((c,i)=><option key={`${c}-${i}`} value={c}>{c}</option>)}</select></label><label>Explanation<textarea rows={2} value={newQ.explanation} onChange={e=>setNewQ({...newQ,explanation:e.target.value})} placeholder="Explain why the answer is correct..."/></label></div><div className="modal-actions"><button className="secondary-button" onClick={()=>setShowAdd(false)}>Cancel</button><button className="primary-button" onClick={addQuestion}><Plus size={17}/> Save question</button></div></section></div>}
    {showGen&&<div className="modal-backdrop" onClick={()=>!genLoading&&setShowGen(false)}><section className="add-modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">AI HELPER</span><h2>Generate questions from a file</h2></div><button className="icon-button" disabled={genLoading} onClick={()=>setShowGen(false)}><X/></button></div>
      {genResults.length===0?<><div className="modal-fields">
        <label className="file-drop"><input type="file" accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" onChange={e=>{setGenFile(e.target.files?.[0]??null);setGenError('');}}/>{genFile?<><FileText size={26}/><b>{genFile.name}</b><small>{(genFile.size/1024).toFixed(0)} KB · click to change</small></>:<><Upload size={26}/><b>Click to attach a lesson file</b><small>PDF, Word (.docx), text or image · max 4 MB</small></>}</label>
        <div className="two-fields"><label>Grade<select value={genOpts.grade} onChange={e=>{const g=Number(e.target.value) as Grade; setGenOpts({...genOpts,grade:g,subject:subjectsByGrade[g].includes(genOpts.subject)?genOpts.subject:'English'});}}><option value={2}>Grade 2</option><option value={5}>Grade 5</option></select></label><label>Subject<select value={genOpts.subject} onChange={e=>setGenOpts({...genOpts,subject:e.target.value as Subject})}>{subjectsByGrade[genOpts.grade].map(n=><option key={n}>{n}</option>)}</select></label></div>
        <div className="two-fields"><label>Quarter<select value={genOpts.quarter} onChange={e=>setGenOpts({...genOpts,quarter:Number(e.target.value)})}>{[1,2,3,4].map(n=><option key={n} value={n}>Quarter {n}</option>)}</select></label><label>Difficulty<select value={genOpts.difficulty} onChange={e=>setGenOpts({...genOpts,difficulty:e.target.value as Difficulty})}>{difficulties.map(d=><option key={d}>{d}</option>)}</select></label></div>
        <div className="two-fields"><label>Number of questions<select value={genOpts.count} onChange={e=>setGenOpts({...genOpts,count:Number(e.target.value)})}>{[5,10,15].map(n=><option key={n} value={n}>{n} questions</option>)}</select></label></div>
        <label>Notes for the AI <small>(optional)</small><textarea rows={2} value={genOpts.notes} onChange={e=>setGenOpts({...genOpts,notes:e.target.value})} placeholder="e.g. Focus on pages 3 to 5, or use word problems"/></label>
        {genError&&<p className="gen-error">{genError}</p>}
      </div><div className="modal-actions"><button className="secondary-button" disabled={genLoading} onClick={()=>setShowGen(false)}>Cancel</button><button className="primary-button" disabled={genLoading||!genFile} onClick={generateFromFile}>{genLoading?<><Loader2 size={17} className="spin"/> Generating...</>:<><Sparkles size={17}/> Generate questions</>}</button></div></>
      :<><p className="gen-hint">Review the questions below. Untick any you don't want. Always check that the answers are correct before students use them.</p><div className="gen-list">{genResults.map((q,i)=><label className={`gen-item ${genPicked[i]?'on':''}`} key={i}><input type="checkbox" checked={!!genPicked[i]} onChange={e=>setGenPicked({...genPicked,[i]:e.target.checked})}/><div><b>{i+1}. {q.question}</b><ul>{q.choices.map(c=><li key={c} className={c===q.answer?'gen-correct':''}>{c===q.answer?'✓ ':''}{c}</li>)}</ul><small>{q.explanation}</small></div></label>)}</div>{genError&&<p className="gen-error">{genError}</p>}<div className="modal-actions"><button className="secondary-button" onClick={()=>{setGenResults([]);setGenError('');}}>Back</button><button className="primary-button" onClick={saveGenerated}><Plus size={17}/> Add {Object.values(genPicked).filter(Boolean).length} to question bank</button></div></>}
    </section></div>}
  </div>;
}

function Stat({icon,label,value,tint,note}:{icon:React.ReactNode;label:string;value:string;tint:string;note:string}){return <div className="stat-card"><div className={`stat-icon ${tint}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>}
function PageTitle({eyebrow,title,description}:{eyebrow:string;title:string;description:string}){return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>}
function EmptyState({icon,title,text,action,onAction}:{icon:string;title:string;text:string;action?:string;onAction?:()=>void}){return <div className="empty-state"><span>{icon}</span><h3>{title}</h3><p>{text}</p>{action&&onAction&&<button className="primary-button" onClick={onAction}>{action}</button>}</div>}
