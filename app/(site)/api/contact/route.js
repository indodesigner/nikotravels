import { NextResponse } from "next/server";
import { sendEmail } from "/utils/sendMail";
import { validate } from "/utils/validate";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;
const ipRequests = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (ipRequests.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipRequests.set(ip, timestamps);
  return false;
}

async function verifyRecaptcha(token) {
  const secretKey = process.env.GOOGLE_RECAPTCHA_SECRET_KEY;
  if (!secretKey) {
    return { valid: true };
  }
  if (!token || typeof token !== "string") {
    return { valid: false, message: "Please complete the reCAPTCHA check." };
  }

  const params = new URLSearchParams({
    secret: secretKey,
    response: token,
  });

  const verifyRes = await fetch(
    "https://www.google.com/recaptcha/api/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    }
  );

  if (!verifyRes.ok) {
    return { valid: false, message: "Could not verify reCAPTCHA." };
  }

  const data = await verifyRes.json();
  if (!data.success) {
    console.warn("reCAPTCHA failed:", data["error-codes"]);
    return {
      valid: false,
      message: "reCAPTCHA verification failed. Please try again.",
    };
  }

  if (typeof data.score === "number" && data.score < 0.5) {
    console.warn("reCAPTCHA low score:", data.score);
    return {
      valid: false,
      message: "Submission blocked by spam protection. Please try again.",
    };
  }

  if (data.action && data.action !== "contact") {
    console.warn("reCAPTCHA action mismatch:", data.action);
    return {
      valid: false,
      message: "reCAPTCHA verification failed. Please try again.",
    };
  }

  return { valid: true };
}

export async function POST(request) {
  const forwardedFor = request.headers.get("x-forwarded-for") || "";
  const clientIp =
    forwardedFor.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { message: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (body?.website && String(body.website).trim() !== "") {
    return NextResponse.json(
      { message: "Email sent successfully" },
      { status: 200 }
    );
  }

  const errors = validate(body || {});
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: "Validation failed", errors },
      { status: 400 }
    );
  }

  try {
    const captchaResult = await verifyRecaptcha(body.captchaToken);
    if (!captchaResult.valid) {
      return NextResponse.json(
        { message: captchaResult.message },
        { status: 400 }
      );
    }

    await sendEmail(body);
    return NextResponse.json(
      { message: "Email sent successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to process contact enquiry:", error);
    return NextResponse.json(
      { message: "Failed to send enquiry. Please try again later." },
      { status: 500 }
    );
  }
}
