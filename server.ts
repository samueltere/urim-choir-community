import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";
import { Resend } from 'resend';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

  app.use(express.json());

  // Mock OTP storage (in production use Redis or a DB)
  const otps = new Map<string, { code: string; expires: number }>();

  // API Route for sending OTP
  app.post("/api/auth/send-otp", async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otps.set(email, { code: otp, expires: Date.now() + 10 * 60 * 1000 });

    console.log(`[OTP DEBUG] Sending OTP ${otp} to ${email}`);
    
    if (resend) {
      try {
        await resend.emails.send({
          from: 'Urim Choir <onboarding@resend.dev>',
          to: email,
          subject: 'Your Urim Choir Verification Code',
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #059669;">Urim Choir Community</h2>
              <p>Hello,</p>
              <p>Your verification code for the Urim Choir app is:</p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 5px; padding: 20px; background: #f3f4f6; border-radius: 10px; text-align: center; margin: 20px 0;">
                ${otp}
              </div>
              <p>This code will expire in 10 minutes.</p>
              <p>If you didn't request this code, please ignore this email.</p>
            </div>
          `
        });
        res.json({ message: "OTP sent successfully to your email" });
      } catch (error: any) {
        console.error("Resend error:", error);
        res.status(500).json({ error: "Failed to send email. Please check server logs." });
      }
    } else {
      res.json({ 
        message: "OTP generated (Simulation Mode)", 
        debug_otp: otp,
        warning: "RESEND_API_KEY is not configured. Email was not actually sent. Check server logs or use the code above for testing." 
      });
    }
  });

  // API Route for verifying OTP
  app.post("/api/auth/verify-otp", (req, res) => {
    const { email, otp } = req.body;
    const record = otps.get(email);

    if (!record) return res.status(400).json({ error: "No OTP found for this email" });
    if (record.expires < Date.now()) {
      otps.delete(email);
      return res.status(400).json({ error: "OTP expired" });
    }
    if (record.code !== otp) return res.status(400).json({ error: "Invalid OTP" });

    otps.delete(email);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
