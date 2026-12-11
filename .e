# Server
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:5173

# PostgreSQL
DATABASE_URL=postgres://qr_user:qr_password@localhost:5432/qr_order_dev
TEST_DATABASE_URL=postgres://qr_user:qr_password@localhost:5432/qr_order_test

# Auth & Session (E6, N3)
SESSION_IDLE_HOURS=8
LOGIN_MAX_ATTEMPTS=5
LOGIN_LOCK_MINUTES=5
COOKIE_SECURE=false

# Seed default password (chỉ dùng cho môi trường dev/test)
SEED_DEFAULT_PASSWORD=Password@123

# AI Service (chỉ lưu ở server, không đưa vào frontend hay Git - N3)
AI_PROVIDER=openai
AI_API_KEY=
AI_MODEL=gpt-4o-mini
AI_TIMEOUT_MS=10000

# Rate limits (B4, F9)
ORDER_RATE_LIMIT_PER_MIN=5
AI_RATE_LIMIT_PER_24H=20
