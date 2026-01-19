import { AgentRegisterForm } from "@/components/auth/AgentRegisterForm";
import { MapPin } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Become a Tour Guide - Travel Agentic",
  description: "Register as a tour guide on Travel Agentic",
};

export default function AgentRegisterPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-background to-muted/20 p-4 py-12">
      <Link href="/" className="flex items-center gap-2 mb-8">
        <MapPin className="h-8 w-8 text-primary" />
        <span className="text-2xl font-bold">Travel Agentic</span>
      </Link>
      <AgentRegisterForm />
    </div>
  );
}
