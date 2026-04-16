import HeroSection from "@/components/HeroSection";
import SefiratHaOmer from "@/components/SefiratHaOmer";
import ParashatHashavua from "@/components/ParashatHashavua";
import RoshChodesh from "@/components/RoshChodesh";
import RemindersSection from "@/components/RemindersSection";
import Segulot from "@/components/Segulot";
import SefiratTahara from "@/components/SefiratTahara";
import HalachotSection from "@/components/HalachotSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      <SefiratHaOmer />
      <ParashatHashavua />
      <RoshChodesh />
      <SefiratTahara />
      <HalachotSection />
      <RemindersSection />
      <Segulot />
      <Footer />
    </div>
  );
};

export default Index;
