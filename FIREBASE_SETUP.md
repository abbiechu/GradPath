# Firebase 控制台設定

GradPath 的前端已設定 Firebase 專案 `gradpath-82ca8`。第一次正式測試前，請完成以下控制台設定。

## 1. 啟用 Google 登入

1. 開啟 Firebase Console 的 **Authentication**。
2. 選 **Get started**（若尚未啟用 Authentication），再開啟 **Sign-in method**。
3. 選 **Google**，啟用供應者，選擇支援電子郵件並儲存。

## 2. 加入網站網域

在 Authentication 的 **Settings → Authorized domains** 加入：

```text
abbiechu.github.io
```

只填網域名稱，不要加 `https://` 或 `/GradPath/`。本機開發若使用 localhost，也要在清單中保留 `localhost`。

## 3. 建立 Firestore

1. 開啟 **Firestore Database**，選 **Create database**。
2. 選 **Production mode**。
3. 位置建議選 **asia-east1（台灣）**。資料庫位置建立後不能變更。
4. 建立後開啟 **Rules**，貼上專案內 `firestore.rules` 的內容並按 **Publish**。

安全規則會限制每個 Google 帳戶只能讀寫 `users/{自己的 UID}` 文件，以及自己的 `aiUsage` 額度紀錄；計畫文件的 revision 必須逐次遞增，每日 AI 次數也只能逐次增加且最多 20 次。規則檔更新後，必須在 Console 的 **Rules** 再按一次 **Publish**，GitHub Pages 部署不會自動更新 Firestore 規則。

## 4. 設定 App Check 與 Gemini

1. 在 Firebase Console 開啟 **App Check**，為 GradPath 網頁應用程式註冊 **reCAPTCHA Enterprise**，並使用程式設定的 site key。
2. 在 App Check 監控頁確認 GradPath 的請求正常後，再依 Firebase Console 指引對 **Cloud Firestore** 與 **Firebase AI Logic** 啟用 enforcement。
3. GradPath 透過 Firebase AI Logic 呼叫 `gemini-3.5-flash-lite`，前端不放 Gemini API key。範圍整理的每日額度由 Firestore 安全規則保護。

若 App Check 尚未完成註冊或 enforcement 設定，AI 整理可能會失敗；網站會改用本機基本整理，不影響手動確認與儲存。

## 資料搬移與同步方式

- 首次登入時，如果帳號尚無雲端資料，GradPath 會先將目前瀏覽器資料寫入 Firestore，再重新讀取確認成功，之後才開啟計畫。
- 如果該帳號已有雲端資料，雲端版本會載入此裝置；不會用舊裝置資料覆蓋雲端內容。
- 後續修改會先保留在目前瀏覽器，再同步到 Firestore；頁面頂端會顯示同步狀態。
- 本專案只把 Firebase 網頁設定放在前端；不要將服務帳戶 JSON 或私密金鑰放進 GitHub。
