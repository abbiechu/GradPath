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
