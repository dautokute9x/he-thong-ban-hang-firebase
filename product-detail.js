/* === TỆP PRODUCT-DETAIL.JS === */

// Lưu ý: Các biến db, cart, saveCart, showShopToast, showShopError
// được kế thừa từ shop.app.js (do shop.app.js được load trước trong file HTML)

document.addEventListener("DOMContentLoaded", function () {
  // 1. Lấy các phần tử DOM
  const productDetailContainer = document.getElementById(
    "product-detail-container"
  );
  const relatedProductsList = document.getElementById("related-products-list");
  let currentProduct = null;

  // 2. Hàm tiện ích lấy ID từ URL
  function getProductIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
  }

  // 3. Hàm tải chi tiết sản phẩm chính
  async function loadProductDetails(productId) {
    if (!productId) {
      productDetailContainer.innerHTML =
        '<div class="col-12 alert alert-danger">Không tìm thấy ID sản phẩm trên đường dẫn.</div>';
      return;
    }

    try {
      const docRef = db.collection("products").doc(productId);
      const doc = await docRef.get();

      if (doc.exists) {
        currentProduct = { id: doc.id, ...doc.data() };
        // Vẽ chi tiết sản phẩm
        renderProductDetails(currentProduct);

        // Sau khi có sản phẩm -> Tải gợi ý liên quan
        if (currentProduct.category) {
          loadRelatedProducts(currentProduct.category, currentProduct.id);
        }
      } else {
        productDetailContainer.innerHTML =
          '<div class="col-12 alert alert-danger">Sản phẩm không tồn tại hoặc đã bị xóa.</div>';
      }
    } catch (error) {
      console.error("Lỗi tải chi tiết:", error);
      if (typeof showShopError === "function") {
        showShopError("Lỗi tải dữ liệu: " + error.message);
      }
    }
  }

  // 4. Hàm vẽ giao diện chi tiết sản phẩm
  function renderProductDetails(product) {
    let buttonHtml = "";
    // Kiểm tra tồn kho
    if (product.stock && product.stock > 0) {
      buttonHtml = `<button class="btn btn-primary btn-lg" id="detail-add-to-cart-btn">
                          <i class="fas fa-cart-plus"></i> Thêm vào giỏ hàng (Còn ${product.stock})
                        </button>`;
    } else {
      buttonHtml = `<button class="btn btn-danger btn-lg" disabled>
                          <i class="fas fa-ban"></i> Hết hàng
                        </button>`;
    }

    // Tạo HTML (Dưới dạng chuỗi String trong JS)
    productDetailContainer.innerHTML = `
          <div class="col-md-6">
              <img src="${
                product.img
              }" class="img-fluid rounded shadow-sm" alt="${
      product.name
    }" style="width: 100%; max-height: 500px; object-fit: contain;">
          </div>
          <div class="col-md-6">
              <h2 class="fw-bold">${product.name}</h2>
              <h3 class="text-danger my-3">${product.price.toLocaleString(
                "vi-VN"
              )} VNĐ</h3>
              <p><strong>Danh mục:</strong> <span class="badge bg-secondary">${
                product.category || "Chưa phân loại"
              }</span></p>
              <p class="lead">${
                product.desc || "Chưa có mô tả cho sản phẩm này."
              }</p>
              <hr>
              <div class="d-grid gap-2">
                  ${buttonHtml}
              </div>
          </div>
      `;
  }

  // 5. Hàm tải sản phẩm liên quan
  function loadRelatedProducts(category, currentId) {
    if (!category || !relatedProductsList) return;

    db.collection("products")
      .where("category", "==", category)
      .limit(5) // Lấy 5 để trừ đi 1 cái đang xem thì còn 4
      .get()
      .then((snapshot) => {
        relatedProductsList.innerHTML = ""; // Xóa loading text

        let count = 0;
        snapshot.forEach((doc) => {
          // Không hiển thị chính sản phẩm đang xem
          if (doc.id !== currentId && count < 4) {
            const p = { id: doc.id, ...doc.data() };
            renderRelatedProductCard(p);
            count++;
          }
        });

        if (count === 0) {
          relatedProductsList.innerHTML =
            '<p class="text-muted col-12">Chưa có sản phẩm cùng loại.</p>';
        }
      })
      .catch((error) => console.error("Lỗi tải related:", error));
  }

  // 6. Hàm vẽ thẻ sản phẩm liên quan
  function renderRelatedProductCard(product) {
    const col = document.createElement("div");
    col.className = "col";
    const detailUrl = `product-detail.html?id=${product.id}`;

    let buttonHtml = "";
    if (product.stock && product.stock > 0) {
      buttonHtml = `<a href="${detailUrl}" class="btn btn-sm btn-outline-primary w-100 mt-2">Xem ngay</a>`;
    } else {
      buttonHtml = `<button class="btn btn-sm btn-outline-secondary w-100 mt-2" disabled>Hết hàng</button>`;
    }

    col.innerHTML = `
          <div class="card h-100 shadow-sm shop-product-card">
              <a href="${detailUrl}">
                  <img src="${product.img}" class="card-img-top" alt="${
      product.name
    }" style="height: 180px; object-fit: cover;">
              </a>
              <div class="card-body p-3 d-flex flex-column">
                  <h6 class="card-title text-truncate">
                      <a href="${detailUrl}" class="text-dark text-decoration-none" title="${
      product.name
    }">${product.name}</a>
                  </h6>
                  <p class="card-text text-danger fw-bold mb-0">${product.price.toLocaleString(
                    "vi-VN"
                  )} VNĐ</p>
                  <div class="mt-auto">
                      ${buttonHtml}
                  </div>
              </div>
          </div>
      `;
    relatedProductsList.appendChild(col);
  }

  // 7. Xử lý sự kiện Click "Thêm vào giỏ"
  productDetailContainer.addEventListener("click", function (e) {
    // Sử dụng closest để bắt sự kiện kể cả khi click vào icon bên trong nút
    const btn = e.target.closest("#detail-add-to-cart-btn");

    if (btn) {
      if (currentProduct && currentProduct.stock > 0) {
        // Kiểm tra xem các hàm global có tồn tại không
        if (typeof cart !== "undefined" && typeof saveCart === "function") {
          cart.push(currentProduct);
          saveCart();
          if (typeof showShopToast === "function") {
            showShopToast("Đã thêm sản phẩm vào giỏ!");
          } else {
            alert("Đã thêm vào giỏ!");
          }
        } else {
          console.error("Lỗi: Không tìm thấy logic giỏ hàng từ shop.app.js");
        }
      } else {
        if (typeof showShopError === "function") {
          showShopError("Sản phẩm này đã hết hàng.");
        } else {
          alert("Hết hàng");
        }
      }
    }
  });

  // 8. Khởi chạy
  const productId = getProductIdFromUrl();
  loadProductDetails(productId);
});
