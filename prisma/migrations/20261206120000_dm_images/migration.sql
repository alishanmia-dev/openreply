-- AlterTable
ALTER TABLE "Automation" ADD COLUMN "dmImageUrls" TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE "Automation" ADD COLUMN "followUpImageUrls" TEXT[] NOT NULL DEFAULT '{}';

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MediaAsset_workspaceId_idx" ON "MediaAsset"("workspaceId");
