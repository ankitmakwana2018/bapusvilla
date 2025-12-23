import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SearchHero } from '@/components/home/SearchHero';
import { PropertyTypes } from '@/components/home/PropertyTypes';
import { FeaturedProperties } from '@/components/home/FeaturedProperties';
import { PopularDestinations } from '@/components/home/PopularDestinations';
import { WhyChooseUs } from '@/components/home/WhyChooseUs';
import { TestimonialsSection } from '@/components/home/TestimonialsSection';
import { CTASection } from '@/components/home/CTASection';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <SearchHero />
        <PropertyTypes />
        <FeaturedProperties />
        <PopularDestinations />
        <WhyChooseUs />
        <TestimonialsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
