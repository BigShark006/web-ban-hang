const state = { page: 1, limit: 10, timer: null };
const $ = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + "đ";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);
}

async function loadProducts() {
  const params = new URLSearchParams({
    page: state.page,
    limit: state.limit,
    q: $("search").value.trim(),
    category: $("category").value,
    sort: $("sort").value
  });
  $("products").innerHTML = '<div class="loading">Đang tải sản phẩm...</div>';
  try {
    const response = await fetch(`/api/products?${params}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Không tải được dữ liệu.");
    $("result-count").textContent = `${result.total} sản phẩm`;
    $("empty").classList.toggle("hidden", result.items.length !== 0);
    $("products").innerHTML = result.items.map(p => `
      <article class="product-card">
        <a class="product-image" href="${escapeHtml(p.shopee_url)}" target="_blank" rel="nofollow sponsored noopener">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.src='https://placehold.co/600x600?text=No+Image'">
        </a>
        <div class="product-info">
          <span class="category">${escapeHtml(p.category)}</span>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="price">${money(p.price)}</p>
          <div class="buy-actions">
            <a class="buy-button shopee" href="${escapeHtml(p.shopee_url)}" target="_blank" rel="nofollow sponsored noopener">Shopee</a>
            <a class="buy-button tiktok" href="${escapeHtml(p.tiktok_url)}" target="_blank" rel="nofollow sponsored noopener">TikTok</a>
          </div>
        </div>
      </article>`).join("");

    const pages = Math.max(1, Math.ceil(result.total / state.limit));
    $("pagination").innerHTML = `
      <button class="page-btn" ${state.page <= 1 ? "disabled" : ""} id="prev">← Trước</button>
      <span>Trang ${state.page} / ${pages}</span>
      <button class="page-btn" ${state.page >= pages ? "disabled" : ""} id="next">Sau →</button>`;
    $("prev")?.addEventListener("click", () => { state.page--; loadProducts(); });
    $("next")?.addEventListener("click", () => { state.page++; loadProducts(); });
  } catch (error) {
    $("products").innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
}

["category", "sort"].forEach(id => $(id).addEventListener("change", () => {
  state.page = 1; loadProducts();
}));
$("search").addEventListener("input", () => {
  clearTimeout(state.timer);
  state.timer = setTimeout(() => { state.page = 1; loadProducts(); }, 300);
});
$("year").textContent = new Date().getFullYear();
loadProducts();
