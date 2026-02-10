import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { findBusinessNews, generateDetailedCarouselContent } from "./newsSearch";
import { generateCarouselWithCanvas } from "./carouselGeneratorCanvas";
import { storagePut } from "./storage";
import { getDb } from "./db";
import { carousels } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import fs from "fs/promises";
import path from "path";

/**
 * Router pour la génération de carrousels Instagram
 */
export const carouselRouter = router({
  /**
   * Endpoint webhook principal appelé par Make.com
   * Génère automatiquement un carrousel basé sur une actualité business
   */
  generate: publicProcedure
    .input(
      z
        .object({
          forceSubject: z.string().optional(), // Forcer un sujet spécifique (optionnel)
        })
        .optional()
    )
    .mutation(async ({ input }) => {
      console.log("[Carousel] Starting carousel generation...");

      try {
        // 1. Rechercher une actualité business
        console.log("[Carousel] Searching for business news...");
        const news = await findBusinessNews();
        console.log("[Carousel] Found news:", news.subject);

        // 2. Générer le contenu détaillé du carrousel
        console.log("[Carousel] Generating carousel content...");
        const carouselContent = await generateDetailedCarouselContent(news);
        console.log("[Carousel] Content generated with", carouselContent.slides.length, "slides");

        // 3. Générer les images avec Python
        console.log("[Carousel] Generating images...");
        const generationResult = await generateCarouselWithCanvas({
          slides: carouselContent.slides,
          keywords: carouselContent.keywords,
          branding: "@ahmed.businessbooster",
        });

        if (!generationResult.success || !generationResult.files) {
          throw new Error(generationResult.error || "Failed to generate images");
        }

        console.log("[Carousel] Images generated:", generationResult.files.length);

        // 4. Uploader les images sur S3
        console.log("[Carousel] Uploading images to S3...");
        const uploadedUrls: string[] = [];

        for (let i = 0; i < generationResult.files.length; i++) {
          const filePath = generationResult.files[i];
          const fileBuffer = await fs.readFile(filePath);
          
          // Générer un nom de fichier unique
          const timestamp = Date.now();
          const fileName = `carousel_${timestamp}_slide_${i + 1}.png`;
          
          // Upload vers S3
          const { url } = await storagePut(fileName, fileBuffer, "image/png");
          uploadedUrls.push(url);
          
          console.log(`[Carousel] Uploaded slide ${i + 1}/8 to S3`);
        }

        // 5. Nettoyer les fichiers temporaires
        console.log("[Carousel] Cleaning up temporary files...");
        for (const filePath of generationResult.files) {
          try {
            await fs.unlink(filePath);
          } catch (error) {
            console.warn("[Carousel] Failed to delete temp file:", filePath);
          }
        }

        // Supprimer le répertoire temporaire
        const tempDir = path.dirname(generationResult.files[0]);
        try {
          await fs.rmdir(tempDir);
        } catch (error) {
          console.warn("[Carousel] Failed to delete temp directory:", tempDir);
        }

        // 6. Sauvegarder dans la base de données
        console.log("[Carousel] Saving to database...");
        const db = await getDb();
        if (db) {
          await db.insert(carousels).values({
            subject: news.subject,
            topic: news.category,
            slides: uploadedUrls,
            keywords: carouselContent.keywords,
            sourceUrl: news.sourceUrl || null,
            status: "generated",
          });
        }

        console.log("[Carousel] Carousel generation completed successfully!");

        // 7. Retourner les URLs pour Make.com
        return {
          success: true,
          subject: news.subject,
          mainNumber: news.mainNumber,
          slides: uploadedUrls,
          keywords: carouselContent.keywords,
        };
      } catch (error) {
        console.error("[Carousel] Error during generation:", error);
        throw new Error(
          `Failed to generate carousel: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }),

  /**
   * Récupérer l'historique des carrousels générés
   */
  list: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(10),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        return { carousels: [], total: 0 };
      }

      const results = await db
        .select()
        .from(carousels)
        .orderBy(carousels.createdAt)
        .limit(input.limit)
        .offset(input.offset);

      return {
        carousels: results,
        total: results.length,
      };
    }),

  /**
   * Récupérer un carrousel spécifique par ID
   */
  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      const result = await db
        .select()
        .from(carousels)
        .where(eq(carousels.id, input.id))
        .limit(1);

      if (result.length === 0) {
        throw new Error("Carousel not found");
      }

      return result[0];
    }),
});
