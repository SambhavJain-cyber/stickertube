
USE stickertubeDB1;
GO



CREATE TABLE Users (
    user_id         UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    email           VARCHAR(255)        NOT NULL,
    password_hash   VARCHAR(255)        NOT NULL,
    display_name    VARCHAR(100)        NOT NULL,
    country         VARCHAR(2)          NOT NULL,
    account_status  VARCHAR(30)         NOT NULL DEFAULT 'pending_verification'
                        CHECK (account_status IN ('pending_verification','active','suspended','banned')),
    email_verified_at DATETIME2         NULL,
    last_login_at   DATETIME2           NULL,
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    updated_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    deleted_at      DATETIME2           NULL,
    CONSTRAINT UQ_Users_Email UNIQUE (email)
);
CREATE INDEX IX_Users_Country        ON Users (country);
CREATE INDEX IX_Users_AccountStatus  ON Users (account_status);
CREATE INDEX IX_Users_CreatedAt      ON Users (created_at);
CREATE INDEX IX_Users_DeletedAt      ON Users (deleted_at);
GO

CREATE TABLE Channels (
    channel_id          UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id             UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    handle              VARCHAR(50)         NOT NULL,
    channel_name        VARCHAR(100)        NOT NULL,
    bio                 NVARCHAR(MAX)       NULL,
    banner_url          NVARCHAR(MAX)       NULL,
    is_verified         BIT                 NOT NULL DEFAULT 0,
    is_monetized        BIT                 NOT NULL DEFAULT 0,
    channel_status      VARCHAR(30)         NOT NULL DEFAULT 'pending_review'
                            CHECK (channel_status IN ('pending_review','active','suspended','deleted')),
    subscribers_count   BIGINT              NOT NULL DEFAULT 0,  -- denorm, updated by background job
    total_views         BIGINT              NOT NULL DEFAULT 0,  -- denorm
    total_downloads     BIGINT              NOT NULL DEFAULT 0,  -- denorm
    total_shares        BIGINT              NOT NULL DEFAULT 0,  -- denorm (v4)
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    deleted_at          DATETIME2           NULL,
    CONSTRAINT UQ_Channels_Handle UNIQUE (handle)
);
CREATE INDEX IX_Channels_UserId        ON Channels (user_id);
CREATE INDEX IX_Channels_Status        ON Channels (channel_status);
CREATE INDEX IX_Channels_Subscribers   ON Channels (subscribers_count);
CREATE INDEX IX_Channels_CreatedAt     ON Channels (created_at);
CREATE INDEX IX_Channels_DeletedAt     ON Channels (deleted_at);
GO



CREATE TABLE Channel_Categories (
    category_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    name            VARCHAR(100)        NOT NULL,
    slug            VARCHAR(100)        NOT NULL,
    sort_order      INT                 NOT NULL DEFAULT 0,
    description     NVARCHAR(MAX)       NULL,
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_ChannelCategories_Name UNIQUE (name),
    CONSTRAINT UQ_ChannelCategories_Slug UNIQUE (slug)
);
GO

CREATE TABLE Assets (
    asset_id            UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    channel_id          UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    category_id         UNIQUEIDENTIFIER    NOT NULL REFERENCES Channel_Categories(category_id),
    title               VARCHAR(200)        NOT NULL,
    file_url            NVARCHAR(MAX)       NOT NULL,
    thumbnail_url       NVARCHAR(MAX)       NOT NULL,
    format              VARCHAR(10)         NOT NULL
                            CHECK (format IN ('gif','webp','apng','mp4')),
    status              VARCHAR(20)         NOT NULL DEFAULT 'processing'
                            CHECK (status IN ('processing','draft','pending_review','published','rejected','flagged','archived')),
    processing_error    NVARCHAR(MAX)       NULL,  -- v4 NEW
    width_px            INT                 NOT NULL,
    height_px           INT                 NOT NULL,
    duration_ms         INT                 NULL,
    file_size_bytes     BIGINT              NOT NULL,
    views_count         BIGINT              NOT NULL DEFAULT 0,  -- denorm
    likes_count         INT                 NOT NULL DEFAULT 0,  -- denorm
    downloads_count     INT                 NOT NULL DEFAULT 0,  -- denorm
    saves_count         INT                 NOT NULL DEFAULT 0,  -- denorm
    shares_count        INT                 NOT NULL DEFAULT 0,  -- denorm (v4: from SHARES table)
    trending_score      FLOAT               NOT NULL DEFAULT 0,
    published_at        DATETIME2           NULL,
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    deleted_at          DATETIME2           NULL
);
CREATE INDEX IX_Assets_ChannelId      ON Assets (channel_id);
CREATE INDEX IX_Assets_CategoryId     ON Assets (category_id);
CREATE INDEX IX_Assets_Status         ON Assets (status);
CREATE INDEX IX_Assets_Format         ON Assets (format);
CREATE INDEX IX_Assets_ViewsCount     ON Assets (views_count);
CREATE INDEX IX_Assets_LikesCount     ON Assets (likes_count);
CREATE INDEX IX_Assets_DownloadsCount ON Assets (downloads_count);
CREATE INDEX IX_Assets_TrendingScore  ON Assets (trending_score);
CREATE INDEX IX_Assets_PublishedAt    ON Assets (published_at);
CREATE INDEX IX_Assets_CreatedAt      ON Assets (created_at);
GO

