import { spawn } from "child_process";
import path from "path";
import { storagePut } from "./storage";
import fs from "fs/promises";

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
 * Génère un carrousel Instagram en utilisant le script Python original
 */
export async function generateCarouselWithPython(
  params: GenerateCarouselParams
): Promise<GenerateCarouselResult> {
  const { slides, keywords, branding } = params;

  try {
    console.log("[Python Generator] Starting carousel generation...");

    // Préparer les données pour le script Python (8 slides)
    const allSlides = [
      ...slides.slice(0, 7).map((slide) => ({
        title: slide.title || slide.text || "",
        subtitle: slide.subtitle || "",
      })),
      {
        title: "Clique sur le lien en bio pour lancer ton business à SUCCÈS.",
        subtitle: "",
      },
    ];

    const pythonData = {
      slides: allSlides,
      keywords: keywords.filter((k) => k && typeof k === "string" && k.trim().length > 0),
      branding,
      background_path: path.join(process.cwd(), "upload", "pasted_file_7pUHYh_image.png"),
      output_dir: "/tmp/carousel_output",
    };

    console.log("[Python Generator] Calling Python script...");

    // Appeler le script Python
    const pythonScriptPath = path.join(process.cwd(), "server", "generate_carousel.py");
    const pythonProcess = spawn("/usr/bin/python3", [pythonScriptPath], {
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        PYTHONPATH: "",  // Vider PYTHONPATH pour forcer l'utilisation des modules système
        PYTHONHOME: "",  // Vider PYTHONHOME
      },
    });

    // Envoyer les données au script Python via stdin
    pythonProcess.stdin.write(JSON.stringify(pythonData));
    pythonProcess.stdin.end();

    // Collecter la sortie
    let stdout = "";
    let stderr = "";

    pythonProcess.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on("data", (data) => {
      stderr += data.toString();
      console.log("[Python Generator]", data.toString().trim());
    });

    // Attendre la fin du processus
    const exitCode = await new Promise<number>((resolve) => {
      pythonProcess.on("close", resolve);
    });

    if (exitCode !== 0) {
      throw new Error(`Python script failed with exit code ${exitCode}: ${stderr}`);
    }

    // Parser la sortie JSON
    const result = JSON.parse(stdout.trim());

    if (!result.success) {
      throw new Error(result.error || "Python script failed");
    }

    console.log("[Python Generator] Python script completed successfully");
    console.log("[Python Generator] Generated files:", result.files);

    // Uploader les fichiers sur S3
    const uploadedUrls: string[] = [];

    for (let i = 0; i < result.files.length; i++) {
      const slideNumber = i + 1;
      
      // Pour la slide 8, utiliser l'image CTA personnalisée
      if (slideNumber === 8) {
        const ctaImagePath = path.join(process.cwd(), "carousel_final", "slide_8.png");
        console.log(`[Python Generator] Using custom CTA image for slide 8: ${ctaImagePath}`);
        
        const ctaBuffer = await fs.readFile(ctaImagePath);
        const randomSuffix = Math.random().toString(36).substring(7);
        const s3Key = `carousels/${Date.now()}/slide_8_${randomSuffix}.png`;
        const { url: s3Url } = await storagePut(s3Key, ctaBuffer, "image/png");
        
        uploadedUrls.push(s3Url);
        console.log(`[Python Generator] ✅ Slide 8 (CTA custom) uploaded: ${s3Url}`);
        
        // Nettoyer le fichier temporaire généré par Python (non utilisé)
        await fs.unlink(result.files[i]).catch(() => {});
        continue;
      }
      
      // Pour les slides 1-7, utiliser les fichiers générés par Python
      const filePath = result.files[i];
      const fileBuffer = await fs.readFile(filePath);

      const randomSuffix = Math.random().toString(36).substring(7);
      const s3Key = `carousels/${Date.now()}/slide_${slideNumber}_${randomSuffix}.png`;

      const { url: s3Url } = await storagePut(s3Key, fileBuffer, "image/png");

      uploadedUrls.push(s3Url);
      console.log(`[Python Generator] ✅ Slide ${slideNumber} uploaded: ${s3Url}`);

      // Nettoyer le fichier temporaire
      await fs.unlink(filePath).catch(() => {});
    }

    console.log("[Python Generator] ✅ All slides uploaded successfully!");

    return {
      success: true,
      files: uploadedUrls,
    };
  } catch (error) {
    console.error("[Python Generator] ❌ Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
