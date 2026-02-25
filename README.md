# Urim Choir Community

This app uses:
- Vite + React frontend
- Firebase Authentication / Firestore
- Cloudinary for media file storage (free plan)
- EmailJS OTP code for signup verification

## 1. Local setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` from `.env.example` and set:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_ADMIN_PROMO_CODE` (optional)
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`
- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`

3. Run:
```bash
npm run dev
```

## 2. Firebase hosting deploy (Spark/free supported)

1. Login:
```bash
npx firebase-tools login
```

2. Build:
```bash
npm run build
```

3. Deploy hosting:
```bash
npx firebase-tools deploy --only hosting
```

## 3. Required Firebase console settings

1. Authentication -> Sign-in method:
- Enable `Email/Password`

2. Authentication -> Settings -> Authorized domains:
- Add your Firebase Hosting domain

3. Firestore:
- Create database

4. Cloudinary:
- Create a free account
- Create an unsigned upload preset
- Put cloud name + preset into env vars

5. EmailJS:
- Create free EmailJS account
- Create email service and OTP template
- Put service/template/public key into env vars

## Auth behavior

- Sign up sends OTP code to email.
- Account is created only after OTP is verified.