CREATE TABLE Tags (
    tag_id          UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    tag_name        VARCHAR(100)        NOT NULL,
    usage_count     BIGINT              NOT NULL DEFAULT 0,  -- denorm
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Tags_Name UNIQUE (tag_name)
);
CREATE INDEX IX_Tags_UsageCount ON Tags (usage_count);
CREATE INDEX IX_Tags_CreatedAt  ON Tags (created_at);
GO

CREATE TABLE Asset_Tags (
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    tag_id      UNIQUEIDENTIFIER    NOT NULL REFERENCES Tags(tag_id),
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT PK_Asset_Tags PRIMARY KEY (asset_id, tag_id)
);
GO

CREATE TABLE Channel_Category_Map (
    channel_id  UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    category_id UNIQUEIDENTIFIER    NOT NULL REFERENCES Channel_Categories(category_id),
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT PK_Channel_Category_Map PRIMARY KEY (channel_id, category_id)
);
GO



CREATE TABLE Likes (
    like_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id     UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Likes_UserAsset UNIQUE (user_id, asset_id)
);
CREATE INDEX IX_Likes_UserId    ON Likes (user_id);
CREATE INDEX IX_Likes_AssetId   ON Likes (asset_id);
CREATE INDEX IX_Likes_CreatedAt ON Likes (created_at);
GO

CREATE TABLE Saves (
    save_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id     UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Saves_UserAsset UNIQUE (user_id, asset_id)
);
CREATE INDEX IX_Saves_UserId  ON Saves (user_id);
CREATE INDEX IX_Saves_AssetId ON Saves (asset_id);
GO

CREATE TABLE Views (
    view_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    user_id     UNIQUEIDENTIFIER    NULL REFERENCES Users(user_id),  -- NULL = anonymous
    ip_hash     VARCHAR(64)         NOT NULL,
    country     VARCHAR(2)          NOT NULL,
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE()
);
CREATE INDEX IX_Views_AssetId   ON Views (asset_id);
CREATE INDEX IX_Views_UserId    ON Views (user_id);
CREATE INDEX IX_Views_Country   ON Views (country);
CREATE INDEX IX_Views_CreatedAt ON Views (created_at);
GO

CREATE TABLE Downloads (
    download_id UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    user_id     UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),  -- always authenticated
    country     VARCHAR(2)          NOT NULL,
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE()
);
CREATE INDEX IX_Downloads_AssetId   ON Downloads (asset_id);
CREATE INDEX IX_Downloads_UserId    ON Downloads (user_id);
CREATE INDEX IX_Downloads_Country   ON Downloads (country);
CREATE INDEX IX_Downloads_CreatedAt ON Downloads (created_at);
GO

CREATE TABLE Shares (
    share_id            UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    asset_id            UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    user_id             UNIQUEIDENTIFIER    NULL REFERENCES Users(user_id),  -- NULL = anonymous copy-link
    platform            VARCHAR(20)         NOT NULL
                            CHECK (platform IN ('whatsapp','telegram','instagram','copy_link','other')),
    country             VARCHAR(2)          NOT NULL,
    credited_to_earning BIT                 NOT NULL DEFAULT 0,  -- idempotency guard
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE()
);
CREATE INDEX IX_Shares_AssetId            ON Shares (asset_id);
CREATE INDEX IX_Shares_UserId             ON Shares (user_id);
CREATE INDEX IX_Shares_Platform           ON Shares (platform);
CREATE INDEX IX_Shares_Country            ON Shares (country);
CREATE INDEX IX_Shares_CreditedToEarning  ON Shares (credited_to_earning);
CREATE INDEX IX_Shares_CreatedAt          ON Shares (created_at);
GO

