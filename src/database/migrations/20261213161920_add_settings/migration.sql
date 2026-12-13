/*
  Warnings:

  - Added the required column `daySettings` to the `User` table without a default value. This is not possible if the table is not empty.
  - Added the required column `weekSettings` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "daySettings" BIGINT NOT NULL,
ADD COLUMN     "weekSettings" BIGINT NOT NULL;
