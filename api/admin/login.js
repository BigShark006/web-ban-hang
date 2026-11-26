const { send, readBody, makeToken, setCookie } = require("../_lib");
const crypto = require("crypto");

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  const configured = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SECRET;
  if (!configured || !secret) return send(res, 500, { error: "Chưa cấu hình ADMIN_PASSWORD và ADMIN_SECRET." });

  const supplied = String(readBody(req).password || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(configured);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) return send(res, 401, { error: "Mật khẩu không chính xác." });

  setCookie(res, makeToken());
  return send(res, 200, { ok: true });
};
