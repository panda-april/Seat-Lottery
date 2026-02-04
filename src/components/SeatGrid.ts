// src/components/SeatGrid.ts
import { store } from '../store';
import type { Area, Seat } from '../types';
import Sortable from 'sortablejs';

export class SeatGrid {
    private container: HTMLElement;
    private sortables: Sortable[] = [];
    private isInternalUpdate = false; // 防止拖拽时的循环更新

    constructor(elementId: string) {
        const el = document.getElementById(elementId);
        if (!el) throw new Error(`找不到元素: ${elementId}`);
        this.container = el;

        store.subscribe(() => {
            if (!this.isInternalUpdate) this.render();
        });
        this.render();
    }

    render() {
        // 1. 清理旧的拖拽实例
        this.sortables.forEach(s => s.destroy());
        this.sortables = [];

        const areas = store.getAreas();
        const allSeats = store.getSeats();
        const layoutRows = store.getLayoutRows(); // 获取布局行数据
        const config = store.getGlobalConfig();

        this.container.innerHTML = '';

        // 2. 整体布局容器改为 Flex (垂直排列每一行)
        this.container.style.display = 'flex';
        this.container.style.flexDirection = 'column';
        this.container.style.gap = `${config.gap}px`; // 行间距
        this.container.style.padding = '20px';
        this.container.style.width = '100%';

        if (layoutRows.length === 0) {
            this.container.innerHTML = '<div style="color:#999;">请先在左侧添加分区和布局行</div>';
            return;
        }

        // 3. 遍历布局行
        layoutRows.forEach(row => {
            // 创建行容器
            const rowEl = document.createElement('div');
            rowEl.className = 'canvas-row';
            rowEl.dataset.rowId = row.id;

            // 行样式
            rowEl.style.display = 'flex';
            rowEl.style.gap = `${config.gap}px`; // 分区水平间距
            rowEl.style.minHeight = '120px'; // 保证空行有高度，方便拖入
            rowEl.style.padding = '10px';
            // 只有空行才显示虚线框，美观一点
            rowEl.style.border = row.items.length === 0 ? '2px dashed #e0e0e0' : '2px solid transparent';
            rowEl.style.borderRadius = '8px';
            rowEl.style.transition = 'background 0.2s, border 0.2s';

            // 4. 遍历该行内的分区项
            row.items.forEach(item => {
                const area = areas.find(a => a.id === item.areaId);
                if (!area) return;

                // 创建分区容器
                const areaEl = document.createElement('div');
                areaEl.className = 'area-display-box';
                areaEl.dataset.areaId = area.id;

                // 【核心】视觉空间控制：flex-grow 使用 widthRatio
                // flex: flex-grow flex-shrink flex-basis
                areaEl.style.flex = `${item.widthRatio} 1 0`;

                // 样式复用你之前的逻辑
                areaEl.style.border = `2px solid ${area.color}`;
                areaEl.style.borderRadius = '12px';
                areaEl.style.padding = '15px';
                areaEl.style.background = '#fff';
                areaEl.style.boxShadow = '0 4px 6px rgba(0,0,0,0.05)';
                areaEl.style.cursor = 'move'; // 提示可拖拽

                // 标题
                const title = document.createElement('h3');
                title.innerText = area.name;
                title.style.margin = '0 0 15px 0';
                title.style.color = area.color;
                title.style.textAlign = 'center';
                title.style.pointerEvents = 'none'; // 防止文字选区干扰拖拽
                areaEl.appendChild(title);

                // 渲染该分区内的座位 (调用辅助方法)
                this.renderSeatsInArea(area, areaEl, allSeats, config.seatSize);

                rowEl.appendChild(areaEl);
            });

            this.container.appendChild(rowEl);
        });

        // 5. 初始化拖拽
        this.initSortable();
    }

