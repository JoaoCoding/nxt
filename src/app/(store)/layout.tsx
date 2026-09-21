import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CountdownBanner } from "@/components/store/countdown-banner";
import { CartUIProvider } from "@/components/store/cart-ui";
import { getBannerCountdown } from "@/modules/content/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const bannerCountdown = await getBannerCountdown();

  return (
    <CartUIProvider>
      <Header />
      {bannerCountdown && <CountdownBanner event={bannerCountdown} />}
      <main className="flex-1">{children}</main>
      <Footer />
    </CartUIProvider>
  );
}
