// src/components/AreaEditor.ts
import { store } from '../store';
import type { Area } from '../types';
import Sortable from 'sortablejs';

export class AreaEditor {
  private container: HTMLElement;
  private expandedAreaId: string | null = null;
  private isInternalUpdate = false;
  private sortables: Sortable[] = [];

  constructor(elementId: string) {
    this.container = document.getElementById(elementId)!;
    store.subscribe(() => {
      if (!this.isInternalUpdate) this.render();
    });
    this.render();
  }

  render() {
    // 清理旧实例
    this.sortables.forEach(s => s.destroy());
    this.sortables = [];

    const areas = store.getAreas();
    const layoutRows = store.getLayoutRows();
    const config = store.getGlobalConfig();

    // 1. 渲染布局行 (Sidebar Rows)
    const rowsHtml = layoutRows.map((row, index) => {
      // 渲染行内的分区卡片
      const itemsHtml = row.items.map(item => {
        const area = areas.find(a => a.id === item.areaId);
        if (!area) return '';

        const isExpanded = this.expandedAreaId === area.id;

        return `
                <div class="area-item-wrapper" data-area-id="${area.id}" data-width="${item.widthRatio}" style="background: #fff; border: 1px solid #ddd; margin-bottom: 5px; border-radius: 4px;">
                    <div class="area-editor-item" style="border:none; margin:0;">
                        <!-- 头部 -->
                        <div class="area-header" style="border-left: 5px solid ${area.color}; padding: 8px; display: flex; align-items: center; gap: 5px;">
                            <span class="drag-handle" style="cursor: grab; color: #999; font-size: 1.2em;">☰</span>
                            
                            <input type="color" class="area-color-input" data-area-id="${area.id}" value="${area.color}" style="width:20px; height:20px; border:none; padding:0;">
                            <input type="text" class="area-name-input" data-area-id="${area.id}" value="${area.name}" style="flex:1; width: 50px; border:1px solid #eee; padding:2px;">
                            
                            <div style="display:flex; flex-direction:column; align-items:center; margin-left:5px;">
                                <label style="font-size:8px; color:#888; line-height:1;">占比</label>
                                <input type="number" class="area-width-input" data-area-id="${area.id}" value="${item.widthRatio}" min="1" max="10" style="width:30px; text-align:center; border:1px solid #ccc; font-size:10px;">
                            </div>
                            
                            <span class="toggle-icon" data-area-id="${area.id}" style="cursor:pointer; padding:5px; font-size: 10px;">${isExpanded ? '▼' : '▶'}</span>
                        </div>
                        <!-- 详情 -->
                        ${isExpanded ? this.renderDetails(area) : ''}
                    </div>
                </div>`;
      }).join('');

      return `
            <div class="sidebar-row" style="margin-bottom: 15px;">
                <div class="sidebar-row-header" style="display:flex; justify-content:space-between; font-size:0.8em; color:#666; margin-bottom:5px;">
                    <span>第 ${index + 1} 行</span>
                    ${row.items.length === 0 ? `<button class="delete-row-btn" data-row-id="${row.id}" style="font-size:10px; padding:1px 5px; background:#fee; border:1px solid #fcc;">删除空行</button>` : ''}
                </div>
                <!-- 拖拽容器 -->
                <div class="sortable-list" data-row-id="${row.id}" style="min-height: 40px; background: #f4f6f8; padding: 5px; border-radius: 4px; border: 1px dashed #cbd5e0;">
                    ${itemsHtml}
                </div>
            </div>`;
    }).join('');

    this.container.innerHTML = `
            <div class="global-config" style="background: #edf2f7; padding: 10px; border-radius: 8px; margin-bottom: 15px; font-size: 0.9em;">
                <h3 style="margin-top: 0; font-size: 1em;">全局设置</h3>
                <div style="display:flex; gap:10px;">
                    <label>间距: <input type="number" class="config-gap" value="${config.gap}" style="width: 40px;">px</label>
                    <label>大小: <input type="number" class="config-size" value="${config.seatSize}" style="width: 40px;">px</label>
                </div>
            </div>

            <div id="sidebar-rows-container">${rowsHtml}</div>
            
            <div style="margin-top:15px; display:flex; gap:10px;">
                <button id="add-area-btn" style="flex:1; background:#ebf8ff; color:#2b6cb0; border:1px solid #bee3f8;">+ 分区</button>
                <button id="add-row-btn" style="flex:1; background:#f0fff4; color:#2f855a; border:1px solid #c6f6d5;">+ 布局行</button>
            </div>
        `;

    this.initSortable();
    this.bindEvents();
  }

  private initSortable() {
    const lists = this.container.querySelectorAll('.sortable-list');
    lists.forEach(list => {
      const sortable = new Sortable(list as HTMLElement, {
        group: 'shared-layout', // 允许跨行
        handle: '.drag-handle', // 只能拖把手
        animation: 150,
        onEnd: () => this.syncLayoutFromDOM()
      });
      this.sortables.push(sortable);
    });
  }

