const $ = id => document.getElementById(id);
let editingId = null;
let imageUrl = "";
let supabaseClient = null;

function msg(id, text, error = false) {
  $(id).textContent = text;
  $(id).className = "message " + (error ? "error" : "success");
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);
}
const money = value => new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + "đ";

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Yêu cầu thất bại.");
  return data;
}

function showDashboard(show) {
  $("login-panel").classList.toggle("hidden", show);
  $("dashboard").classList.toggle("hidden", !show);
}

async function checkSession() {
  try {
    await api("/api/admin/products");
    showDashboard(true);
    await loadAdminProducts();
  } catch {
    showDashboard(false);
  }
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  msg("login-message", "Đang đăng nhập...");
  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password: $("admin-password").value })
    });
    $("admin-password").value = "";
    showDashboard(true);
    msg("login-message", "");
    await loadAdminProducts();
  } catch (err) {
    msg("login-message", err.message, true);
  }
});

$("logout").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST", body: "{}" });
  showDashboard(false);
});

async function uploadImage(file) {
  if (!file) return imageUrl;
  if (file.size > 5 * 1024 * 1024) throw new Error("Ảnh tối đa 5 MB.");
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Ảnh phải là JPG, PNG, WEBP hoặc GIF.");
  }

  const signed = await api("/api/admin/upload-url", {
    method: "POST",
    body: JSON.stringify({ fileName: file.name, contentType: file.type })
  });

  // Supabase anon key chỉ dùng để hoàn tất signed upload; không có quyền quản trị database.
  const cfg = await fetch("/api/public-config").then(r => r.json());
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    throw new Error("Thiếu SUPABASE_URL hoặc SUPABASE_ANON_KEY.");
  }
  if (!supabaseClient) {
    supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  }
  const { error } = await supabaseClient.storage.from("products")
    .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return signed.publicUrl;
}

async function loadAdminProducts() {
  const result = await api("/api/admin/products");
  if (!result.items.length) {
    $("admin-products").innerHTML = '<p class="muted">Chưa có sản phẩm nào.</p>';
    return;
  }
  $("admin-products").innerHTML = result.items.map(p => `
    <div class="admin-product">
      <img src="${escapeHtml(p.image_url)}" alt="">
      <div class="admin-product-info">
        <strong>${escapeHtml(p.name)}</strong>
        <span>${money(p.price)} · ${escapeHtml(p.category)}</span>
        <span class="${p.active ? "status-on" : "status-off"}">${p.active ? "Đang hiển thị" : "Đang ẩn"}</span>
      </div>
      <div class="admin-actions">
        <button class="text-button" data-edit="${p.id}">Sửa</button>
        <button class="text-button danger" data-delete="${p.id}">Xóa</button>
      </div>
    </div>`).join("");

  $("admin-products").querySelectorAll("[data-edit]").forEach(btn =>
    btn.addEventListener("click", () => editProduct(result.items.find(p => p.id === btn.dataset.edit))));
  $("admin-products").querySelectorAll("[data-delete]").forEach(btn =>
    btn.addEventListener("click", () => deleteProduct(btn.dataset.delete)));
}

function editProduct(p) {
  editingId = p.id;
  imageUrl = p.image_url;
  $("product-id").value = p.id;
  $("name").value = p.name;
  $("price").value = p.price;
  $("product-category").value = p.category;
  $("shopee-url").value = p.shopee_url;
  $("tiktok-url").value = p.tiktok_url;
  $("active").checked = p.active;
  $("image-file").value = "";
  $("image-preview").src = imageUrl;
  $("image-preview-wrap").classList.remove("hidden");
  $("form-title").textContent = "Chỉnh sửa sản phẩm";
  $("save-button").textContent = "Lưu thay đổi";
  $("cancel-edit").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteProduct(id) {
  if (!confirm("Ông chắc chắn muốn xóa sản phẩm này?")) return;
  try {
    await api(`/api/admin/products/${id}`, { method: "DELETE" });
    await loadAdminProducts();
  } catch (e) { alert(e.message); }
}

function resetForm() {
  editingId = null;
  imageUrl = "";
  $("product-form").reset();
  $("active").checked = true;
  $("image-file").value = "";
  $("image-preview-wrap").classList.add("hidden");
  $("form-title").textContent = "Thêm sản phẩm mới";
  $("save-button").textContent = "Thêm sản phẩm";
  $("cancel-edit").classList.add("hidden");
  $("form-message").textContent = "";
}
$("cancel-edit").addEventListener("click", resetForm);
$("remove-image").addEventListener("click", () => {
  imageUrl = "";
  $("image-file").value = "";
  $("image-preview-wrap").classList.add("hidden");
});
$("image-file").addEventListener("change", () => {
  const file = $("image-file").files[0];
  if (!file) return;
  $("image-preview").src = URL.createObjectURL(file);
  $("image-preview-wrap").classList.remove("hidden");
});

$("product-form").addEventListener("submit", async e => {
  e.preventDefault();
  const button = $("save-button");
  button.disabled = true;
  msg("form-message", "Đang lưu sản phẩm...");
  try {
    const file = $("image-file").files[0];
    const finalImageUrl = file ? await uploadImage(file) : imageUrl;
    if (!finalImageUrl) throw new Error("Ông cần chọn ảnh sản phẩm.");

    const payload = {
      name: $("name").value.trim(),
      price: Number($("price").value),
      category: $("product-category").value,
      image_url: finalImageUrl,
      shopee_url: $("shopee-url").value.trim(),
      tiktok_url: $("tiktok-url").value.trim(),
      active: $("active").checked
    };
    if (!/^https:\/\//i.test(payload.shopee_url) || !/^https:\/\//i.test(payload.tiktok_url)) {
      throw new Error("Hai link Affiliate phải bắt đầu bằng https://");
    }

    if (editingId) {
      await api(`/api/admin/products/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
    } else {
      await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
    }
    resetForm();
    msg("form-message", "Đã lưu sản phẩm thành công.");
    await loadAdminProducts();
  } catch (err) {
    msg("form-message", err.message, true);
  } finally {
    button.disabled = false;
  }
});
$("refresh").addEventListener("click", loadAdminProducts);
checkSession();
