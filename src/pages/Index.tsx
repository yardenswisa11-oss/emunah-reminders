import HeroSection from "@/components/HeroSection";
import TodayReminderBanner from "@/components/TodayReminderBanner";
import InstallAppBanner from "@/components/InstallAppBanner";
import DailyCompanion from "@/components/DailyCompanion";

import SefiratHaOmer from "@/components/SefiratHaOmer";
import ParashatHashavua from "@/components/ParashatHashavua";
import RoshChodesh from "@/components/RoshChodesh";
import RemindersSection from "@/components/RemindersSection";
import Segulot from "@/components/Segulot";
import SefiratTahara from "@/components/SefiratTahara";
import HalachotSection from "@/components/HalachotSection";
import HalachaChat from "@/components/HalachaChat";
import PidyonTzedaka from "@/components/PidyonTzedaka";
import TorahLessons from "@/components/TorahLessons";
import HebrewCalendar from "@/components/HebrewCalendar";
import Footer from "@/components/Footer";
import TopNav from "@/components/TopNav";
import QuickNav from "@/components/QuickNav";
import CandleLighting from "@/components/CandleLighting";
import CandleLightingFloat from "@/components/CandleLightingFloat";
import KisuiRoshBanner from "@/components/KisuiRoshBanner";
import PersonalizedBanner from "@/components/PersonalizedBanner";


import DailyLearning from "@/components/DailyLearning";
import AchievementsWheel from "@/components/AchievementsWheel";
import DailyMission from "@/components/DailyMission";
import DailyVerseModal from "@/components/DailyVerseModal";
import PrayerWall from "@/components/PrayerWall";
import GratitudeJournal from "@/components/GratitudeJournal";
import BedtimeMode from "@/components/BedtimeMode";
import PersonalPrayer from "@/components/PersonalPrayer";
import SevenDayJourney from "@/components/SevenDayJourney";
import MiraclesBook from "@/components/MiraclesBook";
import { useEffect } from "react";

const Index = () => {
  useEffect(() => {
    if (!window.location.hash) return;

    const id = window.location.hash.slice(1);
    const scrollToHashSection = () => {
      const el = document.getElementById(id);
      if (!el) return;

      const top = el.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top, behavior: "smooth" });
    };

    window.requestAnimationFrame(() => setTimeout(scrollToHashSection, 80));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <CandleLightingFloat />
      <InstallAppBanner />
      <main className="scroll-smooth">
        <section id="hero"><HeroSection /></section>
        <DailyMission />
        <PersonalPrayer />
        <GratitudeJournal />
        <MiraclesBook />
        <SevenDayJourney />
        <section id="reminders" className="scroll-mt-24"><RemindersSection /></section>
        <QuickNav />
        <section id="daily-companion" className="scroll-mt-24"><DailyCompanion /></section>
        {/* Mobile/tablet: wheel directly after challenges */}
        <div className="lg:hidden"><AchievementsWheel /></div>
        <section id="daily-learning" className="scroll-mt-24"><DailyLearning /></section>
        {/* Desktop: wheel after daily learning */}
        <div className="hidden lg:block"><AchievementsWheel /></div>
        <PersonalizedBanner />
        <TodayReminderBanner />
        <HalachaChat />
        <section id="torah-lessons" className="scroll-mt-24"><TorahLessons /></section>
        <section id="candles" className="scroll-mt-24"><CandleLighting /></section>
        
        <section id="omer" className="scroll-mt-24"><SefiratHaOmer /></section>
        <section id="parasha" className="scroll-mt-24"><ParashatHashavua /></section>
        <section id="rosh-chodesh" className="scroll-mt-24"><RoshChodesh /></section>
        <section id="tahara" className="scroll-mt-24"><SefiratTahara /></section>
        <section id="halachot" className="scroll-mt-24"><HalachotSection /></section>
        <section id="calendar" className="scroll-mt-24"><HebrewCalendar /></section>
        <section id="segulot" className="scroll-mt-24"><Segulot /></section>
        <PrayerWall />
        <section id="pidyon" className="scroll-mt-24"><PidyonTzedaka /></section>
      </main>
      <DailyVerseModal />
      <BedtimeMode />
      <Footer />
    </div>
  );
};

export default Index;
