import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import {
  MapPin,
  Headphones,
  Navigation,
  Star,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

const features = [
  {
    icon: MapPin,
    title: "Curated Walking Tours",
    description:
      "Explore handcrafted tours by local experts who know every hidden gem and story.",
  },
  {
    icon: Headphones,
    title: "Professional Audio Guides",
    description:
      "Listen to engaging commentary at each stop, recorded by passionate tour guides.",
  },
  {
    icon: Navigation,
    title: "GPS Navigation",
    description:
      "Never get lost with real-time navigation guiding you from stop to stop.",
  },
  {
    icon: Star,
    title: "Your Pace, Your Time",
    description:
      "Start, pause, or skip ahead whenever you want. No group schedules to follow.",
  },
];

const howItWorks = [
  {
    step: 1,
    title: "Browse Tours",
    description: "Find walking tours in your destination city by theme or location.",
  },
  {
    step: 2,
    title: "Start Your Adventure",
    description: "Navigate to the starting point and begin the tour at your convenience.",
  },
  {
    step: 3,
    title: "Follow the Guide",
    description: "Walk from stop to stop with GPS navigation and listen to audio guides.",
  },
  {
    step: 4,
    title: "Discover & Enjoy",
    description: "Learn fascinating stories and see the city through local eyes.",
  },
];

const agentBenefits = [
  "Create tours with an easy-to-use map editor",
  "Record audio guides directly in your browser",
  "Set your own prices for paid tours",
  "Track earnings and tour analytics",
  "Reach travelers from around the world",
];

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-20 lg:py-32 bg-gradient-to-b from-primary/5 to-background">
          <div className="container px-4 mx-auto">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                Explore Cities with{" "}
                <span className="text-primary">Self-Guided</span> Walking Tours
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8">
                Discover amazing places at your own pace with audio-guided tours
                created by local experts. No groups, no schedules—just you and
                the city.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" asChild>
                  <Link href="/tours">
                    Explore Tours
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/register/agent">Become a Tour Guide</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/30">
          <div className="container px-4 mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                Why Choose Travel Agentic?
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Experience the freedom of exploring on your terms with
                professional-quality tours.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="bg-card p-6 rounded-xl border shadow-sm"
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">How It Works</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Start exploring in just a few simple steps.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {howItWorks.map((item) => (
                <div key={item.step} className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold mx-auto mb-4">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Tour Guides Section */}
        <section className="py-20 bg-primary/5">
          <div className="container px-4 mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold mb-4">
                  Share Your Local Expertise
                </h2>
                <p className="text-muted-foreground mb-6">
                  Are you a tour guide, local expert, or travel enthusiast?
                  Create and monetize your own walking tours. Share your
                  knowledge with travelers from around the world.
                </p>
                <ul className="space-y-3 mb-8">
                  {agentBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
                <Button size="lg" asChild>
                  <Link href="/register/agent">
                    Start Creating Tours
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              <div className="relative">
                <div className="aspect-video bg-muted rounded-xl flex items-center justify-center">
                  <div className="text-center p-8">
                    <MapPin className="h-16 w-16 text-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      Tour creation preview
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20">
          <div className="container px-4 mx-auto">
            <div className="bg-primary rounded-2xl p-8 md:p-12 text-center text-primary-foreground">
              <h2 className="text-3xl font-bold mb-4">
                Ready to Start Exploring?
              </h2>
              <p className="text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
                Join thousands of travelers discovering cities with self-guided
                tours. Sign up free and start your adventure today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" variant="secondary" asChild>
                  <Link href="/register">Create Free Account</Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10"
                  asChild
                >
                  <Link href="/tours">Browse Tours</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-12 mb-16 md:mb-0">
        <div className="container px-4 mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <MapPin className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold">Travel Agentic</span>
              </Link>
              <p className="text-sm text-muted-foreground">
                Self-guided walking tours by local experts.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Explore</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href="/tours" className="hover:text-foreground">
                    All Tours
                  </Link>
                </li>
                <li>
                  <Link href="/tours?category=HISTORICAL" className="hover:text-foreground">
                    Historical
                  </Link>
                </li>
                <li>
                  <Link href="/tours?category=FOOD_DRINK" className="hover:text-foreground">
                    Food & Drink
                  </Link>
                </li>
                <li>
                  <Link href="/tours?category=ART_CULTURE" className="hover:text-foreground">
                    Art & Culture
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">For Guides</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href="/register/agent" className="hover:text-foreground">
                    Become a Guide
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-foreground">
                    Agent Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-foreground">
                    Help Center
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href="/about" className="hover:text-foreground">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-foreground">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-foreground">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} Travel Agentic. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <MobileNav />
    </div>
  );
}
