import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
  ReCaptchaEnterpriseProvider,
  initializeAppCheck
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app-check.js";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  SchemaType
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-ai.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAVsIMjNxQdLStt3V9zIjLN2KotSePbht0",
  authDomain: "gradpath-82ca8.firebaseapp.com",
  projectId: "gradpath-82ca8",
  storageBucket: "gradpath-82ca8.firebasestorage.app",
  messagingSenderId: "975063256604",
  appId: "1:975063256604:web:202f12d3242a3d337a99d9"
};

const app = initializeApp(firebaseConfig);
let appCheckError = null;
try {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider("6LcTXUUuAAAAAETiWQFv441ctzTAxWHYPPMBhwfX"),
    isTokenAutoRefreshEnabled: true
  });
} catch (error) {
  appCheckError = error;
  console.error("GradPath App Check initialization failed", error);
}
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
const ai = getAI(app, { backend: new GoogleAIBackend() });
const scopeModelFor = subjects => getGenerativeModel(ai, {
  model: "gemini-3.5-flash-lite",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: {
      type: SchemaType.OBJECT,
      properties: {
        chapters: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              subject: { type: SchemaType.STRING, enum: subjects },
              name: { type: SchemaType.STRING }
            },
            required: ["subject", "name"]
          }
        }
      },
      required: ["chapters"]
    }
  }
});
const weeklySummaryModel = getGenerativeModel(ai, {
  model: "gemini-3.5-flash-lite",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: {
      type: SchemaType.OBJECT,
      properties: {
        summary: { type: SchemaType.STRING },
        suggestions: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
      },
      required: ["summary", "suggestions"]
    }
  }
});
const gate = document.getElementById("auth-gate");
const appShell = document.getElementById("app-shell");
const signInButton = document.getElementById("google-signin");
const signInButtonMarkup = signInButton.innerHTML;
const authFeedback = document.getElementById("auth-feedback");
const syncStatus = document.getElementById("sync-status");

let activeUser = null;
let bootedUid = null;
let connectInProgress = false;
let pendingSnapshot = null;
let writeTimer = null;
let writeChain = Promise.resolve();
let cloudRevision = 0;
let syncStopped = false;
let stopUserSnapshot = null;
let latestRemoteSnapshot = null;
const revisionConflictMessage = "資料已在其他裝置更新，請重新整理";

function setAuthMessage(message = "") {
  authFeedback.textContent = message;
  authFeedback.hidden = !message;
}

function setSyncStatus(message, state) {
  if (!syncStatus) return;
  syncStatus.textContent = message;
  syncStatus.dataset.state = state;
  syncStatus.title = state === "conflict" ? revisionConflictMessage : state === "error" ? "資料仍保留在此瀏覽器，請確認 Firebase 設定與網路後再試。" : message;
}

function showRevisionConflict(user = activeUser) {
  syncStopped = true;
  clearTimeout(writeTimer);
  writeTimer = null;
  setSyncStatus(revisionConflictMessage, "conflict");
  if (user) {
    try { sessionStorage.setItem(`gradpath-revision-conflict:${user.uid}`, "1"); } catch {}
  }
  const toast = document.getElementById("toast");
  if (toast) {
    toast.textContent = revisionConflictMessage;
    toast.classList.add("visible");
    setTimeout(() => toast.classList.remove("visible"), 6000);
  }
}

function getRevision(data) {
  const revision = data?.revision;
  return Number.isSafeInteger(revision) && revision >= 0 ? revision : 0;
}

function revisionConflictError() {
  const error = new Error("Cloud revision changed since this device loaded the plan");
  error.code = "gradpath/revision-conflict";
  return error;
}

async function commitStudyState(user, state, { migratedFromBrowser } = {}) {
  const reference = doc(db, "users", user.uid);
  const expectedRevision = cloudRevision;
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(reference);
    if (snapshot.exists()) {
      const remoteRevision = getRevision(snapshot.data());
      if (remoteRevision !== expectedRevision) throw revisionConflictError();
      const nextRevision = remoteRevision + 1;
      transaction.set(reference, {
        displayName: user.displayName || "",
        email: user.email || "",
        state,
        revision: nextRevision,
        updatedAt: serverTimestamp()
      }, { merge: true });
      return nextRevision;
    }
    if (expectedRevision !== 0) throw revisionConflictError();
    transaction.set(reference, {
      displayName: user.displayName || "",
      email: user.email || "",
      state,
      revision: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      migratedFromBrowser: Boolean(migratedFromBrowser)
    });
    return 1;
  });
}

