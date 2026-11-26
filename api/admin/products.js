const { supabase, send, readBody, requireAdmin } = require("../_lib");

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "GET") {
      const { data, error } = await supabase().from("products")
        .select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return send(res, 200, { items: data || [] });
    }

    if (req.method === "POST") {
      const body = readBody(req);
      const product = {
        name: String(body.name || "").trim(),
        price: Number(body.price),
        category: String(body.category || "Khác"),
        image_url: String(body.image_url || "").trim(),
        shopee_url: String(body.shopee_url || "").trim(),
        tiktok_url: String(body.tiktok_url || "").trim(),
        active: body.active !== false
      };
      if (!product.name || !Number.isFinite(product.price) || product.price < 0 ||
          !product.image_url || !product.shopee_url || !product.tiktok_url) {
        return send(res, 400, { error: "Vui lòng nhập đủ tên, giá, ảnh và cả hai link Affiliate." });
      }
      if (!/^https:\/\//i.test(product.image_url) ||
          !/^https:\/\//i.test(product.shopee_url) || !/^https:\/\//i.test(product.tiktok_url)) {
        return send(res, 400, { error: "Ảnh và link sản phẩm phải dùng HTTPS." });
      }
      const { data, error } = await supabase().from("products").insert(product).select().single();
      if (error) throw error;
      return send(res, 201, { item: data });
    }

    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    return send(res, 500, { error: e.message || "Có lỗi xảy ra." });
  }
};
