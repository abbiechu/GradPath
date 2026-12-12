// GradPath 學校預設資料（117 學年度碩士班考試入學・資管類・預估版）
// 117 學年度簡章尚未公告（預計 2027 年 10–11 月公布）。
// 考科與配分：參考 116 學年度簡章，各校通常數年才調整一次，仍請以 117 學年度簡章為準。
// examDate：預估日期，以 116 學年度筆試日期往後推一年；簡章公布後請更新。
// weights：各筆試科目配分百分比，合計 100（換算方式寫在 note）。
window.GRADPATH_SCHOOLS_META = {
  academicYear: 117,
  referenceYear: 116,
  estimated: true,
  notice: "117 學年度簡章尚未公告，以下考科與配分參考 116 學年度簡章，考試日期為預估值，簡章公布後請更新。"
};

window.GRADPATH_SCHOOLS = [
  {
    id: "ntu-im-709",
    academicYear: 117,
    estimated: true,
    school: "國立臺灣大學",
    department: "資訊管理學系碩士班",
    examDate: "2028-01-30",
    referenceExamDate: "2027-01-30",
    weights: { "英文(A)": 20, "資訊科技概論": 40, "資訊管理導論與統計學": 40 },
    note: "預估日期：116 學年度筆試為 1/30–1/31。116 簡章兩專業科目各加權 100%，換算為 20／40／40；筆試 60%、口試 40%。",
    source: "https://exam.aca.ntu.edu.tw/"
  },
  {
    id: "nccu-mis-a",
    academicYear: 117,
    estimated: true,
    school: "國立政治大學",
    department: "資訊管理學系碩士班 資管組",
    examDate: "2028-02-05",
    referenceExamDate: "2026-02-05",
    weights: { "英文(B)": 20, "計算機概論": 40, "管理資訊系統": 40 },
    note: "預估日期：116 學年度筆試日期未查到，依 115 學年度（2/5–2/6）推估，準確度較低。116 簡章為英文 B 10%、計概 20%、MIS 20%（筆試合計 50%），換算為 20／40／40；面試 50%。",
    source: "https://www.nccu.edu.tw/"
  },
  {
    id: "nccu-mis-b",
    academicYear: 117,
    estimated: true,
    school: "國立政治大學",
    department: "資訊管理學系碩士班 科技組",
    examDate: "2028-02-05",
    referenceExamDate: "2026-02-05",
    weights: { "英文(B)": 8, "計算機概論": 46, "資料結構": 46 },
    note: "預估日期：116 學年度筆試日期未查到，依 115 學年度（2/5–2/6）推估，準確度較低。116 簡章為英文 B 4%、計概 23%、資料結構 23%（筆試合計 50%），換算為 8／46／46；面試 50%。",
    source: "https://www.nccu.edu.tw/"
  },
  {
    id: "nthu-isa",
    academicYear: 117,
    estimated: true,
    school: "國立清華大學",
    department: "資訊系統與應用研究所碩士班",
    examDate: "2028-01-26",
    referenceExamDate: "2027-01-26",
    weights: { "計算機概論": 67, "英文": 33 },
    note: "預估日期：116 學年度筆試為 1/26。116 簡章為計算機概論 66.7%、英文 33.3%，四捨五入為 67／33；只看筆試，無複試。",
    source: "https://adms.site.nthu.edu.tw/"
  },
  {
    id: "nycu-iim",
    academicYear: 117,
    estimated: true,
    school: "國立陽明交通大學",
    department: "資訊管理研究所碩士班",
    examDate: "2028-01-27",
    referenceExamDate: "2027-01-27",
    weights: { "資訊科技與管理": 83, "英文": 17 },
    note: "預估日期：116 學年度筆試為 1/27–1/28。116 簡章權重為資訊科技與管理 ×2.5、英文 ×0.5，換算為 83／17；另有書面審查。",
    source: "https://exam.nycu.edu.tw/ma-me.html"
  },
  {
    id: "ncku-iim-a",
    academicYear: 117,
    estimated: true,
    school: "國立成功大學",
    department: "資訊管理研究所碩士班 甲組",
    examDate: "2028-01-28",
    referenceExamDate: "2027-01-28",
    weights: { "管理資訊系統": 45, "計算機概論": 45, "英文(B)": 10 },
    note: "預估日期：116 學年度資管所筆試為 1/28。筆試 60%、資料審查 40%；組別名稱與配分請對照簡章。",
    source: "https://adms-acad.ncku.edu.tw/"
  },
  {
    id: "ncku-iim-b",
    academicYear: 117,
    estimated: true,
    school: "國立成功大學",
    department: "資訊管理研究所碩士班 乙組",
    examDate: "2028-01-28",
    referenceExamDate: "2027-01-28",
    weights: { "計算機概論": 45, "資料結構": 45, "英文(B)": 10 },
    note: "預估日期：116 學年度資管所筆試為 1/28。筆試 60%、資料審查 40%；組別名稱與配分請對照簡章。",
    source: "https://adms-acad.ncku.edu.tw/"
  },
  {
    id: "ncu-im-a",
    academicYear: 117,
    estimated: true,
    school: "國立中央大學",
    department: "資訊管理學系碩士班 甲組（資訊管理暨大數據分析類聯招）",
    examDate: "2028-01-29",
    referenceExamDate: "2027-01-29",
    weights: { "計算機概論": 50, "資料結構": 50 },
    note: "預估日期：116 學年度筆試期間為 1/29–1/30。兩科權重各 ×1，換算為 50／50；無複試。",
    source: "https://admission.ncu.edu.tw/"
  },
  {
    id: "ncu-im-b",
    academicYear: 117,
    estimated: true,
    school: "國立中央大學",
    department: "資訊管理學系碩士班 乙組（資訊管理暨大數據分析類聯招）",
    examDate: "2028-01-29",
    referenceExamDate: "2027-01-29",
    weights: { "計算機概論": 50, "管理資訊系統": 50 },
    note: "預估日期：116 學年度筆試期間為 1/29–1/30。兩科權重各 ×1，換算為 50／50；無複試。",
    source: "https://admission.ncu.edu.tw/"
  },
  {
    id: "nsysu-mis-a",
    academicYear: 117,
    estimated: true,
    school: "國立中山大學",
    department: "資訊管理學系碩士班 甲組（資訊管理組）",
    examDate: "2028-02-03",
    referenceExamDate: "2027-02-03",
    weights: { "計算機概論": 50, "管理資訊系統": 50 },
    note: "預估日期：依中山 116 學年度預定日程，筆試為 116.2.3。兩科成績相加，換算為 50／50。",
    source: "https://exam-oaa.nsysu.edu.tw/"
  },
  {
    id: "nsysu-mis-b",
    academicYear: 117,
    estimated: true,
    school: "國立中山大學",
    department: "資訊管理學系碩士班 乙組（商業智慧組）",
    examDate: "2028-02-03",
    referenceExamDate: "2027-02-03",
    weights: { "計算機概論": 50, "資料結構": 50 },
    note: "預估日期：依中山 116 學年度預定日程，筆試為 116.2.3。兩科成績相加，換算為 50／50。",
    source: "https://exam-oaa.nsysu.edu.tw/"
  }
];

