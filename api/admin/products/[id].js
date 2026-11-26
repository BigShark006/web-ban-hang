const { supabase, send, readBody, requireAdmin } = require("../../_lib");

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const id = req.query.id;

  try {
    if (req.method === "PATCH") {
      const body = readBody(req);
      const patch = {};
      for (const key of ["name", "price", "category", "image_url", "shopee_url", "tiktok_url", "active"]) {
        if (body[key] !== undefined) patch[key] = body[key];
      }
      if (patch.price !== undefined) {
        patch.price = Number(patch.price);
        if (!Number.isFinite(patch.price) || patch.price < 0) return send(res, 400, { error: "Giá không hợp lệ." });
      }
      const { data, error } = await supabase().from("products").update(patch).eq("id", id).select().single();
      if (error) throw error;
      return send(res, 200, { item: data });
    }

    if (req.method === "DELETE") {
      const { error } = await supabase().from("products").delete().eq("id", id);
      if (error) throw error;
      return send(res, 200, { ok: true });
    }

    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    return send(res, 500, { error: e.message || "Không xử lý được sản phẩm." });
  }
};
