-- Tạo thêm database riêng cho kiểm thử tự động (Vitest + Supertest)
SELECT 'CREATE DATABASE qr_order_test OWNER qr_user'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'qr_order_test')\gexec
