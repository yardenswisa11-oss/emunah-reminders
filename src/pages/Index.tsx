import HeroSection from "@/components/HeroSection";
import SefiratHaOmer from "@/components/SefiratHaOmer";
import ParashatHashavua from "@/components/ParashatHashavua";
import RoshChodesh from "@/components/RoshChodesh";
import RemindersSection from "@/components/RemindersSection";
import Segulot from "@/components/Segulot";
import SefiratTahara from "@/components/SefiratTahara";
import HalachotSection from "@/components/HalachotSection";
import PidyonTzedaka from "@/components/PidyonTzedaka";
import Footer from "@/components/Footer";
import UserMenu from "@/components/UserMenu";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-primary/20 px-4 py-2 flex justify-end">
        <UserMenu />
      </header>
      <HeroSection />
      <SefiratHaOmer />
      <ParashatHashavua />
      <RoshChodesh />
      <SefiratTahara />
      <HalachotSection />
      <RemindersSection />
      <Segulot />
      <PidyonTzedaka />
      <Footer />
    </div>
  );
};

export default Index;
