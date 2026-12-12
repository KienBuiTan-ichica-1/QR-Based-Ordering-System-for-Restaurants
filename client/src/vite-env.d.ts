/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Phần khách (Người B): 'false' = gọi server thật; bỏ trống = dùng dữ liệu giả (mock). */
  readonly VITE_DUNG_MOCK?: string;
}
