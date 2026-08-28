import { CommunityCta } from "@/components/home/CommunityCta";
import { ComparisonSection } from "@/components/home/ComparisonSection";
import { FaqSection } from "@/components/home/FaqSection";
import { FeaturedCourses } from "@/components/home/FeaturedCourses";
import { FinalCta } from "@/components/home/FinalCta";
import { FutureRoadmapSection } from "@/components/home/FutureRoadmapSection";
import { GlobalLearners } from "@/components/home/GlobalLearners";
import { HomeBlogsSection } from "@/components/home/HomeBlogsSection";
import { HomeExploreCatalog } from "@/components/home/HomeExploreCatalog";
import { HomeHero } from "@/components/home/HomeHero";
import { MajorProgramsSection } from "@/components/home/MajorProgramsSection";
import { PartnersMarquee } from "@/components/home/PartnersMarquee";
import { QualitySection } from "@/components/home/QualitySection";
import { StudentReels } from "@/components/home/StudentReels";
import { TeachersSection } from "@/components/home/TeachersSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

export default function HomePage() {
  return (
    <main id="top">
      <HomeHero />
      <PartnersMarquee />
      <HomeExploreCatalog />
      <MajorProgramsSection />
      <StudentReels />
      <FutureRoadmapSection />
      <FeaturedCourses />
      <TeachersSection />
      <CommunityCta />
      <GlobalLearners />
      <QualitySection />
      <TestimonialsSection />
      <ComparisonSection />
      <FaqSection />
      <HomeBlogsSection />
      <FinalCta />
    </main>
  );
}