// 各考科常見章節（117 學年度預估版，依一般研究所考試範圍整理，請對照自己的講義調整）
// 選擇預設學校時，依該校考科自動帶入「科目：章節」到考試範圍欄位。
window.GRADPATH_SUBJECT_CHAPTERS = {
  "計算機概論": [
    "計算機組織與數位邏輯",
    "資料表示法與數字系統",
    "作業系統：行程、排程與記憶體管理",
    "作業系統：同步、死結與檔案系統",
    "資料結構：陣列、串列、堆疊與佇列",
    "資料結構：樹、圖、排序與搜尋",
    "演算法與複雜度分析",
    "資料庫：ER 模型與關聯式模型",
    "資料庫：SQL、正規化與交易處理",
    "電腦網路：OSI／TCP-IP 與各層協定",
    "資訊安全與加密",
    "程式設計概念"
  ],
  "資訊科技概論": [
    "計算機組織與數位邏輯",
    "資料表示法與數字系統",
    "作業系統：行程、排程與記憶體管理",
    "作業系統：同步、死結與檔案系統",
    "資料結構：陣列、串列、堆疊與佇列",
    "資料結構：樹、圖、排序與搜尋",
    "演算法與複雜度分析",
    "資料庫：ER 模型與關聯式模型",
    "資料庫：SQL、正規化與交易處理",
    "電腦網路：OSI／TCP-IP 與各層協定",
    "資訊安全與加密",
    "程式語言與軟體工程",
    "新興科技：雲端、大數據、AI 與區塊鏈"
  ],
  "管理資訊系統": [
    "資訊系統基本概念與類型",
    "資訊系統與競爭策略：五力與價值鏈",
    "企業應用系統：ERP、CRM 與 SCM",
    "電子商務與數位經濟：長尾與網路外部性",
    "決策支援與商業智慧",
    "系統開發與專案管理",
    "資訊倫理、隱私與 IT 治理",
    "資訊系統投資效益與 ESG"
  ],
  "資訊管理導論與統計學": [
    "資訊系統基本概念與類型",
    "資訊系統與競爭策略：五力與價值鏈",
    "企業應用系統：ERP、CRM 與 SCM",
    "電子商務與數位經濟：長尾與網路外部性",
    "系統開發與專案管理",
    "資訊倫理與 IT 治理",
    "統計：描述統計與機率",
    "統計：機率分配與抽樣分配",
    "統計：估計與假設檢定",
    "統計：變異數分析與迴歸分析"
  ],
  "資訊科技與管理": [
    "計算機組織與作業系統",
    "資料結構與演算法",
    "資料庫：ER 模型、SQL 與正規化",
    "電腦網路與資訊安全",
    "資訊系統與競爭策略：五力與價值鏈",
    "企業應用系統：ERP、CRM 與 SCM",
    "電子商務與數位經濟",
    "決策支援與商業智慧",
    "系統開發與專案管理",
    "資訊倫理與 IT 治理"
  ],
  "資料結構": [
    "複雜度分析與遞迴",
    "陣列與鏈結串列",
    "堆疊與佇列",
    "樹與二元樹走訪",
    "二元搜尋樹與平衡樹（AVL、紅黑樹、B 樹）",
    "堆積與優先佇列",
    "圖形：表示法、走訪、最短路徑與最小生成樹",
    "排序演算法",
    "搜尋與雜湊"
  ],
  "英文(A)": [
    "單字與片語",
    "文法與句型",
    "閱讀測驗"
  ],
  "英文(B)": [
    "單字與片語",
    "文法與句型",
    "閱讀測驗"
  ],
  "英文": [
    "單字與片語",
    "文法與句型",
    "閱讀測驗"
  ]
};
