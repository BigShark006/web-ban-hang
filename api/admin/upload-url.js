const { supabase, send, readBody, requireAdmin } = require("../_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (!requireAdmin(req, res)) return;

  try {
    const { fileName, contentType } = readBody(req);
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(contentType)) return send(res, 400, { error: "Chỉ hỗ trợ JPG, PNG, WEBP hoặc GIF." });

    const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" })[contentType];
    const safeBase = String(fileName || "image").replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 40) || "image";
    const path = `${Date.now()}-${safeBase}.${ext}`;
    const { data, error } = await supabase().storage.from("products").createSignedUploadUrl(path);
    if (error) throw error;

    const publicUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/products/${path}`;
    return send(res, 200, { path, token: data.token, publicUrl });
  } catch (e) {
    return send(res, 500, { error: e.message || "Không tạo được link upload." });
  }
};
