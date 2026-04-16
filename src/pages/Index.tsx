import HeroSection from "@/components/HeroSection";
import SefiratHaOmer from "@/components/SefiratHaOmer";
import RoshChodesh from "@/components/RoshChodesh";
import Segulot from "@/components/Segulot";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      <SefiratHaOmer />
      <RoshChodesh />
      <Segulot />
      <Footer />
    </div>
  );
};

export default Index;
