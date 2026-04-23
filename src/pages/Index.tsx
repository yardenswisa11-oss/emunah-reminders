import HeroSection from "@/components/HeroSection";
import MotivationBanner from "@/components/MotivationBanner";
import DailyPrayers from "@/components/DailyPrayers";
import SefiratHaOmer from "@/components/SefiratHaOmer";
import ParashatHashavua from "@/components/ParashatHashavua";
import RoshChodesh from "@/components/RoshChodesh";
import RemindersSection from "@/components/RemindersSection";
import Segulot from "@/components/Segulot";
import SefiratTahara from "@/components/SefiratTahara";
import HalachotSection from "@/components/HalachotSection";
import PidyonTzedaka from "@/components/PidyonTzedaka";
import TorahLessons from "@/components/TorahLessons";
import HebrewCalendar from "@/components/HebrewCalendar";
import Footer from "@/components/Footer";
import TopNav from "@/components/TopNav";
import QuickNav from "@/components/QuickNav";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="scroll-smooth">
        <section id="hero"><HeroSection /></section>
        <MotivationBanner />
        <QuickNav />
        <DailyPrayers />
        <section id="omer"><SefiratHaOmer /></section>
        <section id="parasha"><ParashatHashavua /></section>
        <section id="rosh-chodesh"><RoshChodesh /></section>
        <section id="tahara"><SefiratTahara /></section>
        <section id="halachot"><HalachotSection /></section>
        <section id="torah-lessons"><TorahLessons /></section>
        <section id="reminders"><RemindersSection /></section>
        <section id="calendar"><HebrewCalendar /></section>
        <section id="segulot"><Segulot /></section>
        <section id="pidyon"><PidyonTzedaka /></section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
