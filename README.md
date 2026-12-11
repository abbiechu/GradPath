# GradPath 原型

研途 GradPath 使用原生 HTML、CSS、JavaScript 製作，並以 Firebase Authentication 提供 Google 登入、以 Cloud Firestore 保存個人計畫。第一次登入時，若 Firestore 尚無帳號資料，網站會先上傳目前瀏覽器資料並確認成功，再開啟計畫。考試範圍整理透過 Firebase AI Logic 與 App Check 呼叫 Gemini，每位使用者每日最多 20 次；每週計畫建議目前仍由本機規則產生。

Firebase 專案尚未完成控制台設定前，Google 登入與 Firestore 讀寫無法使用。請依照 [`FIREBASE_SETUP.md`](FIREBASE_SETUP.md) 啟用 Google 登入、加入 GitHub Pages 網域、建立 Firestore 並發布安全規則。

## 本機預覽

在此資料夾啟動靜態網站伺服器，然後用 `http://localhost` 開啟。Firebase SDK 由 Google CDN 載入；瀏覽器需要網路連線，不能直接用 `file://` 開啟 HTML。

## 部署至 GitHub Pages

1. 將本資料夾內容提交至 GitHub repository。
2. 在 repository 設定中啟用 GitHub Pages，來源選擇主分支與根目錄（或放置網站的資料夾）。
3. 部署後驗證總覽、目標建立、計畫、每日回報、每週回顧與手機版操作。

## 檔案

- `index.html`：畫面結構與主要頁面。
- `styles.css`：視覺樣式及響應式版面。
- `app.js`：畫面互動、驗證、排程及操作流程。
- `data.js`：瀏覽器快取、示範資料與 Firestore 儲存介面。
- `firebase.js`：Google 登入、首次資料搬移與雲端同步。
- `firestore.rules`：限制使用者只能讀寫自己的資料。
- `planner.js`：可獨立驗證的排程及每週調整規則。
- `系統規格書.md`：完整產品與開發規格。
- `output/pdf/研途 GradPath 最終系統規格書.pdf`：規格書 PDF。
- `tests/planner.test.js`：排程容量、休息日、優先排序與回顧建議檢查。

## 規則檢查

在此資料夾執行 `node tests/planner.test.js`，會檢查排程優先度、每日時數上限、休息日及未完成任務的回顧安排。