function applyLatestRemoteIfClean() {
  if (syncStopped || !activeUser || !latestRemoteSnapshot) return;
  const storage = window.GradPathStore.storage;
  if (pendingSnapshot || storage.hasPendingSync()) return;
  const { data, revision } = latestRemoteSnapshot;
  if (revision <= cloudRevision) {
    latestRemoteSnapshot = null;
    return;
  }
  if (!data.state || typeof data.state !== "object") return;
  cloudRevision = revision;
  latestRemoteSnapshot = null;
  storage.replace(data.state);
  storage.setRevision(activeUser.uid, revision);
  storage.markSynced();
  window.location.reload();
}

function watchUserDocument(reference, user) {
  stopUserSnapshot?.();
  stopUserSnapshot = onSnapshot(reference, snapshot => {
    if (syncStopped || auth.currentUser?.uid !== user.uid || !snapshot.exists()) return;
    const data = snapshot.data();
    const remoteRevision = getRevision(data);
    if (remoteRevision <= cloudRevision) return;
    latestRemoteSnapshot = { data, revision: remoteRevision };
    applyLatestRemoteIfClean();
  }, error => {
    console.error("GradPath live sync listener failed", error);
  });
}

window.addEventListener("storage", event => {
  const storage = window.GradPathStore?.storage;
  if (storage?.isPendingSyncKey(event.key)) applyLatestRemoteIfClean();
});

function explainError(error) {
  const code = error?.code || "";
  const message = error?.message || "";
  if (code === "auth/operation-not-allowed") return "Firebase 尚未啟用 Google 登入。請到 Authentication 的登入方式中開啟 Google。";
  if (code === "auth/unauthorized-domain") return "這個網站網域尚未加入 Firebase Authentication 的授權網域。請加入 abbiechu.github.io。";
  if (code === "auth/popup-closed-by-user") return "登入視窗已關閉；如要登入，請再按一次 Google 登入。";
  if (code === "auth/popup-blocked" || code === "auth/web-storage-unsupported") return "瀏覽器封鎖了登入視窗，正在改用整頁登入。";
  if (code === "permission-denied" || code === "firestore/permission-denied") return "Firestore 尚未允許此帳號讀寫。請套用 GradPath 的使用者專屬安全規則。";
  if (code === "failed-precondition" || code === "firestore/failed-precondition") return "Firestore 資料庫尚未建立。請先在 Firebase 專案中建立 Cloud Firestore。";
  if (code === "unavailable" || code === "firestore/unavailable") return "目前無法連線到 Firebase。請檢查網路後重試；本機資料仍保留在此瀏覽器。";
  if (message === "Cloud record is missing study state") return "雲端帳戶已有一筆不完整的 GradPath 資料紀錄。資料仍保留在此瀏覽器，請聯絡我一起修復。";
  if (message === "Cloud migration could not be confirmed") return "本機資料還沒有在雲端確認完成，因此尚未開啟計畫。請檢查 Firestore 規則後重試；本機資料仍保留。";
  if (message === "Pending browser changes could not be confirmed in cloud storage") return "此瀏覽器還有未同步的變更，雲端尚未確認，資料仍保留在此裝置。請重試連線。";
  if (!code && /is not a function|undefined/.test(message)) return "網站程式版本還沒完全更新。請重新整理一次後再登入；原有資料仍保留。";
  const detail = code || message;
  return `登入或雲端讀取尚未完成${detail ? `（${detail}）` : ""}。請確認 Firebase 登入、網域與 Firestore 設定。`;
}

function showUser(user) {
  const name = user.displayName || user.email || "Google 帳戶";
  const initials = [...name.trim()].slice(0, 2).join("") || "GP";
  document.getElementById("greeting-name").textContent = name.split(/\s+/)[0] || "同學";
  document.getElementById("top-user-name").textContent = name;
  document.getElementById("side-user-name").textContent = name;
  document.getElementById("side-user-email").textContent = user.email || "Google 帳戶";
  document.getElementById("top-avatar").textContent = initials;
  document.getElementById("side-avatar").textContent = initials;
}

