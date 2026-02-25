const { onRequest } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const { Resend } = require('resend');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getOtpDocId(email) {
  return Buffer.from(normalizeEmail(email)).toString('base64url');
}

function randomOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function hashOtp(email, otp) {
  return crypto
    .createHash('sha256')
    .update(`${normalizeEmail(email)}:${String(otp)}`)
    .digest('hex');
}

exports.sendOtp = onRequest({ cors: true, region: 'us-central1' }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    const otp = randomOtp();
    const now = Date.now();
    const expiresAtMs = now + OTP_TTL_MS;
    const docId = getOtpDocId(email);

    await db.collection('otpCodes').doc(docId).set({
      email,
      codeHash: hashOtp(email, otp),
      attempts: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromMillis(expiresAtMs)
    });

    logger.info('OTP generated', { email, expiresAtMs });

    const resendKey = process.env.RESEND_API_KEY || '';
    if (resendKey) {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: 'Urim Choir <onboarding@resend.dev>',
        to: email,
        subject: 'Your Urim Choir Verification Code',
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #059669;">Urim Choir Community</h2>
            <p>Hello,</p>
            <p>Your verification code is:</p>
            <div style="font-size: 32px; font-weight: bold; letter-spacing: 5px; padding: 20px; background: #f3f4f6; border-radius: 10px; text-align: center; margin: 20px 0;">
              ${otp}
            </div>
            <p>This code expires in 10 minutes.</p>
          </div>
        `
      });

      res.json({ message: 'OTP sent successfully to your email' });
      return;
    }

    res.json({
      message: 'OTP generated (simulation mode)',
      debug_otp: otp,
      warning: 'RESEND_API_KEY is not configured. Email was not sent.'
    });
  } catch (error) {
    logger.error('sendOtp failed', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

exports.verifyOtp = onRequest({ cors: true, region: 'us-central1' }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const email = normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || '').trim();
    if (!email || !otp) {
      res.status(400).json({ error: 'Email and OTP are required' });
      return;
    }

    const docRef = db.collection('otpCodes').doc(getOtpDocId(email));
    const snap = await docRef.get();

    if (!snap.exists) {
      res.status(400).json({ error: 'No OTP found for this email' });
      return;
    }

    const data = snap.data();
    const expiresAtMs = data?.expiresAt?.toMillis ? data.expiresAt.toMillis() : 0;
    const attempts = Number(data?.attempts || 0);

    if (!expiresAtMs || expiresAtMs < Date.now()) {
      await docRef.delete();
      res.status(400).json({ error: 'OTP expired' });
      return;
    }

    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      await docRef.delete();
      res.status(429).json({ error: 'Too many attempts. Request a new OTP.' });
      return;
    }

    const submittedHash = hashOtp(email, otp);
    if (submittedHash !== data?.codeHash) {
      await docRef.update({ attempts: attempts + 1 });
      res.status(400).json({ error: 'Invalid OTP' });
      return;
    }

    await docRef.delete();
    res.json({ success: true });
  } catch (error) {
    logger.error('verifyOtp failed', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});
