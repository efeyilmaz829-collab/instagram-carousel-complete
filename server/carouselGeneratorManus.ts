import { generateImage } from "./_core/imageGeneration";
import { storagePut } from "./storage";
import fs from "fs/promises";
import path from "path";

interface SlideContent {
  text: string;
  slideNumber: number;
}

interface GenerateCarouselParams {
  slides: SlideContent[];
  keywords: string[];
  branding: string;
}

interface GenerateCarouselResult {
  success: boolean;
  files?: string[];
  error?: string;
}

/**
 * Génère un carrousel Instagram de 8 slides en utilisant l'API de génération d'images Manus
 */
export async function generateCarouselWithManus(
  params: GenerateCarouselParams
): Promise<GenerateCarouselResult> {
  const { slides, branding } = params;
  
  // Nettoyer les mots-clés pour éviter les valeurs undefined/null
  const keywords = (params.keywords || []).filter((k) => k && typeof k === 'string' && k.trim().length > 0);

  try {
    console.log("[Manus Image Gen] Starting carousel generation with Manus API...");

    const slideUrls: string[] = [];

    // Charger l'image CTA pour la slide 8
    const ctaImagePath = path.join(process.cwd(), "upload", "CTA.jpeg");
    const ctaImageBuffer = await fs.readFile(ctaImagePath);

    // Générer les slides 1-7 avec l'API Manus
    for (let i = 0; i < 7; i++) {
      const slideContent = slides[i];
      const slideNumber = i + 1;

      console.log(`[Manus Image Gen] Generating slide ${slideNumber}/8...`);

      // Identifier les mots-clés à surligner dans ce slide
      const wordsToHighlight = keywords.filter((keyword) => {
        if (!keyword || !slideContent.text) return false;
        return slideContent.text.toLowerCase().includes(keyword.toLowerCase());
      });

      // Créer un prompt simplifié pour l'API
      const prompt = `Instagram story post, 1080x1350px, dark blue gradient background, large white bold text centered: "${slideContent.text}", top right corner "${slideNumber}/8", bottom right "${branding}", modern minimalist design`;

      try {
        const result = await generateImage({
          prompt,
        });

        if (!result.url) {
          throw new Error("Image generation failed: no URL returned");
        }

        // Télécharger l'image générée et l'uploader sur S3
        const response = await fetch(result.url);
        const imageBuffer = Buffer.from(await response.arrayBuffer());

        const randomSuffix = Math.random().toString(36).substring(7);
        const s3Key = `carousels/${Date.now()}/slide_${slideNumber}_${randomSuffix}.png`;

        const { url: s3Url } = await storagePut(s3Key, imageBuffer, "image/png");

        slideUrls.push(s3Url);
        console.log(`[Manus Image Gen] ✅ Slide ${slideNumber} generated: ${s3Url}`);
      } catch (error) {
        console.error(`[Manus Image Gen] ❌ Error generating slide ${slideNumber}:`, error);
        throw error;
      }
    }

    // Slide 8 : Utiliser directement l'image CTA fournie
    console.log("[Manus Image Gen] Uploading CTA image for slide 8...");
    const randomSuffix = Math.random().toString(36).substring(7);
    const ctaS3Key = `carousels/${Date.now()}/slide_8_cta_${randomSuffix}.jpg`;
    const { url: ctaS3Url } = await storagePut(ctaS3Key, ctaImageBuffer, "image/jpeg");
    slideUrls.push(ctaS3Url);
    console.log(`[Manus Image Gen] ✅ Slide 8 (CTA) uploaded: ${ctaS3Url}`);

    console.log("[Manus Image Gen] ✅ All slides generated successfully!");

    return {
      success: true,
      files: slideUrls,
    };
  } catch (error) {
    console.error("[Manus Image Gen] ❌ Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