    /**
     * 辅助方法：渲染特定区域内的座位
     * (逻辑主要来自你原来的代码，做了微调以适配参数)
     */
    private renderSeatsInArea(area: Area, container: HTMLElement, allSeats: Seat[], size: number) {
        area.layout.rows.forEach(rowConfig => {
            const rowDiv = document.createElement('div');
            rowDiv.style.display = 'flex';
            rowDiv.style.gap = '6px';
            rowDiv.style.marginBottom = '6px';
            rowDiv.style.alignItems = 'center';
            rowDiv.style.justifyContent = 'center'; // 让座位居中

            // 行标签
            const label = document.createElement('div');
            label.innerText = `${rowConfig.rowLabel}排`;
            label.style.width = '40px';
            label.style.fontSize = '12px';
            label.style.color = '#666';
            rowDiv.appendChild(label);

            // 渲染该行的座位
            for (let i = 1; i <= rowConfig.seatCount; i++) {
                const seatId = `${area.id}-${rowConfig.rowLabel}-${i}`;
                const seatData = allSeats.find(s => s.id === seatId);
                const status = seatData?.status || 'available';

                const seatDiv = document.createElement('div');
                seatDiv.innerText = i.toString();

                // 样式逻辑
                seatDiv.style.width = `${size}px`;
                seatDiv.style.height = `${size}px`;
                seatDiv.style.borderRadius = '4px';
                seatDiv.style.display = 'flex';
                seatDiv.style.alignItems = 'center';
                seatDiv.style.justifyContent = 'center';
                seatDiv.style.fontSize = `${size / 2.5}px`;
                seatDiv.style.transition = 'all 0.2s';
                seatDiv.style.fontWeight = 'bold';

                if (status === 'won') {
                    // 中奖样式
                    seatDiv.style.backgroundColor = '#555';
                    seatDiv.style.color = '#fff';
                    seatDiv.style.boxShadow = 'inset 0 0 5px rgba(0,0,0,0.5)';
                    seatDiv.style.transform = 'scale(1.1)';
                    seatDiv.innerText = '★';
                } else {
                    // 常规样式
                    seatDiv.style.backgroundColor = area.color;
                    seatDiv.style.color = this.getContrastYIQ(area.color);
                    seatDiv.style.border = `1px solid rgba(0,0,0,0.1)`;
                }

                rowDiv.appendChild(seatDiv);
            }
            container.appendChild(rowDiv);
        });
    }

    private initSortable() {
        const rows = this.container.querySelectorAll('.canvas-row');
        rows.forEach(row => {
            const sortable = new Sortable(row as HTMLElement, {
                group: 'shared-layout', // 【关键】必须和 AreaEditor 里的 group 名字一致
                animation: 150,
                ghostClass: 'sortable-ghost', // 拖拽时的占位符样式
                onEnd: () => {
                    this.syncLayoutFromDOM();
                }
            });
            this.sortables.push(sortable);
        });
    }

    // 画布拖拽后，反向同步给 Store
    private syncLayoutFromDOM() {
        this.isInternalUpdate = true;
        const newLayout: any[] = [];
        const rowDivs = this.container.querySelectorAll('.canvas-row');

        // 获取旧布局以便保留 widthRatio（因为DOM拖拽后 widthRatio 属性本身还在，但为了保险我们查一下）
        const oldRows = store.getLayoutRows();

        rowDivs.forEach(rowDiv => {
            const rowId = (rowDiv as HTMLElement).dataset.rowId!;
            const areaDivs = rowDiv.querySelectorAll('.area-display-box');
            const items: any[] = [];

            areaDivs.forEach(div => {
                const areaId = (div as HTMLElement).dataset.areaId!;

                // 查找该分区之前的 widthRatio
                let widthRatio = 1;
                for (const r of oldRows) {
                    const found = r.items.find(i => i.areaId === areaId);
                    if (found) {
                        widthRatio = found.widthRatio;
                        break;
                    }
                }

                items.push({ areaId, widthRatio });
            });
            newLayout.push({ id: rowId, items });
        });

        store.updateLayout(newLayout); // 触发 Store 更新，进而更新左侧 AreaEditor
        this.isInternalUpdate = false;
    }

    private getContrastYIQ(hexcolor: string) {
        hexcolor = hexcolor.replace("#", "");
        if (hexcolor.length === 3) hexcolor = hexcolor.split('').map(c => c + c).join('');
        const r = parseInt(hexcolor.substring(0, 2), 16);
        const g = parseInt(hexcolor.substring(2, 4), 16);
        const b = parseInt(hexcolor.substring(4, 6), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return (yiq >= 128) ? 'black' : 'white';
    }
}