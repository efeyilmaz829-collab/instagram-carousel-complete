import { describe, it, expect, beforeEach } from "vitest";
import { appRouter } from "../routers";
import { getDb } from "../db";
import { feedbacks, promptHistory, carousels } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Feedback Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(async () => {
    // Create a caller without authentication context (public procedures)
    caller = appRouter.createCaller({
      req: {} as any,
      res: {} as any,
      user: null,
    });
  });

  it("should submit feedback successfully", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // Create a test carousel first
    const [carousel] = await db.insert(carousels).values({
      subject: "Test Carousel",
      topic: "business",
      slides: ["https://example.com/slide1.png"],
      status: "generated",
    });

    const carouselId = carousel.insertId;

    // Submit feedback
    const result = await caller.feedback.submit({
      carouselId,
      rating: 4,
      comment: "Good carousel but could be better",
      storytellingIssues: "Transition between slides 1-2 is abrupt",
      copywritingIssues: "First slide could be more catchy",
      keywordIssues: "Some keywords are not relevant",
      suggestions: "Use more action verbs",
    });

    expect(result.success).toBe(true);
    expect(result.feedbackId).toBeDefined();

    // Verify feedback was saved
    const savedFeedback = await db
      .select()
      .from(feedbacks)
      .where(eq(feedbacks.carouselId, carouselId));

    expect(savedFeedback.length).toBeGreaterThan(0);
    expect(savedFeedback[0].rating).toBe(4);
    expect(savedFeedback[0].comment).toBe("Good carousel but could be better");
  });

  it("should retrieve feedbacks by carousel ID", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // Create a test carousel
    const [carousel] = await db.insert(carousels).values({
      subject: "Test Carousel 2",
      topic: "ecommerce",
      slides: ["https://example.com/slide1.png"],
      status: "generated",
    });

    const carouselId = carousel.insertId;

    // Submit multiple feedbacks
    await caller.feedback.submit({
      carouselId,
      rating: 3,
      comment: "Average quality",
    });

    await caller.feedback.submit({
      carouselId,
      rating: 5,
      comment: "Excellent!",
    });

    // Retrieve feedbacks
    const feedbackList = await caller.feedback.getByCarousel({ carouselId });

    expect(feedbackList.length).toBe(2);
  });

  it("should return stats correctly", async () => {
    const stats = await caller.feedback.getStats();

    expect(stats).toBeDefined();
    expect(stats.totalFeedbacks).toBeGreaterThanOrEqual(0);
    expect(stats.totalCarousels).toBeGreaterThanOrEqual(0);
  });

  it("should retrieve prompt history", async () => {
    const history = await caller.feedback.getPromptHistory();

    expect(Array.isArray(history)).toBe(true);
  });

  it("should get active prompt", async () => {
    const activePrompt = await caller.feedback.getActivePrompt();

    // Can be null if no prompt is active yet
    if (activePrompt) {
      expect(activePrompt.isActive).toBe("yes");
    }
  });
});
