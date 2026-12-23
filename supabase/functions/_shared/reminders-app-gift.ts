/** The reminders app has its own page; the site root belongs to the shop. */
export function remindersAppGiftUrl(siteUrl: string): string {
  return new URL('/app', siteUrl).href;
}

export function remindersAppGift(siteUrl: string) {
  const url = remindersAppGiftUrl(siteUrl);
  return {
    html: `<div style="margin-top:28px;padding:20px 16px;border-top:1px solid #f0e6c8;text-align:center;">
      <h2 style="margin:0 0 10px;color:#b8860b;font-size:20px;">🎁 מתנה מאיתנו: אפליקציה דתית בחינם</h2>
      <p style="margin:0 0 16px;color:#444;font-size:14px;line-height:1.7;">אפליקציית התזכורות של באמונה שלמה — תפילות, ברכות ותזכורות לרגעים החשובים שלך. ללא עלות.</p>
      <a href="${url}" style="display:inline-block;background:#b8860b;color:#fff;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">לאפליקציית התזכורות בחינם</a>
      <p style="margin:12px 0 0;color:#666;font-size:12px;">פתחי את הקישור בטלפון להתקנה. אפשר גם להשתמש באפליקציה ללא התקנה.</p>
    </div>`,
    text: `מתנה מאיתנו: אפליקציית התזכורות הדתית של באמונה שלמה בחינם.\nפתחי בטלפון לשימוש ולהתקנה: ${url}`,
  };
}