  private syncLayoutFromDOM() {
    this.isInternalUpdate = true;
    const newLayout: any[] = [];
    const rowDivs = this.container.querySelectorAll('.sortable-list');

    rowDivs.forEach(rowDiv => {
      const rowId = (rowDiv as HTMLElement).dataset.rowId!;
      const itemDivs = rowDiv.querySelectorAll('.area-item-wrapper');
      const items = Array.from(itemDivs).map(div => ({
        areaId: (div as HTMLElement).dataset.areaId!,
        // 此时保持 DOM 上的宽度数据，或者去 Store 查旧值
        widthRatio: parseFloat((div as HTMLElement).dataset.width || '1')
      }));
      newLayout.push({ id: rowId, items });
    });

    store.updateLayout(newLayout);
    this.isInternalUpdate = false;
  }

  // renderDetails 保持你原来的逻辑
  private renderDetails(area: Area) {
    const rowsHtml = area.layout.rows.map((row, index) => `
            <div class="row-edit-item">
                <input type="text" class="row-label-input" data-area-id="${area.id}" data-row-index="${index}" value="${row.rowLabel}" style="width: 40px;" title="排标">
                <input type="number" class="row-count-input" data-area-id="${area.id}" data-row-index="${index}" value="${row.seatCount}" style="width: 60px;" title="座位数">
                <button class="remove-row-btn" data-area-id="${area.id}" data-row-index="${index}">×</button>
            </div>
        `).join('');

    return `
            <div class="area-details">
                <div style="font-size: 0.8em; color: #666; margin-bottom: 8px;">排布局设置:</div>
                ${rowsHtml}
                <button class="add-row-btn" data-area-id="${area.id}" style="font-size: 0.8em; margin-top: 5px;">+ 增加一排</button>
                <div style="margin-top: 15px; display: flex; gap: 5px;">
                    <button class="copy-btn" data-area-id="${area.id}" style="flex: 1;">复制分区</button>
                    <button class="delete-btn" data-area-id="${area.id}" style="flex: 1; background: #fee;">删除分区</button>
                </div>
            </div>`;
  }

  bindEvents() {
    // 事件委托
    this.container.onclick = (e) => {
      const target = e.target as HTMLElement;
      // 处理 Add Row / Add Area
      if (target.id === 'add-row-btn') store.addLayoutRow();
      if (target.id === 'add-area-btn') store.addArea('新分区');
      if (target.classList.contains('delete-row-btn')) store.deleteLayoutRow(target.dataset.rowId!);

      // Toggle
      if (target.classList.contains('toggle-icon')) {
        const areaId = target.dataset.areaId;
        this.expandedAreaId = this.expandedAreaId === areaId ? null : (areaId || null);
        this.render();
      }

      // 处理删除、复制、加排、删排 (逻辑和你之前一样)
      const areaId = target.dataset.areaId || (target.closest('[data-area-id]') as HTMLElement)?.dataset.areaId;
      if (areaId) {
        if (target.classList.contains('delete-btn')) store.deleteArea(areaId);
        if (target.classList.contains('copy-btn')) store.copyArea(areaId);
        if (target.classList.contains('add-row-btn')) {
          const area = store.getAreas().find(a => a.id === areaId);
          if (area) store.updateAreaLayout(areaId, { rows: [...area.layout.rows, { rowLabel: 'N', seatCount: 10 }] });
        }
        if (target.classList.contains('remove-row-btn')) {
          const idx = parseInt(target.dataset.rowIndex!);
          const area = store.getAreas().find(a => a.id === areaId);
          if (area) store.updateAreaLayout(areaId, { rows: area.layout.rows.filter((_, i) => i !== idx) });
        }
      }
    };

    this.container.oninput = (e) => {
      const target = e.target as HTMLInputElement;
      // 全局配置
      if (target.classList.contains('config-gap')) store.updateGlobalConfig({ gap: parseInt(target.value) || 0 });
      if (target.classList.contains('config-size')) store.updateGlobalConfig({ seatSize: parseInt(target.value) || 10 });

      // 宽度比例
      if (target.classList.contains('area-width-input')) {
        store.updateAreaWidth(target.dataset.areaId!, parseFloat(target.value));
      }
      // 颜色
      if (target.classList.contains('area-color-input')) {
        this.isInternalUpdate = true;
        store.updateAreaColor(target.dataset.areaId!, target.value);
        (target.closest('.area-header') as HTMLElement).style.borderLeftColor = target.value;
        this.isInternalUpdate = false;
      }
    };

    this.container.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      // 名称和其他输入框失焦保存... (参考你之前的代码)
      if (target.classList.contains('area-name-input')) store.updateAreaName(target.dataset.areaId!, target.value);
      if (target.classList.contains('row-label-input') || target.classList.contains('row-count-input')) {
        // ... 同之前 ...
        const areaId = target.dataset.areaId!;
        const idx = parseInt(target.dataset.rowIndex!);
        const area = store.getAreas().find(a => a.id === areaId);
        if (area) {
          const rows = [...area.layout.rows];
          if (target.classList.contains('row-label-input')) rows[idx].rowLabel = target.value;
          if (target.classList.contains('row-count-input')) rows[idx].seatCount = parseInt(target.value) || 0;
          store.updateAreaLayout(areaId, { rows });
        }
      }
    }
  }
}