import { AppError } from '../../utils/errors';
import {
  thongKeRepository,
  type StatisticsResult,
  type StatsGranularity,
} from './thong-ke.repository';

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDateStart(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new AppError(400, 'INVALID_DATE', 'Định dạng ngày phải là YYYY-MM-DD.');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new AppError(400, 'INVALID_DATE', 'Ngày không hợp lệ.');
  }
  return date;
}

export const thongKeService = {
  async getStatistics(input: {
    ky?: StatsGranularity;
    tu_ngay?: string;
    den_ngay?: string;
  }): Promise<StatisticsResult> {
    const ky: StatsGranularity = input.ky ?? 'ngay';
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let fromDate: Date;
    let toDateInclusive: Date;

    if (input.tu_ngay || input.den_ngay) {
      toDateInclusive = input.den_ngay ? parseLocalDateStart(input.den_ngay) : new Date(today);
      fromDate = input.tu_ngay
        ? parseLocalDateStart(input.tu_ngay)
        : new Date(toDateInclusive.getTime() - 6 * 24 * 60 * 60 * 1000);
    } else {
      toDateInclusive = new Date(today);
      if (ky === 'ngay') {
        fromDate = new Date(today);
        fromDate.setDate(fromDate.getDate() - 6); // 7 ngày gần nhất
      } else if (ky === 'tuan') {
        fromDate = new Date(today);
        fromDate.setDate(fromDate.getDate() - 55); // ~8 tuần gần nhất
      } else {
        fromDate = new Date(today.getFullYear(), today.getMonth() - 5, 1); // 6 tháng gần nhất
      }
    }

    if (fromDate > toDateInclusive) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
    }

    const toDateExclusive = new Date(toDateInclusive);
    toDateExclusive.setDate(toDateExclusive.getDate() + 1);

    const data = await thongKeRepository.getStatistics(ky, fromDate, toDateExclusive);

    return {
      ky,
      tu_ngay: toIsoDate(fromDate),
      den_ngay: toIsoDate(toDateInclusive),
      ...data,
    };
  },
};
