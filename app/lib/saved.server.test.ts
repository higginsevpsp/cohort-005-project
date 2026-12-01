import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";
import { fakeNotifications } from "./notifications.fake.server";
import { approveRefundRequest, raiseRefundRequest } from "./refunds.server";
import {
  getBookmark,
  getBookmarksForUser,
  getNote,
  getNotesForUser,
  saveNote,
  toggleBookmark,
} from "./saved.server";

const EARLIER = new Date("2026-10-05T12:00:00.000Z");
const NOW = new Date("2026-10-06T12:00:00.000Z");
const LATER = new Date("2026-10-07T12:00:00.000Z");

let db: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;
let lessonIds: number[];

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  const module = db
    .insert(schema.modules)
    .values({ courseId: base.course.id, title: "Basics", position: 1 })
    .returning()
    .get();
  lessonIds = [1, 2].map(
    (position) =>
      db
        .insert(schema.lessons)
        .values({ moduleId: module.id, title: `Lesson ${position}`, position })
        .returning()
        .get().id
  );
});

afterEach(() => {
  db.$client.close();
});

describe("bookmarks", () => {
  it("toggles a lesson on and off without accumulating duplicate bookmarks", () => {
    expect(getBookmark(db, base.user.id, lessonIds[0])).toBeUndefined();
    for (let cycle = 0; cycle < 3; cycle++) {
      expect(toggleBookmark(db, base.user.id, lessonIds[0], NOW)).toBe(true);
      expect(getBookmark(db, base.user.id, lessonIds[0])).toBeDefined();
      expect(getBookmarksForUser(db, base.user.id)).toHaveLength(1);
      expect(toggleBookmark(db, base.user.id, lessonIds[0], NOW)).toBe(false);
      expect(getBookmark(db, base.user.id, lessonIds[0])).toBeUndefined();
      expect(getBookmarksForUser(db, base.user.id)).toEqual([]);
    }
  });
});

