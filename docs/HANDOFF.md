# mx-envio-vol 接手紀錄

## 專案定位與地區標記
- **產品名稱**：MX Parcel Vol Weight Calc（中文：墨西哥國內快遞體積重試算）
- **Slug / Repo**：`mx-envio-vol` / `peterkuo/mx-envio-vol`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`MX`**（`index.html` 標記 `data-region="MX"`，公開清單 `webApps` 標記 `data-region="MX"`）。
- **語系政策**：Beta 期產品內文 UI 提供 `es` + `en`（不支援之首選語系回退 `en`）；`#language` 依 R127 收折進「？」頂端，保持 `<header>` 手機單行 `44px`；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附墨西哥地區標示（轉正式版摘 `Beta` 前須補齊全 18 語系 UI 與 Persona QA）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。
- **R053 分享歸類**：純個人試算工具，依 R053 將 `#share` 置於「？」彈窗頂端，主頁守住極簡（僅保留複製摘要與列印 A4），`#moreApps` 固定置於「？」底部。

## 核心功能與計算引擎（`calc.js`）
- **標準常數 `LAW_META`（R130）**：`region: 'MX'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'PROFECO / SICT & Guías Nacionales (Estafeta, FedEx MX, DHL MX, Paquetexpress)'`、`officialUrl: 'https://www.gob.mx/profeco'`。超期自動顯示 `#lawReviewBanner` 低調黃色警示條並維持開放試算。
- **零尾差整數運算**：尺寸轉整數 `0.1 mm`（`mm`）、實重轉整數公克（`g`）、超重單價轉整數分幣（`centavos`）、跨年度檢查採用 `Date.UTC()`。
- **4 家國內快遞比較**：Estafeta、FedEx MX、DHL MX、Paquetexpress 皆採 `L×W×H÷5000`，依各業者規則檢核單邊上限（120/121 cm）、FedEx 第 2 邊（76 cm）、長＋雙周長 `L+2(W+H)`（300/330 cm）、重貨處理（30/31.5 kg）與單件上限（60/68/70 kg），支援「整公斤進位 / 0.5 kg / 精確」三種模式及預付運單階級（1–30 kg）檢查。

## 18 語系公開清單一句話自然簡介草稿（R040）
- `en`: Calculate Mexico domestic courier volumetric weight (L×W×H÷5000), prepaid guide overages, and oversize flags for Estafeta, FedEx MX, DHL MX, and Paquetexpress.
- `zh-TW`: 墨西哥國內快遞（Estafeta、FedEx MX、DHL MX、Paquetexpress）體積重（L×W×H÷5000）、預付運單級距與超規附加費試算。
- `zh-CN`: 墨西哥国内快递（Estafeta、FedEx MX、DHL MX、Paquetexpress）体积重（L×W×H÷5000）、预付面单档位与超规附加费试算。
- `ja`: メキシコ国内宅配（Estafeta・FedEx MX・DHL MX・Paquetexpress）の容積重量（L×W×H÷5000）とサイズ超過目安をオフライン試算。
- `ko`: 멕시코 국내 택배(Estafeta, FedEx MX, DHL MX, Paquetexpress) 부피무게(L×W×H÷5000)와 규격 초과 기준을 오프라인으로 계산합니다.
- `es`: Calcula el peso volumétrico (L×A×H÷5000), exceso en guía prepagada y alertas de sobredimensión para Estafeta, FedEx MX, DHL MX y Paquetexpress en México.
- `pt`: Calcule peso volumétrico (L×L×A÷5000), excesso em guia pré-paga e alertas de sobredimensão para envios domésticos no México.
- `fr`: Calculez le poids volumétrique (L×l×H÷5000), le dépassement de bordereau et les seuils hors format des transporteurs nationaux au Mexique.
- `de`: Berechnet Volumengewicht (L×B×H÷5000), Prepaid-Paketstufen und Übermaß-Zuschläge für mexikanische Inlandspakete offline.
- `it`: Calcola peso volumetrico (L×P×H÷5000), soglie prepagate e avvisi fuori misura per i corrieri nazionali in Messico.
- `ru`: Расчёт объёмного веса (Д×Ш×В÷5000), лимитов предоплаченных накладных и негабарита для служб доставки по Мексике.
- `tr`: Meksika içi kargo gönderileri için hacim ağırlığı (E×B×Y÷5000), ön ödemeli kademe ve aşım uyarılarını çevrimdışı hesaplayın.
- `ar`: احسب الوزن الحجمي (الطول×العرض×الارتفاع÷5000) وحدود الشحنات الزائدة لشركات الشحن المحلية في المكسيك دون اتصال.
- `hi`: मेक्सिको घरेलू कूरियर (Estafeta, FedEx MX, DHL MX, Paquetexpress) के लिए वॉल्यूमेट्रिक वजन (L×W×H÷5000) और ओवरसाइज़ जांचें।
- `bn`: মেক্সিকো ডোমেস্টিক কুরিয়ারের জন্য ভলিউমেট্রিক ওজন (L×W×H÷5000), প্রিপেইড গাইড সীমা ও ওভারসাইজ সতর্কতা অফলাইনে হিসাব করুন।
- `id`: Hitung berat volumetrik (P×L×T÷5000), batas resi prabayar, dan peringatan ukuran berlebih untuk kurir domestik Meksiko secara luring.
- `vi`: Tính trọng lượng thể tích (D×R×C÷5000), mức phiếu trả trước và cảnh báo quá khổ cho chuyển phát nội địa Mexico ngoại tuyến.
- `th`: คำนวณน้ำหนักปริมาตร (ก×ย×ส÷5000) เกณฑ์ใบปะหน้าล่วงหน้า และคำเตือนขนาดเกินสำหรับขนส่งภายในประเทศเม็กซิโกแบบออฟไลน์

