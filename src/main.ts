// src/main.ts
import './style.css';
import { SeatGrid } from './components/SeatGrid';
import { AreaEditor } from './components/AreaEditor';
import { DrawControl } from './components/DrawControl';

document.addEventListener('DOMContentLoaded', () => {
  console.log('App initializing...');

  try {
    // 1. 启动座位展示区
    new SeatGrid('seat-grid-container');

    // 2. 启动配置编辑器 (对应 index.html 里的 id="config-container")
    new AreaEditor('config-container');

    // 3. 启动抽奖控制器 (对应 index.html 里的 id="draw-control-container")
    // 注意：DrawControl 需要稍后我们也检查一下是否兼容新 Store，但暂时先挂载上去
    new DrawControl('draw-control-container');
    
  } catch (error) {
    console.error("初始化失败:", error);
  }
});