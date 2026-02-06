import { invokeLLM } from "./_core/llm";

export interface BusinessNews {
  subject: string;
  mainNumber: string; // Le chiffre choc principal (ex: "88 MILLIARDS $")
  context: string;
  category: "business" | "ecommerce" | "success_story";
  sourceUrl?: string;
}

/**
 * Recherche une actualité business récente et percutante
 * Utilise le LLM pour trouver des histoires avec des chiffres chocs
 */
export async function findBusinessNews(): Promise<BusinessNews> {
  const systemPrompt = `Tu es un expert en actualités business et e-commerce. 
Ta mission est de trouver des actualités récentes (7 derniers jours maximum) avec des CHIFFRES CHOCS.

Critères de sélection:
- Doit contenir un chiffre impressionnant (milliards, millions, pourcentages élevés)
- Doit être récent et pertinent
- Doit avoir un angle dramatique ou contre-intuitif
- Catégories: échecs spectaculaires, rachats, licenciements, pivots stratégiques, success stories

Exemples de sujets parfaits:
- "88 milliards $ brûlés dans le Metaverse de Meta"
- "20 milliards $ : le rachat Adobe/Figma qui a échoué"
- "400 milliards $ de retours en e-commerce"

Réponds UNIQUEMENT en JSON avec cette structure exacte:
{
  "subject": "Titre court et percutant",
  "mainNumber": "LE CHIFFRE CHOC",
  "context": "Explication courte du contexte (1-2 phrases)",
  "category": "business" | "ecommerce" | "success_story",
  "sourceUrl": "URL de la source si disponible"
}`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content:
            "Trouve-moi UNE actualité business récente avec un chiffre choc pour créer un carrousel Instagram viral. Réponds uniquement en JSON.",
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "business_news",
          strict: true,
          schema: {
            type: "object",
            properties: {
              subject: {
                type: "string",
                description: "Titre court et percutant de l'actualité",
              },
              mainNumber: {
                type: "string",
                description: "Le chiffre choc principal (ex: 88 MILLIARDS $)",
              },
              context: {
                type: "string",
                description: "Explication courte du contexte (1-2 phrases)",
              },
              category: {
                type: "string",
                enum: ["business", "ecommerce", "success_story"],
                description: "Catégorie de l'actualité",
              },
              sourceUrl: {
                type: "string",
                description: "URL de la source si disponible",
              },
            },
            required: ["subject", "mainNumber", "context", "category"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in LLM response");
    }

    const news: BusinessNews = JSON.parse(content as string);
    return news;
  } catch (error) {
    console.error("[NewsSearch] Error finding business news:", error);
    
    // Fallback: retourner une actualité par défaut
    return {
      subject: "L'ÉCHEC SPECTACULAIRE D'UNE STARTUP À 1 MILLIARD",
      mainNumber: "1 MILLIARD $",
      context:
        "Une startup valorisée à 1 milliard de dollars fait faillite en quelques mois. L'histoire d'une croissance trop rapide.",
      category: "business",
    };
  }
}

/**
 * Génère un contenu de carrousel détaillé basé sur l'actualité
 */
export async function generateDetailedCarouselContent(news: BusinessNews) {
  const systemPrompt = `Tu es un expert en storytelling pour Instagram. 
Tu dois créer un script narratif de 8 slides pour un carrousel Instagram basé sur une actualité business.

Style:
- Ton dramatique et percutant
- Questions rhétoriques
- Contraste et ironie
- Leçon universelle pour entrepreneurs

Structure obligatoire des 8 slides:
1. HOOK CHOC : Chiffre + mot dramatique
2. QUESTION PROVOCANTE : Pourquoi + motivation cachée
3. OBSTACLE/RÉVÉLATION : Coup de massue ou secret dévoilé
4. PRIX/DANGER : Conséquence chiffrée
5. RETOURNEMENT/SOLUTION : Vrai gagnant ou stratégie
6. VISION MACRO : Portée universelle
7. LEÇON : Principe contre-intuitif
8. CTA : "Clique sur le lien en bio pour lancer ton business à SUCCÈS."

Réponds UNIQUEMENT en JSON avec cette structure:
{
  "slides": [
    {"title": "TITRE EN MAJUSCULES", "subtitle": "Sous-titre explicatif."},
    ... (8 slides au total)
  ],
  "keywords": ["MOT1", "MOT2", ...] (10-15 mots-clés à mettre en OR)
}`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Crée un script de carrousel Instagram basé sur cette actualité:
          
Sujet: ${news.subject}
Chiffre choc: ${news.mainNumber}
Contexte: ${news.context}
Catégorie: ${news.category}

Respecte la structure narrative en 8 slides. Réponds uniquement en JSON.`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "carousel_script",
          strict: true,
          schema: {
            type: "object",
            properties: {
              slides: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    subtitle: { type: "string" },
                  },
                  required: ["title", "subtitle"],
                  additionalProperties: false,
                },
                minItems: 8,
                maxItems: 8,
              },
              keywords: {
                type: "array",
                items: { type: "string" },
                minItems: 10,
                maxItems: 15,
              },
            },
            required: ["slides", "keywords"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in LLM response");
    }

    return JSON.parse(content as string);
  } catch (error) {
    console.error("[NewsSearch] Error generating carousel content:", error);
    throw error;
  }
}
