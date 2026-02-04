// src/types.ts
export type SeatStatus = 'available' | 'won' | 'excluded';

export interface Seat {
  id: string;        // 全局唯一ID，例如 "area-uuid-A-1"
  parentId: string;  // 所属区域的ID
  rowLabel: string;  // 在其区域内的排号，例如 "A"
  colIndex: number;  // 在其区域内的座号，例如 1
  status: SeatStatus;
}

export interface Area {
  id: string;       // 唯一ID (UUID)
  name: string;     // 例如 "VIP区"
  color: string;    // 显示颜色
  layout: {         // 区域内的布局配置
    rows: Array<{
      rowLabel: string;
      seatCount: number;
    }>;
  };
}

export interface LayoutItem {
  areaId: string;
  widthRatio: number; // 视觉宽度比例 (比如 1 代表占 1 份，2 代表占 2 份)
}

export interface LayoutRow {
  id: string; // 行 ID
  items: LayoutItem[]; // 这一行里有哪些分区，按顺序排列
}