async function flushNow() {
  clearTimeout(writeTimer);
  writeTimer = null;
  if (syncStopped) return;
  if (!pendingSnapshot) return writeChain;

  const state = window.GradPathStore.storage.load();
  pendingSnapshot = null;
  const user = activeUser;
  const write = writeChain.catch(() => {}).then(() => commitStudyState(user, state));
  writeChain = write;

  try {
    cloudRevision = await write;
    window.GradPathStore.storage.setRevision(user.uid, cloudRevision);
    if (pendingSnapshot) return flushNow();
    window.GradPathStore.storage.markSynced();
    setSyncStatus("已同步", "synced");
    applyLatestRemoteIfClean();
  } catch (error) {
    if (error?.code === "gradpath/revision-conflict") {
      if (!pendingSnapshot) pendingSnapshot = state;
      showRevisionConflict(user);
    } else {
      if (!pendingSnapshot) pendingSnapshot = state;
      setSyncStatus("同步失敗", "error");
    }
    throw error;
  }
}

function queueWrite(value) {
  if (!activeUser) return;
  pendingSnapshot = JSON.parse(JSON.stringify(value));
  if (syncStopped) return;
  setSyncStatus("同步中", "syncing");
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => { flushNow().catch(() => {}); }, 450);
}

function taipeiDateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function reserveDailyAiUsage() {
  if (!activeUser) throw new Error("AI_AUTH_REQUIRED");
  if (appCheckError) throw appCheckError;
  const usageRef = doc(db, "users", activeUser.uid, "aiUsage", taipeiDateKey());
  await runTransaction(db, async transaction => {
    const usage = await transaction.get(usageRef);
    const count = usage.exists() ? usage.data()?.count : 0;
    if (!Number.isInteger(count) || count < 0 || count > 20) throw new Error("AI_USAGE_INVALID");
    if (count >= 20) throw new Error("AI_DAILY_LIMIT");
    transaction.set(usageRef, { count: count + 1 });
  });
}

window.GradPathAI = {
  async organizeScope(scopeText, subjects) {
    await reserveDailyAiUsage();
    const prompt = [
      "請整理研究所考試範圍，僅依使用者提供的內容抽取章節，不要自行新增、推測或解釋章節。",
      `目前考科清單：${JSON.stringify(subjects)}`,
      "每個章節只能使用清單中的一個 subject；無法判斷時使用清單第一個科目。",
      "name 只保留章節名稱，去除標題編號與多餘空白。相同科目中的重複章節只回傳一次。",
      "請依 response schema 回傳 JSON。",
      "考試範圍：",
      scopeText
    ].join("\n");
    const result = await scopeModelFor(subjects).generateContent(prompt);
    const responseText = typeof result.response.text === "function" ? result.response.text() : result.response.text;
    return JSON.parse(responseText);
  },
  async summarizeWeek(weekData) {
    await reserveDailyAiUsage();
    const prompt = [
      "根據下方提供的 GradPath 本週學習數據，撰寫繁體中文週總結。",
      "summary 最多 100 個中文字，點出完成狀況或主要進度，不要加入資料中沒有的事實。",
      "suggestions 必須有 2 到 3 點；只能根據數據中的低熟悉度章節、進度落後考科或可讀時間提出下一週建議。資料沒有相關問題時，建議維持目前節奏或完成已排任務，不可虛構章節、考科、分數或任務。",
      "學校名稱、考科、章節、百分比和任務數只能使用輸入資料中的值。只回傳符合 response schema 的 JSON。",
      JSON.stringify(weekData)
    ].join("\n");
    const result = await weeklySummaryModel.generateContent(prompt);
    const responseText = typeof result.response.text === "function" ? result.response.text() : result.response.text;
    const parsed = JSON.parse(responseText);
    if (typeof parsed?.summary !== "string" || [...parsed.summary].length > 100 || !Array.isArray(parsed.suggestions) || parsed.suggestions.length < 2 || parsed.suggestions.length > 3 || parsed.suggestions.some(item => typeof item !== "string")) {
      throw new Error("AI_WEEKLY_SUMMARY_INVALID");
    }
    return parsed;
  }
};

window.GradPathCloud = { queueWrite, flushNow };

function loadApplication() {
  if (document.querySelector("script[data-gradpath-app]")) return;
  const script = document.createElement("script");
  script.src = "app.js?v=20261212-weekly-review-fix";
  script.dataset.gradpathApp = "true";
  script.onerror = () => setAuthMessage("GradPath 介面載入失敗，請重新整理頁面再試。資料不會因此被清除。");
  document.body.append(script);
}

