import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
export const hashAccountToken = (token) => createHash("sha256").update(token).digest("hex");
export const createAccountToken = () => randomBytes(32).toString("hex");

export async function sendAccountEmail({ to, subject, text }) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !process.env.APP_URL) {
    console.error("Transactional email is not configured.");
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }),
    });
    if (!response.ok) throw new Error("delivery");
    return true;
  } catch {
    console.error("Transactional email delivery failed.");
    return false;
  }
}

export async function issueAccountToken(user, type, hours) {
  const token = createAccountToken();
  await prisma.accountToken.updateMany({ where: { userId: user.id, type, usedAt: null }, data: { usedAt: new Date() } });
  await prisma.accountToken.create({ data: { userId: user.id, type, tokenHash: hashAccountToken(token), expiresAt: new Date(Date.now() + hours * 3600000) } });
  return token;
}

export async function consumeAccountToken(token, type) {
  const record = await prisma.accountToken.findUnique({ where: { tokenHash: hashAccountToken(String(token || "")) } });
  if (!record || record.type !== type || record.usedAt || record.expiresAt <= new Date()) return null;
  const consumed = await prisma.accountToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
  return consumed.count === 1 ? record : null;
}

export function accountUrl(path, token) {
  return `${process.env.APP_URL?.replace(/\/$/, "")}${path}?token=${encodeURIComponent(token)}`;
}
