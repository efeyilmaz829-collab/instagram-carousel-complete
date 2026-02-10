import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Star, TrendingUp, MessageSquare, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function CarouselHistory() {
  const { data: carouselData, isLoading } = trpc.carousel.list.useQuery({ limit: 50, offset: 0 });
  const carousels = carouselData?.carousels || [];
  const { data: stats } = trpc.feedback.getStats.useQuery();
  const submitFeedback = trpc.feedback.submit.useMutation();

  const [selectedCarousel, setSelectedCarousel] = useState<number | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [storytellingIssues, setStorytellingIssues] = useState("");
  const [copywritingIssues, setCopywritingIssues] = useState("");
  const [keywordIssues, setKeywordIssues] = useState("");
  const [suggestions, setSuggestions] = useState("");

  const handleSubmitFeedback = async (carouselId: number) => {
    if (rating === 0) {
      toast.error("Veuillez donner une note avant de soumettre");
      return;
    }

    try {
      await submitFeedback.mutateAsync({
        carouselId,
        rating,
        comment,
        storytellingIssues,
        copywritingIssues,
        keywordIssues,
        suggestions,
      });

      toast.success("✅ Feedback enregistré ! Le système va analyser vos retours pour s'améliorer");

      // Reset form
      setSelectedCarousel(null);
      setRating(0);
      setComment("");
      setStorytellingIssues("");
      setCopywritingIssues("");
      setKeywordIssues("");
      setSuggestions("");
    } catch (error) {
      toast.error("Impossible d'enregistrer le feedback");
    }
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="text-center">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      {/* Header avec statistiques */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-orange-500" />
          <div>
            <h1 className="text-3xl font-bold">Historique des Carrousels</h1>
            <p className="text-muted-foreground">
              Donnez des feedbacks pour améliorer la qualité des carrousels au fil du temps
            </p>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Total Carrousels
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalCarousels || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                Note Moyenne
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.avgRating ? (stats.avgRating / 100).toFixed(1) : "N/A"} / 5
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Feedbacks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalFeedbacks || 0}</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Liste des carrousels */}
      <div className="space-y-6">
        {carousels.length > 0 ? (
          carousels.map((carousel: any) => (
            <Card key={carousel.id} className="overflow-hidden">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{carousel.subject}</CardTitle>
                    <CardDescription>
                      {new Date(carousel.createdAt).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Statut:</span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        carousel.status === "published"
                          ? "bg-green-100 text-green-800"
                          : carousel.status === "failed"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {carousel.status}
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Aperçu des slides */}
                <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                  {carousel.slides?.map((slideUrl: string, index: number) => (
                    <a
                      key={index}
                      href={slideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aspect-[4/5] rounded-lg overflow-hidden border hover:border-orange-500 transition-colors"
                    >
                      <img
                        src={slideUrl}
                        alt={`Slide ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>

                {/* Formulaire de feedback */}
                {selectedCarousel === carousel.id ? (
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Star className="w-5 h-5 text-orange-500" />
                      Donner un feedback
                    </h3>

                    {/* Rating */}
                    <div className="space-y-2">
                      <Label>Note générale *</Label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setRating(star)}
                            className="transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-8 h-8 ${
                                star <= rating
                                  ? "fill-yellow-500 text-yellow-500"
                                  : "text-gray-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Commentaire général */}
                    <div className="space-y-2">
                      <Label htmlFor="comment">Commentaire général</Label>
                      <Textarea
                        id="comment"
                        placeholder="Qu'avez-vous pensé de ce carrousel ?"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                      />
                    </div>

                    {/* Problèmes de storytelling */}
                    <div className="space-y-2">
                      <Label htmlFor="storytelling">Problèmes de storytelling</Label>
                      <Textarea
                        id="storytelling"
                        placeholder="Ex: Manque de lien entre slide 1 et 2, transition abrupte..."
                        value={storytellingIssues}
                        onChange={(e) => setStorytellingIssues(e.target.value)}
                        rows={2}
                      />
                    </div>

                    {/* Problèmes de copywriting */}
                    <div className="space-y-2">
                      <Label htmlFor="copywriting">Problèmes de copywriting</Label>
                      <Textarea
                        id="copywriting"
                        placeholder="Ex: Phrase pas assez accrocheuse, formulation maladroite..."
                        value={copywritingIssues}
                        onChange={(e) => setCopywritingIssues(e.target.value)}
                        rows={2}
                      />
                    </div>

                    {/* Problèmes de mots-clés */}
                    <div className="space-y-2">
                      <Label htmlFor="keywords">Problèmes de mots-clés</Label>
                      <Textarea
                        id="keywords"
                        placeholder="Ex: Mauvais choix de mots surlignés, mots non pertinents..."
                        value={keywordIssues}
                        onChange={(e) => setKeywordIssues(e.target.value)}
                        rows={2}
                      />
                    </div>

                    {/* Suggestions */}
                    <div className="space-y-2">
                      <Label htmlFor="suggestions">Suggestions d'amélioration</Label>
                      <Textarea
                        id="suggestions"
                        placeholder="Ex: J'aurais plutôt écrit 'Le e-commerce en forte croissance' au lieu de 'Un géant émerge'..."
                        value={suggestions}
                        onChange={(e) => setSuggestions(e.target.value)}
                        rows={3}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleSubmitFeedback(carousel.id)}
                        disabled={submitFeedback.isPending}
                        className="bg-orange-500 hover:bg-orange-600"
                      >
                        {submitFeedback.isPending ? "Envoi..." : "Envoyer le feedback"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setSelectedCarousel(null)}
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setSelectedCarousel(carousel.id)}
                    className="w-full"
                  >
                    <Star className="w-4 h-4 mr-2" />
                    Donner un feedback
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Aucun carrousel généré pour le moment
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
