CREATE TABLE IF NOT EXISTS plugin_tencent_cos_settings (
    id smallint PRIMARY KEY CHECK (id = 1),
    enabled boolean NOT NULL DEFAULT FALSE,
    active_default boolean NOT NULL DEFAULT FALSE,
    endpoint varchar(512) NOT NULL DEFAULT '',
    region varchar(64) NOT NULL DEFAULT 'ap-guangzhou',
    bucket varchar(128) NOT NULL DEFAULT '',
    key_prefix varchar(128) NOT NULL DEFAULT 'lumira',
    path_style_access boolean NOT NULL DEFAULT FALSE,
    version bigint NOT NULL DEFAULT 1,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
