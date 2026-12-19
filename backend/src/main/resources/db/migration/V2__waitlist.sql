CREATE TABLE waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    plan TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
