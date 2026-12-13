import { HeroSection } from "@/components/home/hero-section";
import { BrandStorySection } from "@/components/home/brand-story-section";
import { CuratedCategoriesSection } from "@/components/home/curated-categories-section";
import { ChefPicksSection } from "@/components/home/chef-picks-section";
import { RestaurantAtmosphereSection } from "@/components/home/restaurant-atmosphere-section";
import { OrderStepsSection } from "@/components/home/order-steps-section";
import { CulinaryNewsSection } from "@/components/home/culinary-news-section";

export function HomeContent() {
  return (
    <div className="flex flex-1 flex-col">
      <HeroSection />
      <BrandStorySection />
      <CuratedCategoriesSection />
      <ChefPicksSection />
      <RestaurantAtmosphereSection />
      <OrderStepsSection />
      <CulinaryNewsSection />
    </div>
  );
}