describe("notes", () => {
  it("creates trimmed plain text and replaces it while preserving creation time", () => {
    expect(getNote(db, base.user.id, lessonIds[0])).toBeUndefined();
    saveNote(
      db,
      base.user.id,
      lessonIds[0],
      "  # Heading\n*literal* text  ",
      EARLIER
    );
    expect(getNote(db, base.user.id, lessonIds[0])).toMatchObject({
      body: "# Heading\n*literal* text",
      createdAt: EARLIER.toISOString(),
      updatedAt: EARLIER.toISOString(),
    });

    saveNote(db, base.user.id, lessonIds[0], "  Revised\nsecond line  ", NOW);
    expect(getNote(db, base.user.id, lessonIds[0])).toMatchObject({
      body: "Revised\nsecond line",
      createdAt: EARLIER.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    expect(getNotesForUser(db, base.user.id)).toHaveLength(1);
  });

  it("accepts exactly 2,000 trimmed characters and rejects longer text without losing the saved note", () => {
    const body = "a".repeat(2000);
    saveNote(db, base.user.id, lessonIds[0], `  ${body}  `, EARLIER);
    expect(getNote(db, base.user.id, lessonIds[0])?.body).toBe(body);

    expect(() =>
      saveNote(db, base.user.id, lessonIds[0], "b".repeat(2001), NOW)
    ).toThrow("2,000 characters or fewer");
    expect(getNote(db, base.user.id, lessonIds[0])).toMatchObject({
      body,
      updatedAt: EARLIER.toISOString(),
    });
    expect(() =>
      saveNote(db, base.user.id, lessonIds[1], "b".repeat(2001), NOW)
    ).toThrow("2,000 characters or fewer");
    expect(getNote(db, base.user.id, lessonIds[1])).toBeUndefined();
  });

  it("clears only the owner's note when saving whitespace", () => {
    saveNote(db, base.user.id, lessonIds[0], "My note", NOW);
    saveNote(
      db,
      base.instructor.id,
      lessonIds[0],
      "Another person's note",
      NOW
    );
    saveNote(db, base.user.id, lessonIds[1], "Another lesson", NOW);

    saveNote(db, base.user.id, lessonIds[0], " \n\t ", LATER);

    expect(getNote(db, base.user.id, lessonIds[0])).toBeUndefined();
    expect(getNote(db, base.instructor.id, lessonIds[0])?.body).toBe(
      "Another person's note"
    );
    expect(getNote(db, base.user.id, lessonIds[1])?.body).toBe(
      "Another lesson"
    );
  });
});

describe("Saved lists", () => {
  it("shows only the owner's rows with lesson and course metadata, in newest activity order", () => {
    toggleBookmark(db, base.user.id, lessonIds[0], EARLIER);
    toggleBookmark(db, base.user.id, lessonIds[1], NOW);
    saveNote(db, base.user.id, lessonIds[0], "First draft", EARLIER);
    saveNote(db, base.user.id, lessonIds[1], "Second lesson", NOW);
    saveNote(db, base.user.id, lessonIds[0], "Latest revision", LATER);
    toggleBookmark(db, base.instructor.id, lessonIds[0], LATER);
    saveNote(
      db,
      base.instructor.id,
      lessonIds[1],
      "Private to someone else",
      LATER
    );

    const metadata = {
      moduleTitle: "Basics",
      courseTitle: base.course.title,
      courseSlug: base.course.slug,
    };
    expect(getBookmarksForUser(db, base.user.id)).toMatchObject([
      {
        lessonId: lessonIds[1],
        lessonTitle: "Lesson 2",
        createdAt: NOW.toISOString(),
        ...metadata,
      },
      {
        lessonId: lessonIds[0],
        lessonTitle: "Lesson 1",
        createdAt: EARLIER.toISOString(),
        ...metadata,
      },
    ]);
    expect(getNotesForUser(db, base.user.id)).toMatchObject([
      {
        lessonId: lessonIds[0],
        lessonTitle: "Lesson 1",
        body: "Latest revision",
        updatedAt: LATER.toISOString(),
        ...metadata,
      },
      {
        lessonId: lessonIds[1],
        lessonTitle: "Lesson 2",
        body: "Second lesson",
        updatedAt: NOW.toISOString(),
        ...metadata,
      },
    ]);
    expect(getBookmarksForUser(db, base.instructor.id)).toHaveLength(1);
    expect(getNotesForUser(db, base.instructor.id)).toMatchObject([
      { body: "Private to someone else" },
    ]);
  });

  it("keeps bookmarks and notes after an approved refund removes enrollment", async () => {
    const admin = db
      .insert(schema.users)
      .values({
        name: "Admin",
        email: "admin@example.com",
        role: schema.UserRole.Admin,
      })
      .returning()
      .get();
    const purchase = db
      .insert(schema.purchases)
      .values({
        userId: base.user.id,
        courseId: base.course.id,
        amountPaid: 7900,
        createdAt: EARLIER.toISOString(),
      })
      .returning()
      .get();
    db.insert(schema.enrollments)
      .values({
        userId: base.user.id,
        courseId: base.course.id,
      })
      .run();
    toggleBookmark(db, base.user.id, lessonIds[0], EARLIER);
    saveNote(
      db,
      base.user.id,
      lessonIds[0],
      "Keep this for my return",
      EARLIER
    );
    const bookmarksBefore = getBookmarksForUser(db, base.user.id);
    const notesBefore = getNotesForUser(db, base.user.id);
    const notifications = fakeNotifications();
    const request = await raiseRefundRequest(
      db,
      purchase.id,
      base.user.id,
      "Not what I expected",
      NOW,
      notifications
    );
    if (!request.ok) throw new Error(request.error);

    const approval = await approveRefundRequest(
      db,
      request.refundRequestId,
      admin.id,
      null,
      NOW,
      notifications
    );

    expect(approval.ok).toBe(true);
    expect(
      db
        .select()
        .from(schema.enrollments)
        .where(eq(schema.enrollments.userId, base.user.id))
        .all()
    ).toEqual([]);
    expect(getBookmarksForUser(db, base.user.id)).toEqual(bookmarksBefore);
    expect(getNotesForUser(db, base.user.id)).toEqual(notesBefore);
  });
});