async function connectUser(user) {
  if (!user) {
    activeUser = null;
    stopUserSnapshot?.();
    stopUserSnapshot = null;
    gate.hidden = false;
    appShell.hidden = true;
    signInButton.disabled = false;
    signInButton.innerHTML = signInButtonMarkup;
    return;
  }
  if (bootedUid) {
    if (bootedUid !== user.uid || activeUser === null) window.location.reload();
    return;
  }
  if (connectInProgress) return;

  connectInProgress = true;
  signInButton.disabled = true;
  signInButton.textContent = "正在載入你的計畫…";
  setAuthMessage("");

  try {
    const storage = window.GradPathStore.storage;
    const reference = doc(db, "users", user.uid);
    const remote = await getDoc(reference);
    let state;
    const conflictRefreshKey = `gradpath-revision-conflict:${user.uid}`;
    let refreshingAfterConflict = false;
    try {
      refreshingAfterConflict = sessionStorage.getItem(conflictRefreshKey) === "1";
      if (refreshingAfterConflict) sessionStorage.removeItem(conflictRefreshKey);
    } catch {}

    if (remote.exists()) {
      const remoteData = remote.data();
      const remoteRevision = getRevision(remoteData);
      const localPending = storage.getOwner() === user.uid && storage.hasPendingSync();
      if (refreshingAfterConflict) {
        state = remoteData.state;
        cloudRevision = remoteRevision;
        storage.replace(state);
        storage.setOwner(user.uid);
        storage.setRevision(user.uid, cloudRevision);
        storage.markSynced();
        syncStopped = false;
      } else if (localPending) {
        state = storage.load();
        storage.setOwner(user.uid);
        cloudRevision = storage.getRevision(user.uid);
        try {
          cloudRevision = await commitStudyState(user, state);
          storage.setRevision(user.uid, cloudRevision);
          storage.markSynced();
        } catch (error) {
          if (error?.code !== "gradpath/revision-conflict") throw error;
          showRevisionConflict(user);
        }
      } else {
        state = remoteData.state;
        cloudRevision = remoteRevision;
        storage.setOwner(user.uid);
        storage.setRevision(user.uid, cloudRevision);
        storage.replace(state);
        storage.markSynced();
      }
      if (!state || typeof state !== "object") throw new Error("Cloud record is missing study state");
    } else {
      const localOwner = storage.getOwner();
      const canMigrateBrowserData = !localOwner || localOwner === user.uid;
      const hasLocalData = storage.hasSavedData();
      state = canMigrateBrowserData ? storage.load() : window.GradPathStore.createSeed();
      storage.replace(state);
      storage.setOwner(user.uid);
      cloudRevision = storage.getRevision(user.uid);
      try {
        cloudRevision = await commitStudyState(user, state, {
          migratedFromBrowser: canMigrateBrowserData && hasLocalData
        });
        storage.setRevision(user.uid, cloudRevision);
        storage.markSynced();
      } catch (error) {
        if (error?.code !== "gradpath/revision-conflict") throw error;
        showRevisionConflict(user);
      }
    }

    if (auth.currentUser?.uid !== user.uid) return;
    activeUser = user;
    bootedUid = user.uid;
    watchUserDocument(reference, user);
    showUser(user);
    if (!syncStopped) setSyncStatus("已同步", "synced");
    gate.hidden = true;
    appShell.hidden = false;
    loadApplication();
  } catch (error) {
    connectInProgress = false;
    signInButton.disabled = false;
    signInButton.innerHTML = signInButtonMarkup;
    setAuthMessage(explainError(error));
    console.error("GradPath cloud connection failed", error);
  }
}

signInButton.addEventListener("click", async () => {
  signInButton.disabled = true;
  signInButton.textContent = "正在連接 Google…";
  setAuthMessage("");
  try {
    const result = await signInWithPopup(auth, provider);
    if (result.user) await connectUser(result.user);
  } catch (error) {
    if (error.code === "auth/popup-blocked" || error.code === "auth/web-storage-unsupported") {
      setAuthMessage(explainError(error));
      try {
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirectError) {
        setAuthMessage(explainError(redirectError));
      }
    } else {
      setAuthMessage(explainError(error));
    }
    signInButton.disabled = false;
    signInButton.innerHTML = signInButtonMarkup;
  }
});

document.getElementById("sign-out-button").addEventListener("click", async () => {
  const button = document.getElementById("sign-out-button");
  button.disabled = true;
  try {
    await window.GradPathCloud.flushNow();
    await signOut(auth);
  } catch (error) {
    button.disabled = false;
    window.alert("雲端同步未完成，已保留此瀏覽器中的資料。請確認網路後再試著登出。");
  }
});

onAuthStateChanged(auth, user => { connectUser(user); });

window.addEventListener("online", () => {
  const storage = window.GradPathStore.storage;
  if (activeUser && storage.hasPendingSync()) queueWrite(storage.load());
});
