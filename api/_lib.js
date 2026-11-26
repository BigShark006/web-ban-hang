const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Thiếu cấu hình Supabase trên Vercel.");
  return createClient(url, key, { auth: { persistSession: false } });
}

function send(res, status, data) {
  res.status(status).json(data);
}

function readBody(req) {
  return req.body || {};
}

function sign(value) {
  return crypto.createHmac("sha256", process.env.ADMIN_SECRET).update(value).digest("base64url");
}

function makeToken() {
  const payload = Buffer.from(JSON.stringify({
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    role: "admin"
  })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function validToken(req) {
  try {
    const cookie = req.headers.cookie || "";
    const match = cookie.match(/(?:^|; )affiliate_admin=([^;]+)/);
    if (!match || !process.env.ADMIN_SECRET) return false;
    const token = decodeURIComponent(match[1]);
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.role === "admin" && data.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req, res) {
  if (!validToken(req)) {
    send(res, 401, { error: "Phiên đăng nhập hết hạn hoặc không hợp lệ." });
    return false;
  }
  return true;
}

function setCookie(res, token) {
  res.setHeader("Set-Cookie", `affiliate_admin=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${7 * 24 * 60 * 60}`);
}

function clearCookie(res) {
  res.setHeader("Set-Cookie", "affiliate_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");
}

module.exports = { supabase, send, readBody, makeToken, requireAdmin, setCookie, clearCookie };
