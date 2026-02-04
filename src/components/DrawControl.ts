// src/components/DrawControl.ts
import { store } from '../store';
import { drawRandomSeats } from '../utils/random';
import type { Seat } from '../types';

export class DrawControl {
  private container: HTMLElement;
  private inputCount: HTMLInputElement | null = null;
  private resultContainer: HTMLElement | null = null;
  private areaListContainer: HTMLElement | null = null;

  constructor(elementId: string) {
    const el = document.getElementById(elementId);
    if (!el) throw new Error(`找不到元素: ${elementId}`);
    this.container = el;

    // 1. 先画出静态骨架
    this.renderSkeleton();
    
    // 2. 缓存元素引用
    this.inputCount = this.container.querySelector('#draw-count');
    this.resultContainer = this.container.querySelector('#draw-result');
    this.areaListContainer = this.container.querySelector('#area-checkboxes');

    // 3. 订阅 Store：当分区增删改时，只更新复选框列表
    store.subscribe(() => this.updateAreaList());

    // 4. 初始化
    this.updateAreaList();
    this.bindEvents();
  }

  // 只画一次的外框骨架
  private renderSkeleton() {
    this.container.innerHTML = `
      <div class="control-panel" style="margin: 20px 0; padding: 20px; background: #fff; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); text-align: left;">
        <div style="margin-bottom: 15px; display: flex; align-items: center; gap: 20px;">
          <label><strong>抽取数量:</strong> 
            <input type="number" id="draw-count" value="1" min="1" style="width: 60px; padding: 5px; border: 1px solid #ccc; border-radius: 4px;">
          </label>
          
          <button id="start-btn" style="padding: 10px 25px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 1.1em;">
            开始抽奖
          </button>

          <button id="reset-btn" style="padding: 10px 15px; background: #eee; color: #666; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
            清空中奖记录
          </button>
        </div>
        
        <div style="padding-top: 10px; border-top: 1px dashed #eee;">
          <strong>限定抽奖区域:</strong>
          <div id="area-checkboxes" style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 15px;">
            <!-- 这里由 updateAreaList 动态填充 -->
          </div>
        </div>
      </div>

      <!-- 结果显示区 -->
      <div id="draw-result" style="margin-top: 15px;"></div>
    `;
  }

  // 当 Store 变化时，仅更新区域复选框
  private updateAreaList() {
    if (!this.areaListContainer) return;

    const areas = store.getAreas();
    
    // 记住当前哪些被勾选了，防止重绘时丢失勾选状态（可选优化，这里简单处理全选）
    this.areaListContainer.innerHTML = areas.map(area => `
      <label style="cursor: pointer; display: flex; align-items: center; gap: 5px; background: #f9f9f9; padding: 5px 10px; border-radius: 4px; border: 1px solid #eee;">
        <input type="checkbox" value="${area.id}" checked class="area-checkbox"> 
        <span style="width: 12px; height: 12px; background: ${area.color}; border-radius: 2px;"></span>
        ${area.name}
      </label>
    `).join('');
  }

  private bindEvents() {
    this.container.querySelector('#start-btn')?.addEventListener('click', () => this.handleDraw());
    
    this.container.querySelector('#reset-btn')?.addEventListener('click', () => {
      if (confirm('确定要重置所有中奖记录吗？')) {
        store.resetDraw();
        if (this.resultContainer) this.resultContainer.innerHTML = '';
      }
    });
  }

  private handleDraw() {
    const count = parseInt(this.inputCount?.value || '1');
    
    // 1. 获取选中的区域 ID
    const checkboxes = this.container.querySelectorAll('.area-checkbox:checked');
    const selectedAreaIds = Array.from(checkboxes).map((cb) => (cb as HTMLInputElement).value);

    if (selectedAreaIds.length === 0) {
      alert('请至少勾选一个抽奖区域！');
      return;
    }

    // 2. 筛选候选座位 (parentId 对应区域 ID)
    const allSeats = store.getSeats();
    const candidateSeats = allSeats.filter(s => selectedAreaIds.includes(s.parentId));

    // 3. 执行随机算法
    const winners = drawRandomSeats(candidateSeats, count);

    if (winners.length === 0) {
      alert('所选区域内已没有可抽取的座位！');
      return;
    }

    // 4. 更新 Store
    store.updateSeatStatus(winners.map(w => w.id), 'won');

    // 5. 显示中奖结果
    this.addResultToDisplay(winners);
  }

  // 改进显示：包含区域名称，并采用“追加”模式
  private addResultToDisplay(winners: Seat[]) {
    if (!this.resultContainer) return;

    const areas = store.getAreas();
    
    const winnerHtml = winners.map(w => {
      const area = areas.find(a => a.id === w.parentId);
      return `<span style="display: inline-block; background: #fffde7; border: 1px solid #ffd54f; padding: 5px 10px; margin: 5px; border-radius: 4px; font-size: 0.9em;">
        <strong style="color: ${area?.color}">${area?.name || '未知区'}</strong>: ${w.rowLabel}排${w.colIndex}座
      </span>`;
    }).join('');

    const roundDiv = document.createElement('div');
    roundDiv.style.marginBottom = '10px';
    roundDiv.style.padding = '10px';
    roundDiv.style.background = '#f1f8e9';
    roundDiv.style.borderRadius = '6px';
    roundDiv.style.borderLeft = '4px solid #4caf50';
    roundDiv.innerHTML = `<div style="font-size: 0.8em; color: #888; margin-bottom: 5px;">最新中奖名单：</div> ${winnerHtml}`;

    // 将最新的中奖结果插入到最前面
    this.resultContainer.insertBefore(roundDiv, this.resultContainer.firstChild);
  }
}