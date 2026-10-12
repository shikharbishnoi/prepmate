-- AlterTable
ALTER TABLE "Skill" ADD COLUMN     "icon" TEXT,
ADD COLUMN     "level" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastAccessedTopicId" INTEGER,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3),
ADD COLUMN     "longestStreak" INTEGER NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_lastAccessedTopicId_fkey" FOREIGN KEY ("lastAccessedTopicId") REFERENCES "Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;
