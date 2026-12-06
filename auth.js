// בורדינג: הרשמה והתחברות (Firebase Auth) וסנכרון מועדפים וחיפושים שמורים (Firestore).
// החיפוש פתוח לכולם; הרשמה נדרשת רק לשמירה.
import { firebaseConfig } from "./firebase-config.js";

const V = "10.12.2";
const $ = id => document.getElementById(id);

if (firebaseConfig.apiKey) init().catch(err => console.error("[auth]", err));

async function init() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  auth.languageCode = "he";
  const db = F.getFirestore(app);
  let user = null, reason = "";

  // ---------- UI ----------
  document.head.insertAdjacentHTML("beforeend", `<style>
  .acctBtn{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid #fff9;background:#ffffff22;color:#fff;font-weight:500;display:inline-flex;align-items:center;gap:8px}
  .acctBtn .av{width:26px;height:26px;border-radius:50%;background:#fff;color:var(--seaD);display:grid;place-items:center;font-weight:700;font-size:13px}
  #authDlg{border:0;border-radius:18px;padding:0;width:min(420px,94vw);background:var(--card);color:var(--ink)}
  #authDlg::backdrop{background:rgba(5,20,25,.55)}
  .ah{padding:18px 22px;background:var(--sea);color:#fff}.ah h3{font-size:24px}.ah p{margin:4px 0 0;opacity:.9;font-size:14px}
  .ab{padding:18px 22px 22px;display:grid;gap:12px}
  .ab input{height:46px;border:1px solid var(--line);border-radius:10px;padding:0 12px;background:var(--bg)}
  .gbtn,.pbtn{height:48px;border-radius:12px;font-weight:700}
  .gbtn{border:1px solid var(--line);background:#fff;color:#1f1f1f;display:flex;align-items:center;justify-content:center;gap:10px}
  .pbtn{border:0;background:var(--sun);color:#fff}
  .or{display:flex;align-items:center;gap:10px;color:var(--mut);font-size:13px}.or::before,.or::after{content:"";flex:1;height:1px;background:var(--line)}
  .lnk{background:none;border:0;color:var(--seaD);text-decoration:underline;padding:4px 0;font-size:14px;justify-self:start}
  .aerr{color:#c0352b;font-size:14px;min-height:1em}.amsg{color:var(--seaD);font-size:14px}
  .afine{font-size:12px;color:var(--mut)}
  </style>`);
  document.body.insertAdjacentHTML("beforeend", `<dialog id="authDlg">
    <div class="ah"><h3 id="aTitle">התחברות לבורדינג</h3><p id="aWhy"></p></div>
    <form class="ab" id="aForm" novalidate>
      <button type="button" class="gbtn" id="aGoogle"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.5 44 30.2 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>המשך עם Google</button>
      <div class="or">או עם אימייל</div>
      <input id="aName" type="text" placeholder="שם (לא חובה)" autocomplete="name" hidden>
      <input id="aEmail" type="email" placeholder="אימייל" autocomplete="email" required>
      <input id="aPass" type="password" placeholder="סיסמה (לפחות 6 תווים)" autocomplete="current-password" required>
      <div class="aerr" id="aErr" role="alert"></div>
      <button class="pbtn" type="submit" id="aSubmit">התחברות</button>
      <button type="button" class="lnk" id="aToggle">אין לך חשבון? להרשמה</button>
      <button type="button" class="lnk" id="aForgot">שכחתי סיסמה</button>
      <div class="afine">האימייל משמש רק לשמירת המועדפים והחיפושים שלך ולסנכרון בין המכשירים שלך.</div>
      <button type="button" class="lnk" id="aClose">אולי אחר כך</button>
    </form></dialog>`);

  let signup = false;
  const setMode = m => {
    signup = m;
    $("aTitle").textContent = m ? "הרשמה לבורדינג" : "התחברות לבורדינג";
    $("aSubmit").textContent = m ? "יצירת חשבון" : "התחברות";
    $("aToggle").textContent = m ? "כבר יש לך חשבון? להתחברות" : "אין לך חשבון? להרשמה";
    $("aName").hidden = !m; $("aForgot").hidden = m;
    $("aPass").autocomplete = m ? "new-password" : "current-password";
    $("aErr").textContent = "";
  };
  const open = why => { reason = why || ""; $("aWhy").textContent = why ? `${why}, צריך להתחבר. החיפוש עצמו פתוח לכולם.` : "שמירת מועדפים וחיפושים, וסנכרון בין המכשירים שלך."; setMode(false); $("authDlg").showModal(); };
  const close = () => $("authDlg").close();
  $("aClose").onclick = close;
  $("aToggle").onclick = () => setMode(!signup);

  const ERR = {
    "auth/invalid-email": "כתובת האימייל לא תקינה.",
    "auth/missing-password": "צריך להזין סיסמה.",
    "auth/weak-password": "הסיסמה צריכה להכיל לפחות 6 תווים.",
    "auth/email-already-in-use": "כבר יש חשבון עם האימייל הזה. נסה להתחבר.",
    "auth/invalid-credential": "האימייל או הסיסמה שגויים.",
    "auth/wrong-password": "האימייל או הסיסמה שגויים.",
    "auth/user-not-found": "לא נמצא חשבון עם האימייל הזה.",
    "auth/too-many-requests": "יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.",
    "auth/popup-closed-by-user": "",
    "auth/cancelled-popup-request": "",
    "auth/network-request-failed": "אין חיבור לאינטרנט.",
    "auth/unauthorized-domain": "הכתובת הזו עוד לא אושרה ב-Firebase (Authorized domains)."
  };
  const showErr = e => { $("aErr").textContent = ERR[e?.code] ?? "משהו השתבש. נסה שוב."; };

  $("aGoogle").onclick = async () => {
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); close(); }
    catch (e) {
      if (e?.code === "auth/popup-blocked" || e?.code === "auth/operation-not-supported-in-this-environment") {
        try { await A.signInWithRedirect(auth, new A.GoogleAuthProvider()); } catch (e2) { showErr(e2); }
      } else showErr(e);
    }
  };
  $("aForm").onsubmit = async ev => {
    ev.preventDefault(); $("aErr").textContent = "";
    const em = $("aEmail").value.trim(), pw = $("aPass").value;
    try {
      if (signup) {
        const c = await A.createUserWithEmailAndPassword(auth, em, pw);
        const nm = $("aName").value.trim(); if (nm) await A.updateProfile(c.user, { displayName: nm });
        renderAcct(c.user);
      } else await A.signInWithEmailAndPassword(auth, em, pw);
      close();
    } catch (e) { showErr(e); }
  };
  $("aForgot").onclick = async () => {
    const em = $("aEmail").value.trim();
    if (!em) { $("aErr").textContent = "הזן את האימייל שלך ואז לחץ שוב על \"שכחתי סיסמה\"."; return; }
    try { await A.sendPasswordResetEmail(auth, em); $("aErr").textContent = ""; $("aErr").insertAdjacentHTML("afterend", ""); $("aErr").className = "amsg"; $("aErr").textContent = "שלחנו לך מייל לאיפוס הסיסמה."; setTimeout(() => $("aErr").className = "aerr", 4000); }
    catch (e) { showErr(e); }
  };

  function renderAcct(u) {
    const el = $("acct"); if (!el) return;
    el.textContent = "";
    const b = document.createElement("button"); b.type = "button"; b.className = "acctBtn";
    if (u) {
      const nm = u.displayName || (u.email || "").split("@")[0];
      const av = document.createElement("span"); av.className = "av"; av.textContent = (nm[0] || "?").toUpperCase();
      const t = document.createElement("span"); t.textContent = "התנתקות";
      b.append(av, t); b.title = u.email || ""; b.onclick = () => A.signOut(auth);
    } else { b.textContent = "התחברות / הרשמה"; b.onclick = () => open(""); }
    el.append(b);
  }

  // ---------- gate + sync ----------
  window.bdGate = why => { if (user) return true; open(why); return false; };
  const ref = () => F.doc(db, "users", user.uid);
  let t = 0;
  window.bdSync = () => {
    if (!user || !window.bdApi) return;
    clearTimeout(t);
    t = setTimeout(() => { const d = window.bdApi.get(); F.setDoc(ref(), { favs: d.favs, saved: JSON.stringify(d.saved), updated: F.serverTimestamp() }, { merge: true }).catch(e => console.error("[sync]", e)); }, 600);
  };

  const ready = new Promise(r => window.bdApi ? r() : addEventListener("bd-ready", r, { once: true }));
  A.getRedirectResult(auth).catch(() => {});
  A.onAuthStateChanged(auth, async u => {
    user = u; renderAcct(u);
    if (!u) return;
    await ready;
    try {
      const snap = await F.getDoc(ref());
      const cloud = snap.exists() ? snap.data() : {};
      const local = window.bdApi.get();
      let cs = []; try { cs = JSON.parse(cloud.saved || "[]"); } catch (e) {}
      const favs = [...new Set([...(cloud.favs || []), ...local.favs])];
      const seen = new Set(), saved = [];
      for (const x of [...local.saved, ...cs]) { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); saved.push(x); } }
      window.bdApi.set(favs, saved.slice(0, 8));
      window.bdSync();
    } catch (e) { console.error("[load]", e); }
  });
}
