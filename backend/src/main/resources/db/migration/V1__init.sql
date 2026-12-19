CREATE TABLE homes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    city TEXT,
    solar_kw DOUBLE PRECISION DEFAULT 0,
    ac_count INT DEFAULT 1,
    home_size_sqft DOUBLE PRECISION DEFAULT 1500,
    peak_rate DOUBLE PRECISION DEFAULT 46.85,
    off_peak_rate DOUBLE PRECISION DEFAULT 34.53,
    export_rate DOUBLE PRECISION DEFAULT 8.13,
    calibration_factor DOUBLE PRECISION DEFAULT 1.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE bill_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    home_id UUID REFERENCES homes(id),
    predicted_rs DOUBLE PRECISION NOT NULL,
    actual_rs DOUBLE PRECISION NOT NULL,
    accuracy_percent DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
