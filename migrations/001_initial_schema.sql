CREATE TYPE user_role AS ENUM ('ADMIN', 'PETUGAS');
CREATE TYPE quota_period AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');
CREATE TYPE transaction_status AS ENUM ('ACTIVE', 'VOIDED');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(30) NOT NULL,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'PETUGAS',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_username UNIQUE (username)
);

CREATE UNIQUE INDEX uq_users_username_lower ON users (LOWER(username));

CREATE TABLE citizens (
    nik CHAR(16) PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_citizens_nik_digits CHECK (nik ~ '^[0-9]{16}$')
);

CREATE INDEX idx_citizens_full_name ON citizens (LOWER(full_name));

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    max_quota INTEGER NOT NULL,
    period_type quota_period NOT NULL DEFAULT 'WEEKLY',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_products_max_quota CHECK (max_quota >= 1 AND max_quota <= 1000)
);

CREATE UNIQUE INDEX uq_products_name_lower ON products (LOWER(name));

CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_code VARCHAR(25) NOT NULL,
    citizen_nik CHAR(16) NOT NULL REFERENCES citizens(nik) ON DELETE RESTRICT,
    status transaction_status NOT NULL DEFAULT 'ACTIVE',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    voided_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    voided_at TIMESTAMPTZ,
    void_reason VARCHAR(255),
    CONSTRAINT uq_transactions_code UNIQUE (transaction_code),
    CONSTRAINT chk_void_consistency CHECK (
        (status = 'ACTIVE' AND voided_by IS NULL AND voided_at IS NULL AND void_reason IS NULL)
        OR
        (status = 'VOIDED' AND voided_by IS NOT NULL AND voided_at IS NOT NULL AND void_reason IS NOT NULL)
    )
);

CREATE INDEX idx_transactions_nik_status_created ON transactions (citizen_nik, status, created_at DESC);
CREATE INDEX idx_transactions_created_at ON transactions (created_at DESC);
CREATE INDEX idx_transactions_created_by ON transactions (created_by, created_at DESC);

CREATE TABLE transaction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL,
    product_name_snapshot VARCHAR(100) NOT NULL,
    unit_snapshot VARCHAR(30) NOT NULL,
    CONSTRAINT chk_transaction_items_qty CHECK (quantity >= 1),
    CONSTRAINT uq_transaction_product UNIQUE (transaction_id, product_id)
);

CREATE INDEX idx_transaction_items_product ON transaction_items (product_id);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(30) NOT NULL,
    entity_id VARCHAR(50) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);

CREATE TABLE login_rate_limits (
    rate_key TEXT PRIMARY KEY,
    failed_count INTEGER NOT NULL DEFAULT 0,
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    locked_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
