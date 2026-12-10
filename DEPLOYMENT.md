# CarpCare BD — VS Code থেকে স্থায়ীভাবে অনলাইনে প্রকাশ

বর্তমান preview URL পরীক্ষার জন্য; এটি স্থায়ী production address নয়। নিচের সেটআপে একটি স্থায়ী `*.vercel.app` URL পাবেন। চাইলে পরে নিজের `.com` / `.bd` domain যুক্ত করবেন।

## সহজ ও প্রস্তাবিত ব্যবস্থা

- **অ্যাপ:** Vercel (Next.js-এর জন্য সহজ)
- **Database:** Neon PostgreSQL (managed, production database)
- **Source code:** GitHub repository, VS Code থেকে publish
- **Domain:** প্রথমে Vercel-এর স্থায়ী `*.vercel.app`; custom domain ঐচ্ছিক

## ১. VS Code-এ প্রজেক্ট খুলুন

1. বর্তমান CarpCare BD project folder আপনার computer-এ download/clone করুন।
2. VS Code-এ **File → Open Folder** দিয়ে project folder খুলুন।
3. VS Code-এর **Terminal → New Terminal** খুলুন এবং চালান:

```bash
npm install
```

প্রথমে নিজের computer-এ app চালিয়ে দেখতে:

```bash
npm run dev
```

তারপর browser-এ `http://localhost:3000` খুলুন।

## ২. স্থায়ী PostgreSQL database তৈরি করুন

1. Neon (বা অন্য PostgreSQL provider)-এ account খুলে একটি database তৈরি করুন।
2. Provider-এর **pooled PostgreSQL connection URL** কপি করুন। URL সাধারণত `postgresql://...` দিয়ে শুরু হয় এবং SSL প্রয়োজন।
3. Project root-এ `.env.example` কপি করে `.env.local` নাম দিন। `.env.local` Git-এ যাবে না; `.gitignore` এটি নিরাপদে বাদ রাখে।
4. `.env.local`-এ আপনার আসল `DATABASE_URL` এবং নতুন random `JWT_SECRET` দিন। Fish image/chat AI ব্যবহার করলে নতুন valid API key `GEMINI_API_KEY` অথবা `VISION_API_KEY` হিসেবে দিন।
5. VS Code terminal-এ schema apply করুন:

```bash
npx drizzle-kit push
```

> ⚠️ Production database-এ schema push করার আগে database URL মিলিয়ে নিন এবং গুরুত্বপূর্ণ ডেটার backup নিন।

## ৩. GitHub-এ কোড publish করুন

VS Code-এর **Source Control** আইকন → **Initialize Repository** → পরিবর্তনগুলো commit → **Publish to GitHub**।

অথবা VS Code terminal থেকে GitHub-এ repository তৈরি করে সেটি publish করুন। `.env`, `.env.local`, `.env.production` এবং `vision-key.json` কখনো commit/publish করবেন না — এগুলো `.gitignore`-এ রাখা আছে।

## ৪. Vercel-এ স্থায়ী URL তৈরি করুন

1. Vercel-এ sign in করে **Add New → Project** নির্বাচন করুন।
2. আপনার CarpCare BD GitHub repository import করুন। Next.js framework সাধারণত স্বয়ংক্রিয়ভাবে শনাক্ত হবে।
3. Project-এর **Settings → Environment Variables**-এ নিচের মানগুলো **Production**, **Preview**, এবং প্রয়োজন হলে **Development**-এ যোগ করুন:
   - `DATABASE_URL` — hosted PostgreSQL pooled connection URL
   - `JWT_SECRET` — নতুন, লম্বা random secret
   - `GEMINI_API_KEY` — optional AI key; key কেবল server-side environment variable হিসেবে রাখুন
4. **Deploy** চাপুন। Build সফল হলে Vercel একটি স্থায়ী URL দেবে, যেমন `https://carpcare-bd.vercel.app`। পরবর্তী GitHub push-এ স্বয়ংক্রিয়ভাবে নতুন deployment হবে।

**গুরুত্বপূর্ণ:** Vercel-এর Environment Variables যোগ করার পরে app আবার **Redeploy** করতে হবে। Build log-এ `DATABASE_URL is required` দেখালে variable-টি সঠিক environment-এ যোগ হয়েছে কিনা দেখুন।

## ৫. নিজের domain যুক্ত করা (ঐচ্ছিক)

Vercel Project → **Settings → Domains** → কেনা domain লিখুন → Vercel যে DNS record দেখায় সেটি domain provider-এ যোগ করুন। DNS যাচাই শেষ হলে নিজের domain স্থায়ীভাবে কাজ করবে এবং HTTPS স্বয়ংক্রিয়ভাবে চালু হবে।

## ৬. মোবাইলে অ্যাপের মতো ব্যবহার

Production HTTPS URL Android Chrome-এ খুলে browser menu থেকে **Add to Home screen / Install app** নির্বাচন করুন। এরপর CarpCare BD home screen থেকে খোলা যাবে। অফলাইন ব্যবহারের জন্য প্রথমবার online থাকা অবস্থায় dashboard এবং প্রয়োজনীয় section-গুলো খুলে cache হতে দিন।

## Security checklist

- `.env*` ও `vision-key.json` GitHub-এ publish করবেন না।
- এই project-এ আগে chat-এ দেওয়া AI credential-টি প্রকাশিত হয়েছে; স্থায়ী deployment-এর আগে সেটি **rotate/revoke করে নতুন key** তৈরি করুন।
- Production-এ `JWT_SECRET` অবশ্যই নতুন random secret হবে — example বা local secret ব্যবহার করবেন না।
- Production database URL হবে hosted Neon/Supabase/Railway URL, কখনো `127.0.0.1` নয়।

## এই project-এ deployment-ready করা হয়েছে

- `drizzle.config.ts` এখন `.env.local` / `.env`-এর `DATABASE_URL` ব্যবহার করে; local PostgreSQL hardcode করা নেই।
- `.env.example`-এ শুধু placeholder আছে।
- `.gitignore` environment secrets ও `vision-key.json` বাদ রাখে।
