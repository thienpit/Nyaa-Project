export interface AffectionData {
  level: number;
  exp: number;
  maxExp: number;
  title: string;
  petCount: number;
  chatCount: number;
  minutesTogether: number;
}

export const LEVEL_THRESHOLDS = [
  { level: 1, maxExp: 100, title: "Người Lạ Thận Trọng" },
  { level: 2, maxExp: 300, title: "Bạn Mới Quen" },
  { level: 3, maxExp: 700, title: "Sen Thân Thiết" },
  { level: 4, maxExp: 1500, title: "BFF Trùm Sò" },
  { level: 5, maxExp: 3000, title: "Tri Kỷ Vũ Trụ Nyan~" },
];

export const DEFAULT_AFFECTION_DATA: AffectionData = {
  level: 1,
  exp: 0,
  maxExp: 100,
  title: "Người Lạ Thận Trọng",
  petCount: 0,
  chatCount: 0,
  minutesTogether: 0,
};
