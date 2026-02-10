import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import { storagePut } from "./storage";
import fs from "fs/promises";
import path from "path";

// Charger la police Playfair Display
GlobalFonts.registerFromPath(
  path.join(process.cwd(), "fonts", "PlayfairDisplay-Bold.ttf"),
  "Playfair Display"
);

interface SlideContent {
  title?: string;
  subtitle?: string;
  text?: string;
  slideNumber?: number;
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
 * Génère un carrousel Instagram de 8 slides avec @napi-rs/canvas
 */
export async function generateCarouselWithNapi(
  params: GenerateCarouselParams
): Promise<GenerateCarouselResult> {
  const { slides, branding } = params;
  
  // Nettoyer les mots-clés
  const keywords = (params.keywords || []).filter((k) => k && typeof k === 'string' && k.trim().length > 0);

  try {
    console.log("[Napi Canvas] Starting carousel generation...");

    const slideUrls: string[] = [];

    // Charger l'image de fond et la CTA
    const backgroundImagePath = path.join(process.cwd(), "upload", "pasted_file_7pUHYh_image.png");
    const ctaImagePath = path.join(process.cwd(), "upload", "CTA.jpeg");

    const backgroundImage = await loadImage(backgroundImagePath);

    // Générer les slides 1-7
    for (let i = 0; i < 7; i++) {
      const slideContent = slides[i];
      const slideNumber = i + 1;

      console.log(`[Napi Canvas] Generating slide ${slideNumber}/8...`);

      const title = slideContent.title || "";
      const subtitle = slideContent.subtitle || "";

      if (!title) {
        console.warn(`[Napi Canvas] Slide ${slideNumber} has no title, skipping...`);
        continue;
      }

      // Créer le canvas
      const canvas = createCanvas(1080, 1350);
      const ctx = canvas.getContext("2d");

      // Dessiner l'image de fond
      ctx.drawImage(backgroundImage, 0, 0, 1080, 1350);

      // Identifier les mots-clés à surligner dans le titre
      const wordsToHighlight = keywords.filter((keyword) => {
        if (!keyword) return false;
        const fullText = `${title} ${subtitle}`.toLowerCase();
        return fullText.includes(keyword.toLowerCase());
      });

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Fonction pour dessiner une ligne de texte avec mots-clés en orange
      const drawLineWithHighlights = (
        text: string,
        y: number,
        fontSize: number,
        maxWidth: number,
        defaultColor: string
      ): number => {
        if (!text) return y;
        const words = text.split(" ");
        const lines: string[] = [];
        let currentLine = "";

        // Découper en lignes
        ctx.font = `bold ${fontSize}px "Playfair Display"`;
        for (const word of words) {
          const testLine = currentLine + (currentLine ? " " : "") + word;
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);

        // Dessiner chaque ligne
        const lineHeight = fontSize * 1.2;
        let currentY = y;

        lines.forEach((line) => {
          const lineWords = line.split(" ");
          const totalWidth = ctx.measureText(line).width;
          let currentX = 540 - totalWidth / 2;

          lineWords.forEach((word, wordIndex) => {
            // Vérifier si le mot doit être en orange
            const shouldHighlight = wordsToHighlight.some((kw) =>
              word.toLowerCase().includes(kw.toLowerCase())
            );

            ctx.font = `bold ${fontSize}px "Playfair Display"`;
            ctx.fillStyle = shouldHighlight ? "#FF8C00" : defaultColor;

            const wordWidth = ctx.measureText(word).width;
            ctx.fillText(word, currentX + wordWidth / 2, currentY);

            currentX += wordWidth;

            // Ajouter l'espace
            if (wordIndex < lineWords.length - 1) {
              const spaceWidth = ctx.measureText(" ").width;
              currentX += spaceWidth;
            }
          });

          currentY += lineHeight;
        });

        return currentY;
      };

      // Dessiner le titre (MAJUSCULES, très gros, blanc, police serif)
      let currentY = 500;
      currentY = drawLineWithHighlights(title.toUpperCase(), currentY, 90, 950, "#FFFFFF");

      // Dessiner le sous-titre (minuscules, plus petit, gris clair)
      if (subtitle) {
        currentY += 40; // Espacement entre titre et sous-titre
        drawLineWithHighlights(subtitle, currentY, 50, 900, "#AAAAAA");
      }

      // Dessiner l'indicateur de slide (en haut à droite)
      ctx.font = "bold 40px Arial";
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(`${slideNumber}/8`, 1030, 50);

      // Dessiner la flèche (en bas au centre)
      ctx.font = "bold 60px Arial";
      ctx.fillStyle = "#FF8C00";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("→", 540, 1250);

      // Dessiner le branding (en bas à droite)
      ctx.font = "bold 30px Arial";
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(branding, 1030, 1300);

      // Convertir en buffer et uploader sur S3
      const buffer = canvas.toBuffer("image/png");
      const randomSuffix = Math.random().toString(36).substring(7);
      const s3Key = `carousels/${Date.now()}/slide_${slideNumber}_${randomSuffix}.png`;

      const { url: s3Url } = await storagePut(s3Key, buffer, "image/png");
      slideUrls.push(s3Url);

      console.log(`[Napi Canvas] ✅ Slide ${slideNumber} generated: ${s3Url}`);
    }

    // Slide 8 : Utiliser directement l'image CTA
    console.log("[Napi Canvas] Uploading CTA image for slide 8...");
    const ctaImageBuffer = await fs.readFile(ctaImagePath);
    const randomSuffix = Math.random().toString(36).substring(7);
    const ctaS3Key = `carousels/${Date.now()}/slide_8_cta_${randomSuffix}.jpg`;
    const { url: ctaS3Url } = await storagePut(ctaS3Key, ctaImageBuffer, "image/jpeg");
    slideUrls.push(ctaS3Url);
    console.log(`[Napi Canvas] ✅ Slide 8 (CTA) uploaded: ${ctaS3Url}`);

    console.log("[Napi Canvas] ✅ All slides generated successfully!");

    return {
      success: true,
      files: slideUrls,
    };
  } catch (error) {
    console.error("[Napi Canvas] ❌ Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
