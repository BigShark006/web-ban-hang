const { supabase, send } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });

  try {
    const page = Math.max(1, parseInt(req.query.page || "1", 10));
    const limit = Math.min(40, Math.max(1, parseInt(req.query.limit || "10", 10)));
    const q = String(req.query.q || "").trim();
    const category = String(req.query.category || "").trim();
    const sort = String(req.query.sort || "newest");

    let query = supabase().from("products")
      .select("id,name,price,category,image_url,shopee_url,tiktok_url,created_at", { count: "exact" })
      .eq("active", true);

    if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
    if (category && category !== "Tất cả") query = query.eq("category", category);

    if (sort === "price_asc") query = query.order("price", { ascending: true });
    else if (sort === "price_desc") query = query.order("price", { ascending: false });
    else query = query.order("created_at", { ascending: false });

    const from = (page - 1) * limit;
    const { data, error, count } = await query.range(from, from + limit - 1);
    if (error) throw error;
    return send(res, 200, { items: data || [], total: count || 0, page, limit });
  } catch (e) {
    return send(res, 500, { error: e.message || "Không tải được sản phẩm." });
  }
};
