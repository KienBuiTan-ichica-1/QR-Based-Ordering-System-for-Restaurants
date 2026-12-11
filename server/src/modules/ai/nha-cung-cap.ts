import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import type { NhaCungCapAI } from './ai.types';
import { taoNhaCungCapClaude } from './nha-cung-cap.claude';
import { taoNhaCungCapGia } from './nha-cung-cap.gia';

/**
 * Chọn nhà cung cấp AI theo AI_PROVIDER trong .env:
 *   gia    → AI giả (mặc định; không cần key, không tốn tiền)
 *   claude → Claude thật (cần AI_API_KEY hoặc ANTHROPIC_API_KEY ở server)
 * Giá trị khác → ghi cảnh báo và dùng AI giả, để server vẫn chạy được.
 */
export function chonNhaCungCap(): NhaCungCapAI {
  const ten = env.AI_PROVIDER.trim().toLowerCase();
  if (ten === 'claude') return taoNhaCungCapClaude({ model: env.AI_MODEL, apiKey: env.AI_API_KEY });
  if (ten !== 'gia') {
    logger.warn({ AI_PROVIDER: env.AI_PROVIDER }, 'AI_PROVIDER chưa hỗ trợ, dùng AI giả');
  }
  return taoNhaCungCapGia({ cheDo: env.AI_GIA_CHE_DO });
}
