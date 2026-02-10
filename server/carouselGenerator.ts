import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import { nanoid } from "nanoid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execAsync = promisify(exec);

export interface SlideData {
  title: string;
  subtitle: string;
}

export interface CarouselGenerationInput {
  slides: SlideData[];
  keywords: string[];
  branding?: string;
  backgroundPath?: string;
}

export interface CarouselGenerationResult {
  success: boolean;
  files?: string[];
  error?: string;
}

/**
 * Génère un carrousel Instagram en appelant le script Python
 */
export async function generateCarousel(
  input: CarouselGenerationInput
): Promise<CarouselGenerationResult> {
  // Créer un répertoire temporaire pour cette génération
  const tempId = nanoid(10);
  const outputDir = path.join("/tmp", `carousel_${tempId}`);
  await fs.mkdir(outputDir, { recursive: true });

  try {
    // Préparer les données pour le script Python
    const pythonInput = {
      ...input,
      output_dir: outputDir,
    };

    // Chemin vers le script Python
    const scriptPath = path.join(__dirname, "generate_carousel.py");

    // Exécuter le script Python avec les données en stdin
    const result = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
      const child = exec(`/usr/bin/python3.11 ${scriptPath}`, {
        maxBuffer: 10 * 1024 * 1024,
      });
      
      let stdout = "";
      let stderr = "";

      if (child.stdout) {
        child.stdout.on("data", (data) => {
          stdout += data.toString();
        });
      }

      if (child.stderr) {
        child.stderr.on("data", (data) => {
          stderr += data.toString();
        });
      }

      child.on("close", (code) => {
        if (code === 0) {
          resolve({ stdout, stderr });
        } else {
          reject(new Error(`Python script exited with code ${code}\n${stderr}`));
        }
      });

      child.on("error", reject);
      
      // Envoyer les données via stdin
      if (child.stdin) {
        child.stdin.write(JSON.stringify(pythonInput));
        child.stdin.end();
      }
    });

    const { stdout, stderr } = result;

    // Parser le résultat JSON
    const pythonResult: CarouselGenerationResult = JSON.parse(stdout.trim());

    if (!pythonResult.success) {
      throw new Error(pythonResult.error || "Unknown error during carousel generation");
    }

    return pythonResult;
  } catch (error) {
    console.error("[CarouselGenerator] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Génère le contenu narratif d'un carrousel basé sur un sujet d'actualité
 */
export function generateCarouselContent(
  subject: string,
  mainNumber: string,
  context: string
): CarouselGenerationInput {
  // Structure narrative en 8 slides
  const slides: SlideData[] = [
    {
      title: `${mainNumber} : ${subject.toUpperCase()}`,
      subtitle: "L'histoire qui va changer votre vision du business.",
    },
    {
      title: "POURQUOI C'EST IMPORTANT ?",
      subtitle: context,
    },
    {
      title: "LE COUP DE MASSUE",
      subtitle: "Ce que personne n'avait vu venir.",
    },
    {
      title: `${mainNumber} : LE PRIX À PAYER`,
      subtitle: "Les conséquences sont énormes.",
    },
    {
      title: "LE VRAI GAGNANT ?",
      subtitle: "La réponse va vous surprendre.",
    },
    {
      title: "LA FIN D'UNE ÈRE ?",
      subtitle: "Ce que ça change pour tous les entrepreneurs.",
    },
    {
      title: "LA LEÇON À RETENIR",
      subtitle: "Ce que tu dois appliquer dès maintenant.",
    },
    {
      title: "PRÊT À PASSER À L'ACTION ?",
      subtitle: "Clique sur le lien en bio pour lancer ton business à SUCCÈS.",
    },
  ];

  // Extraire les mots-clés du sujet
  const keywords = [
    mainNumber,
    "IMPORTANT",
    "MASSUE",
    "PRIX",
    "GAGNANT",
    "FIN",
    "ÈRE",
    "LEÇON",
    "SUCCÈS",
  ];

  return {
    slides,
    keywords,
    branding: "@ahmed.businessbooster",
  };
}
