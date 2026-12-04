# GradPath 原型

研途 GradPath 的 W13 前端原型，使用原生 HTML、CSS、JavaScript 製作。登入、AI 範圍整理與計畫建議目前為示範行為；資料存在目前瀏覽器的 localStorage，尚未連接 Firebase 或外部 AI API。

## 本機預覽

在此資料夾啟動任何靜態網站伺服器，然後開啟其網址。檔案之間沒有建置步驟或外部套件依賴。

## 部署至 GitHub Pages

1. 將本資料夾內容提交至 GitHub repository。
2. 在 repository 設定中啟用 GitHub Pages，來源選擇主分支與根目錄（或放置網站的資料夾）。
3. 部署後驗證總覽、目標建立、計畫、每日回報、每週回顧與手機版操作。

## 檔案

- `index.html`：畫面結構與主要頁面。
- `styles.css`：視覺樣式及響應式版面。
- `app.js`：畫面互動、驗證、排程及操作流程。
- `data.js`：示範資料與 localStorage 儲存介面。
- `planner.js`：可獨立驗證的排程及每週調整規則。
- `系統規格書.md`：完整產品與開發規格。
- `output/pdf/研途 GradPath 最終系統規格書.pdf`：規格書 PDF。
- `tests/planner.test.js`：排程容量、休息日、優先排序與回顧建議檢查。

## 規則檢查

在此資料夾執行 `node tests/planner.test.js`，會檢查排程優先度、每日時數上限、休息日及未完成任務的回顧安排。
