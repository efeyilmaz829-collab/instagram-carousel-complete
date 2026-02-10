import { createCanvas, loadImage, CanvasRenderingContext2D } from "canvas";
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
 * Dessine un texte centré avec des mots-clés en couleur OR
 * Basé sur le script Python original
 */
function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  yStart: number,
  fontSize: number,
  color: string,
  highlights: string[] = [],
  highlightColor: string = "#D4AF37",
  maxWidth: number = 900,
  fontWeight: string = "bold"
): number {
  const words = text.split(" ");
  const lines: string[][] = [];
  let currentLine: string[] = [];

  ctx.font = `${fontWeight} ${fontSize}px Arial`;

  // Découper en lignes
  for (const word of words) {
    const testLine = [...currentLine, word].join(" ");
    const metrics = ctx.measureText(testLine);

    if (metrics.width <= maxWidth) {
      currentLine.push(word);
    } else {
      if (currentLine.length > 0) {
        lines.push(currentLine);
      }
      currentLine = [word];
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  // Dessiner chaque ligne
  let y = yStart;
  for (const line of lines) {
    const lineStr = line.join(" ");
    const lineWidth = ctx.measureText(lineStr).width;
    let x = (1080 - lineWidth) / 2;

    // Dessiner chaque mot
    for (let i = 0; i < line.length; i++) {
      const word = line[i];
      const wordWithSpace = i < line.length - 1 ? word + " " : word;
      
      // Vérifier si le mot est un mot-clé (gestion des variantes)
      const cleanWord = word.replace(/[.,!?:"\-]/g, "").toUpperCase();
      const isHighlight = highlights.some((h) => {
        const cleanKeyword = h.replace(/[.,!?:"\-]/g, "").toUpperCase();
        // Vérifier si le mot contient le mot-clé ou vice-versa
        return cleanWord.includes(cleanKeyword) || cleanKeyword.includes(cleanWord);
      });

      ctx.fillStyle = isHighlight ? highlightColor : color;
      ctx.textAlign = "left";
      ctx.fillText(wordWithSpace, x, y);
      x += ctx.measureText(wordWithSpace).width;
    }

    y += fontSize * 1.3;
  }

  return y;
}

/**
 * Génère un carrousel Instagram avec l'image de fond personnalisée
 * Format: 1080x1350px (4:5 Instagram)
 * Style: Basé sur le script Python original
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
    const WHITE = "#FFFFFF";
    const ORANGE = "#FF8C00"; // Orange comme dans le CTA (couleur d'accentuation)
    const GRAY = "#969696"; // Gris pour l'indicateur de slide

    // Charger l'image de fond
    const backgroundPath = path.join(import.meta.dirname, "background.png");
    let backgroundImage: any = null;
    
    try {
      backgroundImage = await loadImage(backgroundPath);
    } catch (error) {
      console.warn("[CarouselGenerator] Background image not found, using solid color");
    }

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const canvas = createCanvas(WIDTH, HEIGHT);
      const ctx = canvas.getContext("2d");

      // Fond : image ou couleur unie
      if (backgroundImage) {
        ctx.drawImage(backgroundImage, 0, 0, WIDTH, HEIGHT);
      } else {
        ctx.fillStyle = "#0a141e";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      // Indicateur de slide en haut à droite (gris)
      ctx.font = "normal 35px Arial";
      ctx.fillStyle = GRAY;
      ctx.textAlign = "right";
      ctx.fillText(`${i + 1}/8`, 950, 60);

      // Titre avec mots-clés en OR
      const fontSize = i < 7 ? 70 : 60;
      const nextY = drawCenteredText(
        ctx,
        slide.title,
        500,
        fontSize,
        WHITE,
        keywords,
        ORANGE,
        900,
        "bold"
      );

      // Sous-titre (gris clair)
      if (slide.subtitle) {
        drawCenteredText(
          ctx,
          slide.subtitle,
          nextY + 60,
          40,
          "#C8C8C8",
          [],
          ORANGE,
          850,
          "normal"
        );
      }

      // Branding en bas (gris)
      ctx.font = "normal 28px Arial";
      ctx.fillStyle = "#A0A0A0";
      const footerWidth = ctx.measureText(branding).width;
      ctx.textAlign = "left";
      ctx.fillText(branding, (WIDTH - footerWidth) / 2, 1260);

      // Slide 8 : Utiliser l'image CTA fixe
      if (i === 7) {
        // Charger l'image CTA
        const ctaPath = path.join(import.meta.dirname, "cta_slide.jpeg");
        try {
          const ctaImage = await loadImage(ctaPath);
          // Redessiner le canvas avec l'image CTA (1080x1350)
          ctx.drawImage(ctaImage, 0, 0, WIDTH, HEIGHT);
        } catch (error) {
          console.warn("[CarouselGenerator] CTA image not found, using generated slide");
          // Si l'image CTA n'est pas trouvée, continuer avec la génération normale
        }
      } else {
        // Flèche → en ORANGE pour les slides 1-7
        ctx.font = "bold 45px Arial";
        ctx.fillStyle = ORANGE;
        ctx.textAlign = "left";
        ctx.fillText("→", 980, 1250);
      }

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
