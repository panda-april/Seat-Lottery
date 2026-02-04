// src/utils/random.ts
import type { Seat } from '../types';

/**
 * 核心抽奖逻辑
 * @param pool 所有座位列表
 * @param count 要抽取的数量
 * @returns 中奖的座位列表
 */
export function drawRandomSeats(pool: Seat[], count: number): Seat[] {
  // 1. 只筛选状态为 'available' (可抽) 的座位
  const availablePool = pool.filter(s => s.status === 'available');

  if (availablePool.length <= count) {
    // 如果剩余座位不足，就全部抽出
    return availablePool;
  }

  // 2. 简单的随机抽取逻辑
  // 这里使用一个副本，避免修改原数组
  const tempPool = [...availablePool];
  const winners: Seat[] = [];

  for (let i = 0; i < count; i++) {
    // 生成一个随机索引
    const randomIndex = Math.floor(Math.random() * tempPool.length);
    // 取出该座位，并从临时池子中移除（防止重复抽中）
    const winner = tempPool.splice(randomIndex, 1)[0];
    winners.push(winner);
  }

  return winners;
}