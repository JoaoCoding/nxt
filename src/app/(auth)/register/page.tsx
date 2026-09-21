import type { Metadata } from "next";
import { SignUpForm } from "@/components/store/sign-up-form";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Créer un compte",
  description: "Créez votre compte NXT pour suivre vos commandes et accéder aux drops en avant-première.",
  path: "/register",
  seo: { noIndex: true },
});

export default function RegisterPage() {
  return <SignUpForm />;
}
