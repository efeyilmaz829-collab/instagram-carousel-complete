import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { feedbacks, promptHistory, carousels } from "../../drizzle/schema";
import { eq, desc, sql } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";

/**
 * Router pour gérer les feedbacks et l'apprentissage continu
 */
export const feedbackRouter = router({
  /**
   * Soumettre un feedback sur un carrousel
   */
  submit: publicProcedure
    .input(
      z.object({
        carouselId: z.number(),
        rating: z.number().min(1).max(5),
        comment: z.string().optional(),
        storytellingIssues: z.string().optional(),
        copywritingIssues: z.string().optional(),
        keywordIssues: z.string().optional(),
        suggestions: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      // Insérer le feedback
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const [feedback] = await db.insert(feedbacks).values(input);

      console.log("[Feedback] New feedback submitted:", {
        carouselId: input.carouselId,
        rating: input.rating,
      });

      // Analyser les feedbacks pour décider si on doit améliorer le prompt
      await analyzeAndImprovePrompt();

      return { success: true, feedbackId: feedback.insertId };
    }),

  /**
   * Récupérer tous les feedbacks pour un carrousel
   */
  getByCarousel: publicProcedure
    .input(z.object({ carouselId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return await db
        .select()
        .from(feedbacks)
        .where(eq(feedbacks.carouselId, input.carouselId))
        .orderBy(desc(feedbacks.createdAt));
    }),

  /**
   * Récupérer les statistiques globales des feedbacks
   */
  getStats: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { totalFeedbacks: 0, avgRating: 0, totalCarousels: 0 };
    const result = await db
      .select({
        totalFeedbacks: sql<number>`COUNT(*)`,
        avgRating: sql<number>`AVG(${feedbacks.rating})`,
        totalCarousels: sql<number>`(SELECT COUNT(*) FROM ${carousels})`,
      })
      .from(feedbacks);

    return result[0] || { totalFeedbacks: 0, avgRating: 0, totalCarousels: 0 };
  }),

  /**
   * Récupérer l'historique des versions du prompt
   */
  getPromptHistory: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return await db
      .select()
      .from(promptHistory)
      .orderBy(desc(promptHistory.version));
  }),

  /**
   * Récupérer le prompt actif actuel
   */
  getActivePrompt: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;
    const [active] = await db
      .select()
      .from(promptHistory)
      .where(eq(promptHistory.isActive, "yes"))
      .limit(1);

    return active || null;
  }),
});

/**
 * Analyser les feedbacks récents et améliorer le prompt si nécessaire
 */
async function analyzeAndImprovePrompt() {
  // Récupérer les 10 derniers feedbacks
  const db = await getDb();
  if (!db) {
    console.log("[Learning] Database not available");
    return;
  }
  const recentFeedbacks = await db
    .select()
    .from(feedbacks)
    .orderBy(desc(feedbacks.createdAt))
    .limit(10);

  if (recentFeedbacks.length < 5) {
    console.log("[Learning] Not enough feedbacks yet to improve prompt");
    return;
  }

  // Calculer la note moyenne
    const avgRating =
    recentFeedbacks.reduce((sum: number, f: typeof feedbacks.$inferSelect) => sum + f.rating, 0) /
    recentFeedbacks.length;

  console.log("[Learning] Average rating:", avgRating.toFixed(2));

  // Si la note moyenne est < 3.5, on analyse les problèmes et on améliore le prompt
  if (avgRating < 3.5) {
    console.log("[Learning] Low rating detected, analyzing issues...");

    // Récupérer le prompt actuel
    const [currentPrompt] = await db
      .select()
      .from(promptHistory)
      .where(eq(promptHistory.isActive, "yes"))
      .limit(1);

    // Compiler tous les problèmes identifiés
    const allIssues = recentFeedbacks
      .map((f: typeof feedbacks.$inferSelect) => {
        const issues = [];
        if (f.storytellingIssues) issues.push(`Storytelling: ${f.storytellingIssues}`);
        if (f.copywritingIssues) issues.push(`Copywriting: ${f.copywritingIssues}`);
        if (f.keywordIssues) issues.push(`Keywords: ${f.keywordIssues}`);
        if (f.comment) issues.push(`Comment: ${f.comment}`);
        if (f.suggestions) issues.push(`Suggestions: ${f.suggestions}`);
        return issues.join(" | ");
      })
      .filter((s: string) => s.length > 0)
      .join("\n");

    if (!allIssues) {
      console.log("[Learning] No specific issues found in feedbacks");
      return;
    }

    // Utiliser le LLM pour générer un prompt amélioré
    const improvementPrompt = `Tu es un expert en copywriting et storytelling pour Instagram.

Voici le prompt système actuel utilisé pour générer des carrousels Instagram :
---
${currentPrompt?.systemPrompt || "Aucun prompt actif"}
---

Voici les problèmes identifiés par les utilisateurs dans les 10 derniers carrousels générés :
---
${allIssues}
---

Ta mission : Améliorer le prompt système pour corriger ces problèmes tout en gardant la structure narrative (Hook → Question → Obstacle → Prix → Retournement → Vision → Leçon → CTA).

Réponds UNIQUEMENT avec le nouveau prompt système amélioré, sans explications supplémentaires.`;

    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "Tu es un expert en amélioration de prompts LLM pour le copywriting Instagram.",
          },
          { role: "user", content: improvementPrompt },
        ],
      });

      const rawContent = response.choices[0].message.content;
      const improvedSystemPrompt = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);

      if (!improvedSystemPrompt) {
        console.error("[Learning] Failed to generate improved prompt");
        return;
      }

      // Désactiver l'ancien prompt
      if (currentPrompt) {
        await db
          .update(promptHistory)
          .set({ isActive: "no" })
          .where(eq(promptHistory.id, currentPrompt.id));
      }

      // Créer une nouvelle version du prompt
      const newVersion = (currentPrompt?.version || 0) + 1;
      await db.insert(promptHistory).values({
        version: newVersion,
        systemPrompt: improvedSystemPrompt,
        userPromptTemplate: currentPrompt?.userPromptTemplate || "",
        improvements: `Améliorations basées sur ${recentFeedbacks.length} feedbacks avec note moyenne ${avgRating.toFixed(2)}/5`,
        basedOnFeedbacks: recentFeedbacks.map((f: typeof feedbacks.$inferSelect) => f.id),
        avgRatingBefore: Math.round(avgRating * 100),
        isActive: "yes",
      });

      console.log(`[Learning] ✅ Prompt upgraded to version ${newVersion}`);
    } catch (error) {
      console.error("[Learning] Error improving prompt:", error);
    }
  } else {
    console.log("[Learning] Rating is good, no prompt improvement needed");
  }
}