CREATE TABLE Channel_Follows (
    follow_id           UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    follower_user_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    channel_id          UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_ChannelFollows_UserChannel UNIQUE (follower_user_id, channel_id)
);
CREATE INDEX IX_ChannelFollows_FollowerId ON Channel_Follows (follower_user_id);
CREATE INDEX IX_ChannelFollows_ChannelId  ON Channel_Follows (channel_id);
CREATE INDEX IX_ChannelFollows_CreatedAt  ON Channel_Follows (created_at);
GO



CREATE TABLE Wallets (
    wallet_id       UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id         UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    balance_paise   BIGINT              NOT NULL DEFAULT 0,  -- BIGINT, never FLOAT for money
    currency        VARCHAR(3)          NOT NULL DEFAULT 'INR',
    updated_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Wallets_UserId UNIQUE (user_id)
);
GO

CREATE TABLE Transactions (
    transaction_id      UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id             UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    type                VARCHAR(20)         NOT NULL
                            CHECK (type IN ('earning','withdrawal','purchase','refund')),
    amount_paise        BIGINT              NOT NULL,
    platform_fee_paise  BIGINT              NOT NULL DEFAULT 0,
    source_view_id      UNIQUEIDENTIFIER    NULL REFERENCES Views(view_id),
    source_download_id  UNIQUEIDENTIFIER    NULL REFERENCES Downloads(download_id),
    source_share_id     UNIQUEIDENTIFIER    NULL REFERENCES Shares(share_id),
    source_purchase_id  UNIQUEIDENTIFIER    NULL,  -- FK to Purchases added below via ALTER (circular dep)
    status              VARCHAR(20)         NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending','completed','failed','reversed')),
    gateway_ref_id      VARCHAR(255)        NULL,
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE()

);
CREATE INDEX IX_Transactions_UserId    ON Transactions (user_id);
CREATE INDEX IX_Transactions_Type      ON Transactions (type);
CREATE INDEX IX_Transactions_Status    ON Transactions (status);
CREATE INDEX IX_Transactions_CreatedAt ON Transactions (created_at);
GO

CREATE TABLE Payouts (
    payout_id               UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id                 UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    amount_paise            BIGINT              NOT NULL,
    method_type             VARCHAR(20)         NOT NULL
                                CHECK (method_type IN ('upi','bank_transfer')),
    account_ref_encrypted   NVARCHAR(MAX)       NOT NULL,  -- AES-256 encrypted, never plaintext
    status                  VARCHAR(20)         NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending','approved','processing','completed','failed')),
    processed_at            DATETIME2           NULL,
    created_at              DATETIME2           NOT NULL DEFAULT GETUTCDATE()
);
CREATE INDEX IX_Payouts_UserId    ON Payouts (user_id);
CREATE INDEX IX_Payouts_Status    ON Payouts (status);
CREATE INDEX IX_Payouts_CreatedAt ON Payouts (created_at);
GO

CREATE TABLE Packs (
    pack_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    channel_id  UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    pack_type   VARCHAR(10)         NOT NULL
                    CHECK (pack_type IN ('free','premium')),
    title       VARCHAR(200)        NOT NULL,
    description NVARCHAR(MAX)       NULL,
    price_paise BIGINT              NOT NULL DEFAULT 0,
    cover_url   NVARCHAR(MAX)       NULL,
    status      VARCHAR(20)         NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','published','archived')),
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    updated_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    -- Check: free packs must have price = 0
    CONSTRAINT CHK_Packs_FreePrice CHECK (pack_type != 'free' OR price_paise = 0)
);
CREATE INDEX IX_Packs_ChannelId ON Packs (channel_id);
CREATE INDEX IX_Packs_PackType  ON Packs (pack_type);
CREATE INDEX IX_Packs_Status    ON Packs (status);
GO

CREATE TABLE Pack_Assets (
    pack_id     UNIQUEIDENTIFIER    NOT NULL REFERENCES Packs(pack_id),
    asset_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Assets(asset_id),
    sort_order  INT                 NOT NULL DEFAULT 0,
    created_at  DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT PK_Pack_Assets PRIMARY KEY (pack_id, asset_id)
);
GO

