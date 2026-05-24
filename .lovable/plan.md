## מטרה
לאפשר לכל המלל באפליקציה להופיע בהתאם למגדר שהמשתמש/ת בחר/ה (זכר/נקבה), כולל תוכן ארוך, תפילות, משימות והודעות.

## איך זה יעבוד

### 1. בחירת מגדר בהרשמה (חובה)
- בטופס ההרשמה ב-`src/pages/Auth.tsx` תתווסף בחירה בין "אישה" / "גבר" (RadioGroup) — חובה לבחור.
- המגדר נשמר ב-`profiles.gender` (העמודה כבר קיימת) דרך `raw_user_meta_data` ועדכון ה-trigger `handle_new_user` שיכלול גם את ה-gender.
- משתמשים קיימים שאין להם מגדר — `GenderSelectDialog` הקיים ימשיך לבקש מהם לבחור בכניסה.

### 2. תשתית — הוק `useGender`
קובץ חדש `src/hooks/useGender.tsx`:
```ts
export function useGender() {
  const { profile } = useAuth();
  const isFemale = profile?.gender !== "male"; // ברירת מחדל נקבה
  // g("נקבה", "זכר") — בוחר נוסח לפי המגדר
  const g = (female: string, male: string) => isFemale ? female : male;
  return { isFemale, g };
}
```

### 3. החלפת טקסטים בקוד
מעבר על כל הקבצים שיש בהם מלל בעברית והחלפה ל-`g("…","…")`. הקבצים העיקריים:

**רכיבי UI ראשיים** (עדיפות גבוהה):
- `Auth.tsx`, `MainMenu.tsx`, `TopNav.tsx`, `UserMenu.tsx`, `HeroSection.tsx`
- `DailyMission.tsx`, `DailyCompanion.tsx`, `DailyLearning.tsx`, `DailyPrayers.tsx`, `DailyVerseModal.tsx`
- `PersonalizedBanner.tsx`, `PersonalPrayer.tsx`, `MotivationBanner.tsx`, `TodayReminderBanner.tsx`
- `GratitudeJournal.tsx`, `MiraclesBook.tsx`, `PrayerWall.tsx`, `Segulot.tsx`
- `BedtimeMode.tsx`, `CandleLighting.tsx`, `HebrewCalendar.tsx`, `HalachotSection.tsx`, `HalachaChat.tsx`
- `SefiratHaOmer.tsx`, `SefiratTahara.tsx`, `RoshChodesh.tsx`, `KisuiRoshBanner.tsx`, `TzitzitBanner.tsx`
- `StrengthChallenges.tsx`, `SevenDayJourney.tsx`, `AchievementsWheel.tsx`, `StreakBadge.tsx`
- `FeedbackButton.tsx`, `InstallAppBanner.tsx`, `NotificationsBell.tsx`, `GenderSelectDialog.tsx`
- `pages/Index.tsx`, `pages/Shop.tsx`, `pages/ProductDetail.tsx`, `pages/Terms/Privacy/Accessibility`

**תוכן ארוך (מערכי נתונים)** — שכפול לשתי גרסאות או פונקציה שמחזירה לפי מגדר:
- `src/lib/dailyMissions.ts` — כל המשימות והתיאורים
- `src/lib/dailyVerses.ts` — פסוקים ומסרים יומיים
- `src/lib/journeys.ts` — מסעות 7 ימים (כותרות, משימות, ברכות)
- `src/lib/reminderGuides.ts` — מדריכי תזכורות
- `src/lib/bedtimeShema.ts` — נוסחי קריאת שמע על המיטה (כבר יש הפרדה גברים/נשים בחלקים, נשלים)
- `src/lib/dailyMissions.ts` שמשתמש כבר ב-gender — להרחיב

**הודעות מערכת**:
- כל ה-`toast({...})` בקוד — לעבור עליהם
- הודעות push בפונקציות edge (`send-push-reminders`) — אלו רצות בשרת; נוסיף את ה-gender לטבלת התזכורות או נקרא מ-profiles בעת השליחה

### 4. ברירת מחדל
כפי שביקשת — אם משתמש קיים לא בחר עדיין מגדר, יוצג לו `GenderSelectDialog` (כבר קיים) ועד שיבחר — נשתמש בלשון נקבה כברירת מחדל.

## הערות חשובות
- **זו עבודה ארוכה מאוד.** מדובר במאות מחרוזות טקסט בעשרות קבצים. אני אעבוד בשלבים ואדווח התקדמות.
- **מומלץ לפצל לשלבים** כדי שתוכלי לבדוק תוך כדי:
  - **שלב 1**: תשתית (hook + הרשמה עם מגדר חובה + עדכון trigger)
  - **שלב 2**: ממשק ראשי (תפריטים, ניווט, באנרים, כפתורים)
  - **שלב 3**: רכיבי משימות יומיות ותפילות
  - **שלב 4**: תוכן ארוך (lib files — verses, journeys, missions)
  - **שלב 5**: הודעות toast והודעות push
- אני ממליץ לאשר את התוכנית ולהתחיל משלב 1 — אחרי שתאשרי שזה עובד נמשיך הלאה.
