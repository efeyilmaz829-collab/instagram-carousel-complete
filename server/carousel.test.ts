import { describe, expect, it } from "vitest";
import { generateCarouselContent } from "./carouselGenerator";

describe("Carousel Generation", () => {
  it("should generate carousel content with 8 slides", () => {
    const content = generateCarouselContent(
      "L'ÉCHEC DU METAVERSE",
      "88 MILLIARDS $",
      "Meta a investi massivement dans le Metaverse sans succès."
    );

    expect(content.slides).toHaveLength(8);
    expect(content.keywords).toContain("88 MILLIARDS $");
    expect(content.keywords).toContain("SUCCÈS");
    expect(content.branding).toBe("@ahmed.businessbooster");
  });

  it("should have proper slide structure", () => {
    const content = generateCarouselContent(
      "TEST SUBJECT",
      "100 MILLIONS $",
      "Test context"
    );

    // Vérifier que chaque slide a un titre et un sous-titre
    content.slides.forEach((slide) => {
      expect(slide.title).toBeDefined();
      expect(slide.title.length).toBeGreaterThan(0);
      expect(slide.subtitle).toBeDefined();
      expect(slide.subtitle.length).toBeGreaterThan(0);
    });

    // Vérifier que le dernier slide contient le CTA
    const lastSlide = content.slides[7];
    expect(lastSlide?.subtitle).toContain("Clique sur le lien en bio");
    expect(lastSlide?.subtitle).toContain("SUCCÈS");
  });

  it("should include the main number in keywords", () => {
    const mainNumber = "500 MILLIONS €";
    const content = generateCarouselContent(
      "TEST",
      mainNumber,
      "Context"
    );

    expect(content.keywords).toContain(mainNumber);
  });
});
