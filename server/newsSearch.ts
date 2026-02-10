import { invokeLLM } from "./_core/llm";

/**
 * Nettoie le JSON des balises markdown (```json ... ```)
 */
function cleanJsonResponse(content: string): string {
  // Retirer les balises markdown ```json et ```
  let cleaned = content.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7); // Retirer ```json
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3); // Retirer ```
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3); // Retirer ```
  }
  return cleaned.trim();
}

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
      // Pas de JSON Schema strict pour éviter les erreurs de parsing
    });

    const content = response?.choices?.[0]?.message?.content;
    if (!content) {
      console.error("[NewsSearch] LLM response:", JSON.stringify(response, null, 2));
      throw new Error("No content in LLM response");
    }

    const cleanedContent = cleanJsonResponse(content as string);
    const news: BusinessNews = JSON.parse(cleanedContent);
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
  "keywords": ["MOT1", "MOT2", ...]
}

IMPORTANT pour les mots-clés:
- Sélectionne 10-15 mots-clés IMPACTANTS qui seront surlignés en ORANGE
- Choisis les mots les plus CHOCS et DRAMATIQUES (chiffres, noms de marques, mots émotionnels)
- Exemples: "MILLIARDS", "TESLA", "LICENCIEMENTS", "CHOC", "MASSIFS", "PERDUS", "VRAIMENT"
- Évite les mots communs ("le", "de", "pour", "et", etc.)
- Privilégie les NOMS PROPRES, CHIFFRES, et MOTS ÉMOTIONNELS`;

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
      // Pas de JSON Schema strict pour éviter les erreurs de parsing
    });

    const content = response?.choices?.[0]?.message?.content;
    if (!content) {
      console.error("[NewsSearch] LLM response:", JSON.stringify(response, null, 2));
      throw new Error("No content in LLM response");
    }

    const cleanedContent = cleanJsonResponse(content as string);
    const parsed = JSON.parse(cleanedContent);
    
    // Ajouter les informations de l'actualité au résultat
    return {
      ...parsed,
      subject: news.subject,
      mainNumber: news.mainNumber,
    };
  } catch (error) {
    console.error("[NewsSearch] Error generating carousel content:", error);
    throw error;
  }
}
