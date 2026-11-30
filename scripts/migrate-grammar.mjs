import pg from "pg";
import "dotenv/config";
import fs from "fs";
import path from "path";

const { Client } = pg;

async function run() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  console.log("Connected to PostgreSQL database");

  try {
    await client.query("BEGIN");

    // 1. Drop old tables/relations that referenced old GrammarRule/GrammarSection
    console.log("Dropping old grammar relations...");
    await client.query(`DROP TABLE IF EXISTS "UserGrammarBookmark" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "UserGrammarProgress" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "_GrammarRulePrerequisites" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "_GrammarRuleRelated" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "GrammarRule" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "GrammarLesson" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "GrammarCategory" CASCADE;`);
    await client.query(`DROP TABLE IF EXISTS "GrammarSection" CASCADE;`);

    // 2. Create new GrammarCategory table
    console.log("Creating new GrammarCategory table...");
    await client.query(`
      CREATE TABLE "GrammarCategory" (
        "id" SERIAL NOT NULL,
        "slug" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "nameBn" TEXT NOT NULL,
        "color" TEXT NOT NULL DEFAULT '#F26419',
        "desc" TEXT NOT NULL DEFAULT '',
        "topics" TEXT NOT NULL DEFAULT '',
        "icon" TEXT NOT NULL DEFAULT '',
        "order" INTEGER NOT NULL DEFAULT 0,
        "isPublished" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "GrammarCategory_pkey" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX "GrammarCategory_slug_key" ON "GrammarCategory"("slug");
      CREATE INDEX "GrammarCategory_order_idx" ON "GrammarCategory"("order");
      CREATE INDEX "GrammarCategory_isPublished_idx" ON "GrammarCategory"("isPublished");
    `);

    // 3. Create new GrammarLesson table
    console.log("Creating new GrammarLesson table...");
    await client.query(`
      CREATE TABLE "GrammarLesson" (
        "id" SERIAL NOT NULL,
        "slug" TEXT NOT NULL,
        "categoryId" INTEGER NOT NULL,
        "title" TEXT NOT NULL,
        "titleBn" TEXT NOT NULL,
        "level" TEXT NOT NULL DEFAULT 'A1',
        "mins" INTEGER NOT NULL DEFAULT 4,
        "order" INTEGER NOT NULL DEFAULT 0,
        "isPublished" BOOLEAN NOT NULL DEFAULT true,
        "whenUse" JSONB NOT NULL DEFAULT '[]',
        "patterns" JSONB NOT NULL DEFAULT '[]',
        "speaking" JSONB NOT NULL DEFAULT '[]',
        "mistakes" JSONB NOT NULL DEFAULT '[]',
        "quiz" JSONB NOT NULL DEFAULT '[]',
        "addedByUserId" INTEGER,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "GrammarLesson_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "GrammarLesson_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "GrammarCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "GrammarLesson_addedByUserId_fkey" FOREIGN KEY ("addedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
      );
      CREATE UNIQUE INDEX "GrammarLesson_slug_key" ON "GrammarLesson"("slug");
      CREATE INDEX "GrammarLesson_categoryId_idx" ON "GrammarLesson"("categoryId");
      CREATE INDEX "GrammarLesson_level_idx" ON "GrammarLesson"("level");
      CREATE INDEX "GrammarLesson_order_idx" ON "GrammarLesson"("order");
      CREATE INDEX "GrammarLesson_isPublished_idx" ON "GrammarLesson"("isPublished");
    `);

    // 4. Create UserGrammarProgress table
    console.log("Creating UserGrammarProgress table...");
    await client.query(`
      CREATE TABLE "UserGrammarProgress" (
        "userId" INTEGER NOT NULL,
        "lessonId" INTEGER NOT NULL,
        "isCompleted" BOOLEAN NOT NULL DEFAULT false,
        "isVisited" BOOLEAN NOT NULL DEFAULT true,
        "completedAt" TIMESTAMP(3),
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "UserGrammarProgress_pkey" PRIMARY KEY ("userId", "lessonId"),
        CONSTRAINT "UserGrammarProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "UserGrammarProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "GrammarLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
      CREATE INDEX "UserGrammarProgress_userId_isCompleted_idx" ON "UserGrammarProgress"("userId", "isCompleted");
    `);

    // 5. Create UserGrammarBookmark table
    console.log("Creating UserGrammarBookmark table...");
    await client.query(`
      CREATE TABLE "UserGrammarBookmark" (
        "userId" INTEGER NOT NULL,
        "lessonId" INTEGER NOT NULL,
        "bookmarkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "UserGrammarBookmark_pkey" PRIMARY KEY ("userId", "lessonId"),
        CONSTRAINT "UserGrammarBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "UserGrammarBookmark_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "GrammarLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
      CREATE INDEX "UserGrammarBookmark_userId_bookmarkedAt_idx" ON "UserGrammarBookmark"("userId", "bookmarkedAt");
    `);

    // 6. Seed from src/data/grammar.json
    console.log("Seeding data from src/data/grammar.json...");
    const jsonPath = path.resolve(process.cwd(), "src/data/grammar.json");
    const rawData = fs.readFileSync(jsonPath, "utf-8");
    const data = JSON.parse(rawData);

    const catIdMap = new Map();

    for (let i = 0; i < data.categories.length; i++) {
      const cat = data.categories[i];
      const res = await client.query(
        `INSERT INTO "GrammarCategory" ("slug", "name", "nameBn", "color", "desc", "topics", "icon", "order", "isPublished")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
         RETURNING id`,
        [
          cat.id,
          cat.name,
          cat.bn,
          cat.color || "#F26419",
          cat.desc || "",
          cat.topics || "",
          cat.icon || "",
          i + 1,
        ]
      );
      catIdMap.set(cat.id, res.rows[0].id);
      console.log(`Inserted Category: ${cat.name} (id: ${res.rows[0].id})`);
    }

    for (let i = 0; i < data.lessons.length; i++) {
      const l = data.lessons[i];
      const dbCatId = catIdMap.get(l.cat);
      if (!dbCatId) {
        console.warn(`Category ${l.cat} not found for lesson ${l.id}`);
        continue;
      }
      await client.query(
        `INSERT INTO "GrammarLesson" (
          "slug", "categoryId", "title", "titleBn", "level", "mins", "order", "isPublished",
          "whenUse", "patterns", "speaking", "mistakes", "quiz"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8, $9, $10, $11, $12)`,
        [
          l.id,
          dbCatId,
          l.title,
          l.bn,
          l.level || "A1",
          l.mins || 4,
          i + 1,
          JSON.stringify(l.whenUse || []),
          JSON.stringify(l.patterns || []),
          JSON.stringify(l.speaking || []),
          JSON.stringify(l.mistakes || []),
          JSON.stringify(l.quiz || []),
        ]
      );
      console.log(`Inserted Lesson: ${l.title} (${l.id})`);
    }

    await client.query("COMMIT");
    console.log("Migration and seeding completed successfully!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Migration failed, rolled back:", err);
    throw err;
  } finally {
    await client.end();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
