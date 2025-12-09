// app/api/send-mail/route.js
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

const requiredEnv = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "MAIL_SERVICE_PASSWORD",
];

requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`⚠ Missing env var: ${key}`);
  }
});

async function createTransporter() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // optional verify on cold start
  // await transporter.verify();
  return transporter;
}

export async function POST(req) {
  try {
    // simple shared password auth
    const passwordHeader = req.headers.get("x-mail-password");
    if (!passwordHeader || passwordHeader !== process.env.MAIL_SERVICE_PASSWORD) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { to, subject, html, text } = body;

    if (!to || !subject || (!html && !text)) {
      return NextResponse.json(
        { message: "Missing fields: to, subject, html or text required" },
        { status: 400 }
      );
    }

    const transporter = await createTransporter();

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject,
      html,
      text,
    });

    return NextResponse.json({ message: "Mail sent" }, { status: 200 });
  } catch (err) {
    console.error("Mail send error:", err);
    return NextResponse.json(
      { message: "Failed to send mail" },
      { status: 500 }
    );
  }
}
