# SI AMIGO – האתר הרשמי של נעם דוד

אתר תדמית בעברית מלאה ובתמיכה ב-RTL, בנוי ב-HTML5, CSS3 ו-JavaScript ES6+. המערכת משתמשת ב-Supabase לאימות, מסד נתונים, אחסון וקבלת פניות.

## מבנה

- דפים ציבוריים: `index.html`, `about.html`, `services.html`, `portfolio.html`, `gallery.html`, `videos.html`, `news.html`, `article.html`, `contact.html`
- חשבון משתמש: `login.html`, `register.html`, `profile.html`
- ניהול: `admin.html`
- עיצוב: `css/style.css`
- לוגיקה: `js/app.js`, `js/auth.js`, `js/portfolio.js`, `js/gallery.js`, `js/contact.js`, `js/news.js`, `js/admin.js`
- Backend: `supabase/schema.sql`, `supabase/functions/contact-notify/index.ts`

## התקנה מהירה

1. צרו פרויקט חדש ב-[Supabase](https://supabase.com).
2. ב-SQL Editor הריצו את `supabase/schema.sql`.
3. פתחו `js/supabase-config.js` והחליפו את:
   - `supabaseUrl` בכתובת הפרויקט.
   - `supabaseAnonKey` במפתח ה-Anon הציבורי.
   - `whatsappNumber` במספר מלא ללא סימנים, לדוגמה `972501234567`.
   - `siteUrl` בכתובת האתר המפורסם.
4. העלו את כל הקבצים לאחסון סטטי (Netlify/Vercel/GitHub Pages). אין צורך בשרת Node.

## יצירת מנהל ראשון

1. פתחו את `register.html` והרשמו.
2. אשרו את כתובת המייל.
3. ב-Supabase, עברו ל-Authentication > Users והעתיקו את UUID של החשבון.
4. ב-SQL Editor הריצו:

```sql
insert into public.admin_users(user_id, role)
values ('UUID_OF_ADMIN', 'admin');
```

5. פתחו `admin.html` והתחברו.

ההרשאות נבדקות בשרת באמצעות RLS ופונקציית `is_admin()`. הסתרת כפתורים אינה משמשת כהגנה.

## פונקציית יצירת קשר

הטופס קורא ל-Edge Function `contact-notify`, שמכניסה את ההודעה באמצעות Service Role ושולחת התראה במייל.

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set RESEND_API_KEY=YOUR_RESEND_API_KEY ADMIN_EMAIL=admin@example.com
supabase functions deploy contact-notify --no-verify-jwt
```

הפונקציה כוללת בדיקות שדות והגנה מפני honeypot. לשימוש ב-Resend יש לאמת דומיין ולהחליף את ה-from בכתובת מאומתת.

## אימות מייל ושחזור סיסמה

ב-Supabase Dashboard:

- Authentication > URL Configuration: הגדירו Site URL לכתובת האתר.
- הוסיפו את כתובת האתר ל-Redirect URLs.
- Authentication > Email Templates: התאימו את תבניות Confirm Signup ו-Reset Password.
- אפשרו Email confirmations.

האימיילים נשלחים דרך Supabase Auth. ניתן להגדיר SMTP מותאם אישית.

## Storage

`schema.sql` יוצר את buckets:

- `avatars`: תמונות פרופיל, עד 3MB.
- `media`: תמונות וסרטונים, עד 10MB.

המדיה הציבורית ניתנת לצפייה; העלאה לניהול מוגבלת למנהלים.

## פרסום לאינטרנט

האתר הוא סטטי, ולכן ניתן לפרסם אותו ב-Netlify, Vercel או GitHub Pages.

- Netlify/Vercel: גררו את התיקייה או חברו את המאגר. Build command: ריק. Publish directory: `/`.
- GitHub Pages: הפעילו Pages מהענף הראשי, תיקיית `/`.
- לאחר פרסום, עדכנו `siteUrl`, `robots.txt`, `sitemap.xml` ו-Redirect URLs ב-Supabase.

## אבטחה

- מפתחות frontend מכילים רק את ה-Anon Key.
- לעולם אל תחשפו את `SUPABASE_SERVICE_ROLE_KEY` בקוד דפדפן.
- RLS מגביל קריאה וכתיבה לפי משתמש ומנהל.
- פניות נשמרות דרך Edge Function בלבד.
- העלאת קבצים מוגבלת לפי סוג וגודל.
- כל תוכן שנוצר על ידי משתמש מוצג עם escape בצד הדפדפן.
- יש להוסיף בדיקות אבטחה ותיקון תלות לפני פרודקשן.

## בדיקה לפני פרסום

1. בדקו את כל הקישורים והכפתורים במחשב ובמובייל.
2. בדקו הרשמה, אימות מייל, התחברות, שחזור סיסמה והפרופיל.
3. בדקו הוספה/עריכה/מחיקה של פרויקטים ומדיה כמנהל.
4. שלחו פנייה וודאו שהודעה נשמרת ומייל נשלח.
5. בדקו שהמשתמש שאינו מנהל אינו יכול לגשת לנתוני ניהול.
