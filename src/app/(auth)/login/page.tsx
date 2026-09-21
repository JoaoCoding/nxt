import type { Metadata } from "next";
import { SignInForm } from "@/components/store/sign-in-form";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Connexion",
  description: "Connectez-vous à votre compte NXT.",
  path: "/login",
  seo: { noIndex: true },
});

export default function LoginPage() {
  return <SignInForm />;
}
