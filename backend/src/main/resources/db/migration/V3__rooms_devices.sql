CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    home_id UUID REFERENCES homes(id),
    name TEXT NOT NULL,
    size_sqft DOUBLE PRECISION,
    has_ac BOOLEAN DEFAULT false,
    floor INT DEFAULT 0,
    sun_exposure TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    home_id UUID REFERENCES homes(id),
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    brand TEXT,
    control_method TEXT,
    power_watts INT,
    safety_locked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
