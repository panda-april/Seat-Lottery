// src/store.ts
import { v4 as uuidv4 } from 'uuid';
// 【修改】引入 SeatStatus
import type { Seat, Area, SeatStatus, LayoutRow } from './types';

export interface GlobalConfig {
    gap: number;      // 分区间的间距
    seatSize: number; // 座位的大小
}

class Store {
    private areas: Area[] = [];
    private seats: Seat[] = [];
    private listeners: (() => void)[] = [];
    private globalConfig: GlobalConfig = {
        gap: 30,
        seatSize: 28
    };
    private layoutRows: LayoutRow[] = [];

    constructor() {
        this.layoutRows = [{ id: uuidv4(), items: [] }];
        this.addArea('默认分区');
    }

    getGlobalConfig() { return this.globalConfig; }

    updateGlobalConfig(config: Partial<GlobalConfig>) {
        this.globalConfig = { ...this.globalConfig, ...config };
        this.notify();
    }

    // --- 区域管理 (核心) ---
    getAreas() { return this.areas; }

    addArea(name: string) {
        const newArea: Area = {
            id: uuidv4(),
            name,
            color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
            layout: {
                rows: [
                    { rowLabel: 'A', seatCount: 5 },
                    { rowLabel: 'B', seatCount: 5 }
                ]
            }
        };
        this.areas.push(newArea);

        if (this.layoutRows.length === 0) this.addLayoutRow();
        this.layoutRows[0].items.push({ areaId: newArea.id, widthRatio: 1 });

        this.recalculateSeats();
    }

    getLayoutRows() { return this.layoutRows; }

    deleteLayoutRow(rowId: string) {
        // 只有空行才能删，或者把里面的东西移到别的地方（这里简单处理：只有空行可删）
        const row = this.layoutRows.find(r => r.id === rowId);
        if (row && row.items.length === 0) {
            this.layoutRows = this.layoutRows.filter(r => r.id !== rowId);
            this.notify();
        }
    }

    updateLayout(newLayout: LayoutRow[]) {
        this.layoutRows = newLayout;
        this.notify();
    }

    addLayoutRow() {
        this.layoutRows.push({ id: uuidv4(), items: [] });
        this.notify();
    }

    updateAreaWidth(areaId: string, widthRatio: number) {
        this.layoutRows.forEach(row => {
            row.items.forEach(item => {
                if (item.areaId === areaId) item.widthRatio = widthRatio;
            });
        });
        this.notify();
    }

    deleteArea(areaId: string) {
        this.areas = this.areas.filter(a => a.id !== areaId);
        this.layoutRows.forEach(row => {
            row.items = row.items.filter(item => item.areaId !== areaId);
        });
        this.recalculateSeats();
    }

    updateAreaName(areaId: string, newName: string) {
        this.areas = this.areas.map(a => a.id === areaId ? { ...a, name: newName } : a);
        this.notify();
    }

    updateAreaLayout(areaId: string, newLayout: Area['layout']) {
        this.areas = this.areas.map(a => a.id === areaId ? { ...a, layout: newLayout } : a);
        this.recalculateSeats();
    }

    updateAreaColor(areaId: string, newColor: string) {
        this.areas = this.areas.map(a =>
            a.id === areaId ? { ...a, color: newColor } : a
        );
        // 颜色变化需要立即通知 UI 刷新，因为颜色不涉及文本输入失焦问题
        this.notify();
    }

    copyArea(areaId: string) {
        const original = this.areas.find(a => a.id === areaId);
        if (!original) return;
        const newArea: Area = {
            ...original,
            id: uuidv4(),
            name: `${original.name} (副本)`,
        };
        this.areas.push(newArea);
        this.recalculateSeats();
    }

    // --- 座位计算与获取 ---
    private recalculateSeats() {
        // 【修改】保留旧座位的状态
        const oldSeatsStatus = new Map<string, SeatStatus>();
        this.seats.forEach(seat => {
            oldSeatsStatus.set(seat.id, seat.status);
        });

        const newSeats: Seat[] = [];
        this.areas.forEach(area => {
            area.layout.rows.forEach(({ rowLabel, seatCount }) => {
                for (let i = 1; i <= seatCount; i++) {
                    const seatId = `${area.id}-${rowLabel}-${i}`;
                    newSeats.push({
                        id: seatId,
                        parentId: area.id,
                        rowLabel,
                        colIndex: i,
                        // 如果旧座位存在，则继承其状态，否则为 'available'
                        status: oldSeatsStatus.get(seatId) || 'available'
                    });
                }
            });
        });

        this.seats = newSeats;
        this.notify();
    }

    getSeats() { return this.seats; }

    // --- 抽奖核心逻辑 ---

    /**
     * 【新增】更新座位状态
     * @param seatIds 要更新状态的座位ID数组
     * @param status 新的状态
     */
    updateSeatStatus(seatIds: string[], status: SeatStatus) {
        this.seats = this.seats.map(seat => {
            if (seatIds.includes(seat.id)) {
                return { ...seat, status };
            }
            return seat;
        });
        this.notify();
    }

    /**
     * 【修改】重置抽奖
     * 将所有座位的状态重置为 'available'
     */
    resetDraw() {
        this.seats = this.seats.map(s => ({ ...s, status: 'available' }));
        this.notify();
    }

    // --- 订阅模式 ---
    subscribe(listener: () => void) {
        this.listeners.push(listener);
    }

    private notify() {
        this.listeners.forEach(l => l());
    }
}

export const store = new Store();