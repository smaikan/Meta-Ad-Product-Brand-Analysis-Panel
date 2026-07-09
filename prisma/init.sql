-- SQLite tablolarını Prisma şemasına uygun şekilde ilk kurulumda oluşturuyorum.
CREATE TABLE IF NOT EXISTS "SavedAd" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "libraryAdId" TEXT NOT NULL,
    "pageId" TEXT,
    "pageName" TEXT,
    "creativeBody" TEXT,
    "creativeTitle" TEXT,
    "creativeDescription" TEXT,
    "creativeCaption" TEXT,
    "snapshotUrl" TEXT,
    "publisherPlatformsJson" TEXT,
    "matchedCategoriesJson" TEXT,
    "country" TEXT,
    "searchKeyword" TEXT,
    "deliveryStartTime" DATETIME,
    "deliveryStopTime" DATETIME,
    "activeDurationDays" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT 0,
    "rating" INTEGER,
    "note" TEXT,
    "tagsJson" TEXT,
    "rawJson" TEXT,
    "thumbnailPath" TEXT,
    "previewCapturedAt" DATETIME,
    "previewStatus" TEXT,
    "previewError" TEXT,
    "previewHtml" TEXT,
    "previewText" TEXT,
    "previewMediaJson" TEXT,
    "previewImageUrl" TEXT,
    "previewVideoUrl" TEXT,
    "previewPosterUrl" TEXT,
    "savedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "AdCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "parentCategory" TEXT,
    "includeKeywordsJson" TEXT NOT NULL,
    "excludeKeywordsJson" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "BrandWatchItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "brandName" TEXT NOT NULL,
    "pageIdsJson" TEXT NOT NULL,
    "countriesJson" TEXT,
    "categoriesJson" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "SavedSearch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "selectedCategoriesJson" TEXT,
    "countriesJson" TEXT,
    "languagesJson" TEXT,
    "platformsJson" TEXT,
    "includeWordsJson" TEXT,
    "excludeWordsJson" TEXT,
    "adType" TEXT NOT NULL DEFAULT 'ALL',
    "mediaType" TEXT NOT NULL DEFAULT 'ALL',
    "activeStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "dateMin" DATETIME,
    "dateMax" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "AppSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "SavedAd_libraryAdId_key" ON "SavedAd"("libraryAdId");
CREATE INDEX IF NOT EXISTS "SavedAd_pageName_idx" ON "SavedAd"("pageName");
CREATE INDEX IF NOT EXISTS "SavedAd_country_idx" ON "SavedAd"("country");
CREATE INDEX IF NOT EXISTS "SavedAd_savedAt_idx" ON "SavedAd"("savedAt");
CREATE UNIQUE INDEX IF NOT EXISTS "AdCategory_name_key" ON "AdCategory"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "AppSetting_key_key" ON "AppSetting"("key");
