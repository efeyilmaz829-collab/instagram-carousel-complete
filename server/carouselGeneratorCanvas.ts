import { createCanvas, CanvasRenderingContext2D } from "canvas";
import fs from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";

export interface SlideData {
  title: string;
  subtitle: string;
}

export interface CarouselGenerationInput {
  slides: SlideData[];
  keywords: string[];
  branding?: string;
}

export interface CarouselGenerationResult {
  success: boolean;
  files?: string[];
  error?: string;
}

/**
 * Crée un dégradé bleu foncé (style attendu)
 */
function createDarkBlueGradient(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#1a2332"); // Bleu foncé en haut
  gradient.addColorStop(0.5, "#0f1419"); // Noir bleuté au milieu
  gradient.addColorStop(1, "#000000"); // Noir en bas
  return gradient;
}

/**
 * Découpe un texte en mots et identifie les mots-clés à mettre en OR
 */
function highlightKeywords(text: string, keywords: string[]): Array<{ word: string; isKeyword: boolean }> {
  const words = text.split(" ");
  return words.map((word) => {
    // Nettoyer le mot pour la comparaison (retirer ponctuation)
    const cleanWord = word.replace(/[.,!?:;]/g, "").toLowerCase();
    const isKeyword = keywords.some((kw) => cleanWord.includes(kw.toLowerCase()));
    return { word, isKeyword };
  });
}

/**
 * Dessine un texte avec des mots-clés en couleur OR
 */
function drawTextWithHighlights(
  ctx: CanvasRenderingContext2D,
  words: Array<{ word: string; isKeyword: boolean }>,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  fontSize: number,
  fontWeight: string = "bold"
): number {
  const GOLD_COLOR = "#D4AF37";
  const WHITE_COLOR = "#FFFFFF";

  let currentLine: Array<{ word: string; isKeyword: boolean }> = [];
  let lines: Array<Array<{ word: string; isKeyword: boolean }>> = [];

  // Découper en lignes
  for (const wordObj of words) {
    const testLine = [...currentLine, wordObj];
    const testText = testLine.map((w) => w.word).join(" ");
    
    // Tester avec la vraie police
    ctx.font = `${fontWeight} ${fontSize}px Arial`;
    const metrics = ctx.measureText(testText);

    if (metrics.width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [wordObj];
    } else {
      currentLine.push(wordObj);
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  // Dessiner chaque ligne
  let currentY = y - ((lines.length - 1) * lineHeight) / 2;
  ctx.textAlign = "left"; // Changer en left pour un meilleur contrôle

  for (const line of lines) {
    // Calculer la largeur totale de la ligne
    ctx.font = `${fontWeight} ${fontSize}px Arial`;
    const lineText = line.map((w) => w.word).join(" ");
    const lineWidth = ctx.measureText(lineText).width;
    let currentX = x - lineWidth / 2;

    // Dessiner chaque mot
    for (let i = 0; i < line.length; i++) {
      const wordObj = line[i];
      const wordText = wordObj.word;
      const spaceText = i < line.length - 1 ? " " : "";

      // Dessiner le mot avec la bonne couleur
      ctx.fillStyle = wordObj.isKeyword ? GOLD_COLOR : WHITE_COLOR;
      ctx.fillText(wordText, currentX, currentY);
      currentX += ctx.measureText(wordText).width;

      // Ajouter l'espace
      if (spaceText) {
        ctx.fillStyle = WHITE_COLOR;
        ctx.fillText(spaceText, currentX, currentY);
        currentX += ctx.measureText(spaceText).width;
      }
    }

    currentY += lineHeight;
  }

  return currentY;
}

/**
 * Génère un carrousel Instagram avec le style visuel attendu
 * Format: 1080x1350px (4:5 Instagram)
 * Style: Fond dégradé bleu foncé, mots-clés en OR, indicateur de slide
 */
export async function generateCarouselWithCanvas(
  input: CarouselGenerationInput
): Promise<CarouselGenerationResult> {
  const { slides, keywords, branding = "@ahmed.businessbooster" } = input;

  // Validation
  if (slides.length !== 8) {
    return {
      success: false,
      error: `Le carrousel doit contenir exactement 8 slides (reçu: ${slides.length})`,
    };
  }

  // Créer un répertoire temporaire
  const tempId = nanoid(10);
  const outputDir = path.join("/tmp", `carousel_${tempId}`);
  await fs.mkdir(outputDir, { recursive: true });

  const files: string[] = [];

  try {
    // Dimensions Instagram 4:5
    const WIDTH = 1080;
    const HEIGHT = 1350;
    const WHITE_COLOR = "#FFFFFF";
    const GOLD_COLOR = "#D4AF37";

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const canvas = createCanvas(WIDTH, HEIGHT);
      const ctx = canvas.getContext("2d");

      // Fond dégradé bleu foncé
      ctx.fillStyle = createDarkBlueGradient(ctx, WIDTH, HEIGHT);
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Indicateur de slide en haut à droite
      ctx.fillStyle = WHITE_COLOR;
      ctx.font = "bold 40px Arial";
      ctx.textAlign = "right";
      ctx.fillText(`${i + 1}/8`, WIDTH - 60, 100);

      // Titre avec mots-clés en OR
      const titleWords = highlightKeywords(slide.title, keywords);
      drawTextWithHighlights(
        ctx,
        titleWords,
        WIDTH / 2,
        HEIGHT * 0.3,
        WIDTH - 100,
        100,
        80,
        "bold"
      );

      // Sous-titre avec mots-clés en OR
      const subtitleWords = highlightKeywords(slide.subtitle, keywords);
      drawTextWithHighlights(
        ctx,
        subtitleWords,
        WIDTH / 2,
        HEIGHT * 0.65,
        WIDTH - 100,
        65,
        50,
        "normal"
      );

      // Branding en bas à gauche
      ctx.fillStyle = WHITE_COLOR;
      ctx.font = "bold 40px Arial";
      ctx.textAlign = "center";
      ctx.fillText(branding, WIDTH / 2, HEIGHT - 100);

      // Icône emoji en bas à droite (📱)
      ctx.font = "60px Arial";
      ctx.textAlign = "right";
      ctx.fillText("📱", WIDTH - 60, HEIGHT - 80);

      // Sauvegarder l'image
      const filename = `slide_${i + 1}.png`;
      const filepath = path.join(outputDir, filename);
      const buffer = canvas.toBuffer("image/png");
      await fs.writeFile(filepath, buffer);
      files.push(filepath);

      console.log(`✓ Slide ${i + 1}/8 générée: ${filepath}`);
    }

    return {
      success: true,
      files,
    };
  } catch (error) {
    console.error("[CarouselGeneratorCanvas] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
