-- AlterTable
ALTER TABLE "session" ADD COLUMN     "browserName" TEXT,
ADD COLUMN     "browserVersion" TEXT,
ADD COLUMN     "deviceArch" TEXT,
ADD COLUMN     "deviceType" TEXT,
ADD COLUMN     "isVpnOrProxy" BOOLEAN,
ADD COLUMN     "osName" TEXT,
ADD COLUMN     "osVersion" TEXT;