CREATE TABLE Purchases (
    purchase_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    user_id         UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    transaction_id  UNIQUEIDENTIFIER    NOT NULL REFERENCES Transactions(transaction_id),
    pack_id         UNIQUEIDENTIFIER    NOT NULL REFERENCES Packs(pack_id),
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Purchases_Transaction UNIQUE (transaction_id),
    CONSTRAINT UQ_Purchases_UserPack    UNIQUE (user_id, pack_id)
);
CREATE INDEX IX_Purchases_UserId    ON Purchases (user_id);
CREATE INDEX IX_Purchases_PackId    ON Purchases (pack_id);
CREATE INDEX IX_Purchases_CreatedAt ON Purchases (created_at);
GO

-- Now add the FK from Transactions.source_purchase_id → Purchases
ALTER TABLE Transactions
    ADD CONSTRAINT FK_Transactions_SourcePurchase
    FOREIGN KEY (source_purchase_id) REFERENCES Purchases(purchase_id);
GO



CREATE TABLE Monetisation_Applications (
    application_id      UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    channel_id          UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    applied_by_user_id  UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    status              VARCHAR(20)         NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending','under_review','approved','rejected')),
    shares_at_apply     BIGINT              NOT NULL,
    followers_at_apply  BIGINT              NOT NULL,
    reviewed_by         UNIQUEIDENTIFIER    NULL REFERENCES Users(user_id),
    review_notes        NVARCHAR(MAX)       NULL,
    approval_granted_at DATETIME2           NULL,  -- CRITICAL: earnings gate
    applied_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    reviewed_at         DATETIME2           NULL,
    CONSTRAINT UQ_MonetisationApp_Channel UNIQUE (channel_id)
);
CREATE INDEX IX_MonetisationApp_Status             ON Monetisation_Applications (status);
CREATE INDEX IX_MonetisationApp_AppliedAt          ON Monetisation_Applications (applied_at);
CREATE INDEX IX_MonetisationApp_ApprovalGrantedAt  ON Monetisation_Applications (approval_granted_at);
GO

CREATE TABLE Notifications (
    notification_id     UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    recipient_user_id   UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    actor_user_id       UNIQUEIDENTIFIER    NULL REFERENCES Users(user_id),
    type                VARCHAR(20)         NOT NULL
                            CHECK (type IN ('like','follow','earning','admin_alert')),
    entity_type         VARCHAR(20)         NOT NULL
                            CHECK (entity_type IN ('asset','channel','transaction')),
    entity_id           UNIQUEIDENTIFIER    NOT NULL,  -- no FK — polymorphic deep-link only
    is_read             BIT                 NOT NULL DEFAULT 0,
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE()
);
CREATE INDEX IX_Notifications_RecipientUserId   ON Notifications (recipient_user_id);
CREATE INDEX IX_Notifications_Type              ON Notifications (type);
CREATE INDEX IX_Notifications_IsRead            ON Notifications (is_read);
CREATE INDEX IX_Notifications_CreatedAt         ON Notifications (created_at);
-- Composite index for unread badge count query
CREATE INDEX IX_Notifications_RecipientIsRead   ON Notifications (recipient_user_id, is_read);
GO

CREATE TABLE Reports (
    report_id           UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    reporter_user_id    UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    reviewed_by         UNIQUEIDENTIFIER    NULL REFERENCES Users(user_id),
    target_type         VARCHAR(20)         NOT NULL
                            CHECK (target_type IN ('asset','channel','user')),
    target_id           UNIQUEIDENTIFIER    NOT NULL,  -- polymorphic, no FK
    reason              VARCHAR(30)         NOT NULL
                            CHECK (reason IN ('nsfw','spam','copyright','harassment','misinformation')),
    description         NVARCHAR(MAX)       NULL,
    status              VARCHAR(20)         NOT NULL DEFAULT 'open'
                            CHECK (status IN ('open','reviewing','resolved','dismissed')),
    reviewed_at         DATETIME2           NULL,
    created_at          DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Reports_ReporterTarget UNIQUE (reporter_user_id, target_type, target_id)
);
CREATE INDEX IX_Reports_ReporterUserId  ON Reports (reporter_user_id);
CREATE INDEX IX_Reports_TargetType      ON Reports (target_type);
CREATE INDEX IX_Reports_Status          ON Reports (status);
CREATE INDEX IX_Reports_CreatedAt       ON Reports (created_at);
GO

