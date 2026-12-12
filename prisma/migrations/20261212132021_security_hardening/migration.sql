-- AlterTable
ALTER TABLE "moderation_queue" ADD COLUMN     "internalNotes" TEXT;

-- AlterTable
ALTER TABLE "wallpaper" ADD COLUMN     "hiddenByAdmin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "processingStartedAt" TIMESTAMP(3);