## 本機預覽、測試與共用庫品質閘門指令
```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs mx-envio-vol --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs mx-envio-vol
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **本機 Git**：已初始化 `main` 分支並完成乾淨本機提交（`v001 · Beta`）。
- **待辦（GH 單線解耦）**：**待 GH 發布員統一建倉（`peterkuo/mx-envio-vol`，Public）、推送 `main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標註 `data-region="MX"`、`Beta` 標籤）**。
- **預計 Pages 正式網址**：`https://peterkuo.github.io/mx-envio-vol/`
- **Local 測試清單**：已透過 `catalog.mjs --add mx-envio-vol "MX Parcel Vol Weight Calc"` 登記。

## 已測項目與結果
- **評審團 2.1（獨立唯讀雙端實測）**：
  - 第 1 輪 `87 / 100`：揪出 `@media screen` 包住 `[hidden]` 導致列印漏出 `#lawReviewBanner`、`0.5 kg` 進位模式下超重費與 `heavyHandling` 邊界計算不一致兩項 P1 及對齊微瑕，已全部修繕。
  - 第 2 輪複驗：**`94 / 100`（零 P0/P1，R105 / R110 / R099 / R053 / R127 / R130 / R170 全 Pass）**，並順手補齊 3 項 P2（`weight-guide-grid` 垂直對齊、`#carrierList` 原生 `<button>` 無障礙語意、彈窗 `.dialog-head` 捲動釘選與 `half` 摘要格式一致）。
- `node tools/icons.mjs`：PASS（產出訂製等角箱體 180/192/512 PNG）
- `node tools/prepare-preview.mjs`：PASS（`v001`，建置 `offline.html`）
- `node --test tools/verify.mjs`：20/20 PASS（含 `LAW_META`、`Date.UTC` 跨年度檢查、體積重整數邊界、FedEx 第 2 邊 >76 cm、`0.5 kg` 超重費、`[es, en]` 語系回退、R127 頂列規則、18 語 `directory-names.json`、雙導流白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs mx-envio-vol --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs mx-envio-vol`：PASS（8/8 gates）
- 無頭 Edge CDP 實機截圖巡檢（`1280×800` 桌機 `shRatio=1.00` + `390×844` 手機雙分頁 `shRatio=1.36/1.00` + 頂列 `44px`）：0 console/page errors、0 水平溢位、全按鈕 ≥ 44×44px。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-28T01:15:41.585Z
- **GitHub 儲存庫**：https://github.com/peterkuo/mx-envio-vol（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/mx-envio-vol/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs mx-envio-vol --sync --queue` 投遞至 `webApps` 待合批收錄。
