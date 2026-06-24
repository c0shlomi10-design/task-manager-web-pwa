# מנהל משימות – PWA

אפליקציית ווב מתקדמת (Progressive Web App) לניהול משימות בעברית.
זהו הקליינט השלישי לאותו backend (לצד אפליקציית שולחן ב‑PyQt5 ואפליקציית אנדרואיד ב‑Compose).

**Stack:** React 18 · TypeScript (strict) · Vite 5 · Material‑UI v6 (RTL) · Zustand · Axios · vite‑plugin‑pwa · @dnd-kit · html5-qrcode

**Drag & Drop:** מבוסס על [@dnd-kit](https://dndkit.com/) ולא על react-beautiful-dnd (שאינו מתוחזק יותר). dnd-kit תומך ב-touch + keyboard + accessibility מהקופסה ומתאים יותר ל-RTL.

**התראות / Reminders:** ההתראות מבוססות `new Notification(...)` מתוך הלשונית. הן יופעלו רק כשהאפליקציה פתוחה בדפדפן. push-notifications ברקע (לשונית סגורה / מסך נעול) דורש FCM + VAPID + service-worker push handler — לא יושם כאן בכוונה כדי לשמור על פשטות.

---

## תכונות

- ממשק בעברית מלא עם RTL נכון (stylis‑plugin‑rtl + emotion cache)
- התחברות JWT עם טיפול ב‑cold start של Render (חיווי "מתחבר... עד דקה בפעם הראשונה")
- ניהול משימות: יצירה, סימון כבוצע, מחיקה, החלפת "להיום"
- סינון לפי: הכל / להיום / דחוף / בוצע
- 7 פרויקטים מוגדרים מראש
- 3 רמות דחיפות (נמוך / בינוני / דחוף)
- מצב כהה ובהיר (מתחלף ב‑Toolbar)
- **PWA** – ניתן להתקין במכשיר, עובד אופליין עם מטמון של המשימות האחרונות
- Snackbar "מציג גרסה מקומית - אין חיבור" כשהבקשה נכשלת והמטמון קיים
- עדכון אוטומטי של Service Worker עם הצעת רענון

---

## הרצה מקומית

```bash
cd Web_PWA
npm install
npm run dev
```

Vite יציג URL (ברירת מחדל `http://localhost:5173`). פתח בדפדפן.

### משתני סביבה (אופציונלי)

צור `.env.local` (לא נכנס לגיט) אם רוצים backend אחר:

```env
VITE_BACKEND_URL=https://task-manager-backend-ob4t.onrender.com
```

ברירת המחדל מצביעה על השרת ב‑Render.

---

## בנייה

```bash
npm run build
```

הפלט יישמר ב‑`dist/`. הוא תיקייה סטטית מוכנה לפריסה לכל CDN.

תצוגה מקדימה של הבנייה:

```bash
npm run preview
```

---

## פריסה

### Vercel (מומלץ)

**אופציה 1 – דרך הדפדפן (one-click):**
1. דחוף את התיקייה לרפו ב‑GitHub
2. היכנס ל‑[vercel.com](https://vercel.com/new), בחר את הרפו
3. Framework Preset: **Vite**. Vercel יזהה אוטומטית `npm run build` ו‑`dist/`
4. Deploy

**אופציה 2 – CLI:**

```bash
npm i -g vercel
vercel deploy --prod
```

### Netlify

**Drag & drop:**
1. `npm run build`
2. גרור את תיקיית `dist/` ל‑[app.netlify.com/drop](https://app.netlify.com/drop)

**CLI:**

```bash
npm i -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

### חשוב: SPA routing

אם הפריסה מחזירה 404 בכניסה לנתיב כמו `/tasks` ברענון – צריך rewrite. ל‑Vercel/Netlify זה מטופל אוטומטית עם framework detection. אם לא, הוסף:

**`vercel.json`:**
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
```

**`public/_redirects`** (Netlify):
```
/* /index.html 200
```

---

## התקנה כ‑PWA

לאחר הפריסה ל‑HTTPS:

- **Chrome / Edge דסקטופ:** סמל "התקן" יופיע ב‑URL bar (משמאל לסמל הכוכבים), או דרך התפריט → "התקן את האפליקציה"
- **Edge:** Apps → "Install this site as an app"
- **iOS Safari:** Share → "Add to Home Screen"
- **Android Chrome:** התפריט → "Add to Home Screen" / יוצג באנר התקנה אוטומטי לאחר מספר ביקורים

---

## ארכיטקטורה

```
src/
├── api/              # axios client + endpoints
│   ├── client.ts     # base axios instance, JWT interceptor, 401 handler
│   ├── auth.ts       # login/register/me/logout
│   ├── tasks.ts      # CRUD + normalization
│   └── errors.ts     # ApiError + extractor
├── components/
│   ├── Login/        # LoginScreen
│   ├── Tasks/        # TasksScreen, TaskCard, FilterChips, StatCard, AddTaskDialog
│   ├── Layout/       # AppHeader
│   └── common/       # ProtectedRoute, EmptyState
├── constants/        # projects, urgency mappings
├── hooks/            # useColdStartHint, useThemeMode
├── store/            # Zustand: authStore, tasksStore
├── theme/            # MUI theme builder + RTL cache
└── types/            # TS types
```

### בחירות עיצוב

- **Zustand במקום Redux:** הסטור פשוט, אין צורך ב‑boilerplate.
- **localStorage כ‑offline cache:** מפתחות עם prefix `tm_` (`tm_token`, `tm_user`, `tm_tasks_cache`, `tm_theme_mode`).
- **401 → kick to /login:** ה‑interceptor של axios מנקה את הטוקן וזורק אירוע `auth:logout` ש‑`App.tsx` מאזין לו ומנווט.
- **Render cold start:** timeout של 60 שניות + רמז ויזואלי אחרי 3 שניות.
- **FAB משמאל למטה:** בRTL זה הצד "השני" (הקרוב ליד הימנית) – חוויה טבעית למשתמשי עברית ימניים.
- **Service Worker:** Network‑first ל‑`/tasks`, fallback למטמון. גופנים ב‑CacheFirst.

---

## אייקונים

קבצי האייקונים שנוצרו (`public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/apple-touch-icon.png`) הם **placeholders** שנוצרו אוטומטית עם לוגו פשוט (וי לבן על רקע סגול).

לאייקונים באיכות פרודקשן, מומלץ:
1. צור לוגו יפה (Figma / Canva)
2. השתמש ב‑[realfavicongenerator.net](https://realfavicongenerator.net/) כדי לייצר את כל המידות
3. החלף את הקבצים בתיקיית `public/`

---

## הערות

- **הרשמה:** אין UI להרשמה ב‑PWA. הרשם דרך אפליקציית השולחן או דרך Swagger UI של ה‑backend ב‑`/docs`.
- **תאימות:** דורש דפדפן מודרני שתומך ב‑ES2020 (כל הדפדפנים המודרניים מ‑2020 ואילך).
- **Cold start:** ההתחברות הראשונה אחרי 15 דקות של חוסר פעילות בשרת תיקח 30‑60 שניות. אחר כך מהיר.

---

## פקודות

| פקודה | תיאור |
|------|------|
| `npm run dev` | Vite dev server עם HMR |
| `npm run build` | בניית פרודקשן ל‑`dist/` |
| `npm run preview` | תצוגה מקדימה של ה‑build |
| `npm run lint` | ESLint |
