const { send, clearCookie } = require("../_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  clearCookie(res);
  return send(res, 200, { ok: true });
};
