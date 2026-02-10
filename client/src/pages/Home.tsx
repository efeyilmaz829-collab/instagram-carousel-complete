import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { History, Sparkles, TrendingUp } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-blue-50 to-purple-50">
      <div className="max-w-4xl mx-auto text-center space-y-8 p-8">
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="w-12 h-12 text-orange-500" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-orange-500 to-purple-600 bg-clip-text text-transparent">
              Instagram Carousel AI
            </h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Système d'automatisation complet pour générer et publier des carrousels Instagram de haute qualité, avec apprentissage continu basé sur vos feedbacks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg border border-orange-100">
            <Sparkles className="w-8 h-8 text-orange-500 mb-4 mx-auto" />
            <h3 className="font-semibold text-lg mb-2">Génération Auto</h3>
            <p className="text-sm text-gray-600">
              Recherche automatique d'actualités business et génération de carrousels 8 slides avec style personnalisé
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg border border-blue-100">
            <TrendingUp className="w-8 h-8 text-blue-500 mb-4 mx-auto" />
            <h3 className="font-semibold text-lg mb-2">Apprentissage Continu</h3>
            <p className="text-sm text-gray-600">
              Le système s'améliore automatiquement en analysant vos feedbacks pour produire des copies de plus en plus percutantes
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg border border-purple-100">
            <History className="w-8 h-8 text-purple-500 mb-4 mx-auto" />
            <h3 className="font-semibold text-lg mb-2">Historique & Analytics</h3>
            <p className="text-sm text-gray-600">
              Suivez la qualité de vos carrousels au fil du temps et visualisez la progression de l'IA
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-12">
          <Link href="/history">
            <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white">
              <History className="w-5 h-5 mr-2" />
              Voir l'historique
            </Button>
          </Link>
          <Button size="lg" variant="outline" asChild>
            <a href="https://make.com" target="_blank" rel="noopener noreferrer">
              Configurer Make.com
            </a>
          </Button>
        </div>

        <div className="mt-12 p-6 bg-white/60 backdrop-blur rounded-xl border border-gray-200">
          <h2 className="font-semibold text-lg mb-3">Comment ça marche ?</h2>
          <ol className="text-left text-sm text-gray-600 space-y-2 max-w-2xl mx-auto">
            <li><strong>1.</strong> Make.com déclenche le webhook toutes les 2 heures</li>
            <li><strong>2.</strong> Le système recherche automatiquement une actualité business récente</li>
            <li><strong>3.</strong> Génération d'un carrousel 8 slides avec storytelling dramatique</li>
            <li><strong>4.</strong> Upload sur S3 et publication automatique sur Instagram</li>
            <li><strong>5.</strong> Vous donnez un feedback, l'IA s'améliore progressivement</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
