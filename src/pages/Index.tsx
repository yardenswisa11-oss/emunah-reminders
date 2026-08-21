import { SeoHelmet } from "@/components/SeoHelmet";
import HeroSection from "@/components/HeroSection";
import TodayReminderBanner from "@/components/TodayReminderBanner";
import InstallAppBanner from "@/components/InstallAppBanner";
import DailyCompanion from "@/components/DailyCompanion";
import DailyStrengtheningBanner from "@/components/DailyStrengtheningBanner";
import PrayerTimes from "@/components/PrayerTimes";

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

import KisuiRoshBanner from "@/components/KisuiRoshBanner";
import PersonalizedBanner from "@/components/PersonalizedBanner";


import DailyLearning from "@/components/DailyLearning";
import AchievementsWheel from "@/components/AchievementsWheel";

import DailyVerseModal from "@/components/DailyVerseModal";
import PrayerWall from "@/components/PrayerWall";
import JournalsHub from "@/components/JournalsHub";
import BedtimeMode from "@/components/BedtimeMode";
import RemindersHighlightBanner from "@/components/RemindersHighlightBanner";
import SevenDayJourney from "@/components/SevenDayJourney";

import { useEffect } from "react";
import { scrollToSectionAfterLayoutSettles } from "@/lib/scrollToSection";

const Index = () => {
  useEffect(() => {
    const scrollToHashSection = () => {
      if (!window.location.hash) return;

      const id = window.location.hash.slice(1);
      scrollToSectionAfterLayoutSettles(id);
    };

    window.requestAnimationFrame(() => setTimeout(scrollToHashSection, 80));
    window.addEventListener("hashchange", scrollToHashSection);

    return () => window.removeEventListener("hashchange", scrollToHashSection);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SeoHelmet
        title="באמונה שלמה — אפליקציית תזכורות דתיות וניהול אורח חיים יהודי"
        description="אפליקציית תזכורות דתיות עם תפילות יומיות, ברכות, ספירת העומר, פרשת השבוע, ראש חודש, סגולות, הלכות, תזכורות לתפילה ועוד. ניהול אורח חיים יהודי במקום אחד."
        path="/"
      />
      <TopNav />
      
      <InstallAppBanner />
      <main className="scroll-smooth">
        {/* 1. Hero — עמוד ראשי המסביר על האפליקציה */}
        <section id="hero"><HeroSection /></section>
        {/* PersonalizedBanner (כיסויי ראש) הוסר זמנית — עדיין נגיש דרך /shop ו-/admin/products */}

        {/* 2. שערי הקודש — ניווט מהיר */}
        <QuickNav />

        {/* 3. הלב של האפליקציה — הגדרות תזכורות */}
        <section id="reminders" className="scroll-mt-24"><RemindersSection /></section>
        <TodayReminderBanner />

        {/* 4. חיזוק יומי מסיפורי צדיקים — באנר ראשי */}
        <DailyStrengtheningBanner />

        {/* 5. זמני תפילה */}
        <section id="prayer-times" className="scroll-mt-24"><PrayerTimes /></section>


        {/* 4. ליווי יומי */}
        <section id="daily-companion" className="scroll-mt-24"><DailyCompanion /></section>
        <section id="daily-learning" className="scroll-mt-24"><DailyLearning /></section>

        {/* יומנים, קיר תפילה ומסע */}
        <JournalsHub />
        <PrayerWall />

        {/* תוכן תורני */}
        <HalachaChat />
        <section id="torah-lessons" className="scroll-mt-24"><TorahLessons /></section>
        <section id="halachot" className="scroll-mt-24"><HalachotSection /></section>

        {/* שבת ומועדים */}
        <section id="candles" className="scroll-mt-24"><CandleLighting /></section>
        <section id="parasha" className="scroll-mt-24"><ParashatHashavua /></section>
        <section id="rosh-chodesh" className="scroll-mt-24"><RoshChodesh /></section>
        <section id="omer" className="scroll-mt-24"><SefiratHaOmer /></section>
        <section id="tahara" className="scroll-mt-24"><SefiratTahara /></section>
        <section id="calendar" className="scroll-mt-24"><HebrewCalendar /></section>

        {/* רצף, סגולות ופדיון */}
        <section id="streak-wheel" className="scroll-mt-24"><AchievementsWheel /></section>
        <section id="segulot" className="scroll-mt-24"><Segulot /></section>
        <section id="pidyon" className="scroll-mt-24"><PidyonTzedaka /></section>

        {/* מצב לילה בסוף */}
        <BedtimeMode />
      </main>
      <DailyVerseModal />
      <Footer />
    </div>
  );
};

export default Index;