CREATE TABLE Blocked_Users (
    blocker_user_id UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),  -- must be admin (app layer)
    blocked_user_id UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    reason          NVARCHAR(MAX)       NULL,  -- v4 NEW
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT PK_Blocked_Users PRIMARY KEY (blocker_user_id, blocked_user_id)
);
GO

CREATE TABLE Audit_Logs (
    log_id          UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    admin_user_id   UNIQUEIDENTIFIER    NOT NULL REFERENCES Users(user_id),
    action_type     VARCHAR(100)        NOT NULL,
    target_type     VARCHAR(50)         NOT NULL,
    target_id       UNIQUEIDENTIFIER    NOT NULL,
    metadata        NVARCHAR(MAX)       NOT NULL DEFAULT '{}',  -- JSON stored as NVARCHAR (SQL Server equivalent of JSONB)
    created_at      DATETIME2           NOT NULL DEFAULT GETUTCDATE()
    -- No updated_at — audit logs are IMMUTABLE, append-only
);
CREATE INDEX IX_AuditLogs_AdminUserId  ON Audit_Logs (admin_user_id);
CREATE INDEX IX_AuditLogs_ActionType   ON Audit_Logs (action_type);
CREATE INDEX IX_AuditLogs_CreatedAt    ON Audit_Logs (created_at);
GO

CREATE TABLE Creator_Analytics (
    analytics_id    UNIQUEIDENTIFIER    NOT NULL DEFAULT NEWID() PRIMARY KEY,
    channel_id      UNIQUEIDENTIFIER    NOT NULL REFERENCES Channels(channel_id),
    snapshot_date   DATE                NOT NULL,
    views           BIGINT              NOT NULL DEFAULT 0,
    downloads       BIGINT              NOT NULL DEFAULT 0,
    likes           INT                 NOT NULL DEFAULT 0,
    shares          INT                 NOT NULL DEFAULT 0,
    new_followers   INT                 NOT NULL DEFAULT 0,
    earnings_paise  BIGINT              NOT NULL DEFAULT 0,  -- BIGINT, never FLOAT for money
    CONSTRAINT UQ_CreatorAnalytics_ChannelDate UNIQUE (channel_id, snapshot_date)
);
CREATE INDEX IX_CreatorAnalytics_ChannelId    ON Creator_Analytics (channel_id);
CREATE INDEX IX_CreatorAnalytics_SnapshotDate ON Creator_Analytics (snapshot_date);
GO



CREATE OR ALTER TRIGGER TR_Users_UpdatedAt
ON Users AFTER UPDATE AS
BEGIN
    UPDATE Users SET updated_at = GETUTCDATE()
    WHERE user_id IN (SELECT user_id FROM inserted);
END;
GO

CREATE OR ALTER TRIGGER TR_Channels_UpdatedAt
ON Channels AFTER UPDATE AS
BEGIN
    UPDATE Channels SET updated_at = GETUTCDATE()
    WHERE channel_id IN (SELECT channel_id FROM inserted);
END;
GO

CREATE OR ALTER TRIGGER TR_Assets_UpdatedAt
ON Assets AFTER UPDATE AS
BEGIN
    UPDATE Assets SET updated_at = GETUTCDATE()
    WHERE asset_id IN (SELECT asset_id FROM inserted);
END;
GO

CREATE OR ALTER TRIGGER TR_Transactions_UpdatedAt
ON Transactions AFTER UPDATE AS
BEGIN
    UPDATE Transactions SET updated_at = GETUTCDATE()
    WHERE transaction_id IN (SELECT transaction_id FROM inserted);
END;
GO

CREATE OR ALTER TRIGGER TR_Packs_UpdatedAt
ON Packs AFTER UPDATE AS
BEGIN
    UPDATE Packs SET updated_at = GETUTCDATE()
    WHERE pack_id IN (SELECT pack_id FROM inserted);
END;
GO



INSERT INTO Channel_Categories (category_id, name, slug, sort_order) VALUES
    (NEWID(), 'Memes',      'memes',      1),
    (NEWID(), 'Reactions',  'reactions',  2),
    (NEWID(), 'Gaming',     'gaming',     3),
    (NEWID(), 'Anime',      'anime',      4),
    (NEWID(), 'Sports',     'sports',     5),
    (NEWID(), 'Festivals',  'festivals',  6),
    (NEWID(), 'Bollywood',  'bollywood',  7),
    (NEWID(), 'Animals',    'animals',    8),
    (NEWID(), 'Other',      'other',      99);
GO



SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;
GO

