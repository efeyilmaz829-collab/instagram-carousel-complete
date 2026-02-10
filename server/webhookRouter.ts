import { Router } from "express";
import { generateCarouselWithPython } from "./carouselGeneratorPython";
import { getDb } from "./db";
import { carousels } from "../drizzle/schema";
import { findBusinessNews, generateDetailedCarouselContent } from "./newsSearch";

const router = Router();

/**
 * Endpoint webhook simple compatible avec Make.com
 * Accepte GET et POST pour générer un carrousel
 */
router.all("/generate", async (req, res) => {
  try {
    console.log(`[Webhook] Received ${req.method} request for carousel generation`);

    // 1. Rechercher une actualité business
    console.log("[Webhook] Searching for business news...");
    const news = await findBusinessNews();
    console.log("[Webhook] Found news:", news.subject);

    // 2. Générer le contenu détaillé du carrousel
    console.log("[Webhook] Generating carousel content...");
    const carouselContent = await generateDetailedCarouselContent(news);
    console.log("[Webhook] Content generated with", carouselContent.slides.length, "slides");

    // 3. Générer les images avec Python
    console.log("[Webhook] Generating images with Python script...");
    const result = await generateCarouselWithPython({
      slides: carouselContent.slides,
      keywords: carouselContent.keywords,
      branding: "@ahmed.businessbooster",
    });

    if (!result.success || !result.files) {
      throw new Error(result.error || "Failed to generate carousel");
    }

    console.log("[Webhook] Images generated:", result.files.length);

    // 4. Sauvegarder dans la base de données
    console.log("[Webhook] Saving to database...");
    const db = await getDb();
    if (!db) {
      throw new Error("Database connection failed");
    }
    await db.insert(carousels).values({
      subject: carouselContent.subject,
      topic: "business",
      slides: result.files,
      keywords: carouselContent.keywords,
      status: "generated",
    });

    console.log(`[Webhook] ✅ Carousel generated and saved to database`);

    // Retourner la réponse au format simple pour Make.com
    res.json({
      success: true,
      subject: carouselContent.subject,
      main_number: carouselContent.mainNumber,
      slides: result.files,
      keywords: carouselContent.keywords,
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Webhook] ❌ Error:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;
