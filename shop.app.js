/* === TỆP SHOP.APP.JS (ĐÃ TÍCH HỢP VIETQR) === */

// 1. Khởi tạo Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD3Qu82_RqA9nl9_La7aTv74bgSoNrso0s",
  authDomain: "quanlybanhang-83aca.firebaseapp.com",
  projectId: "quanlybanhang-83aca",
  storageBucket: "quanlybanhang-83aca.appspot.com",
  messagingSenderId: "364273677500",
  appId: "1:364273677500:web:eac6b63a4b0bd92a7c8cb9",
  measurementId: "G-2JXL9ZNJTS",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ============================================================
// CẤU HÌNH TÀI KHOẢN NGÂN HÀNG CỦA BẠN (VIETQR)
// ============================================================
const MY_BANK = {
  BANK_ID: "TCB", // Mã ngân hàng (MB, VCB, ACB, BIDV,...)
  ACCOUNT_NO: "19031433527015", // Số tài khoản của bạn
  TEMPLATE: "compact2", // Kiểu dáng QR (compact, compact2, qr_only, print)
};
// ============================================================

// ... (Phần còn lại giữ nguyên như cũ) ...
let cart = [];
const cartCount = document.getElementById("cart-count");
const cartItemsContainer = document.getElementById("cart-items-container");
const cartEmptyMessage = document.getElementById("cart-empty-message");
const cartTotal = document.getElementById("cart-total");
const btnGoToCheckout = document.getElementById("btnGoToCheckout");
const checkoutForm = document.getElementById("checkout-form");
const btnPlaceOrder = document.getElementById("btnPlaceOrder");
const customerNameInput = document.getElementById("customerNameInput");
const customerEmailInput = document.getElementById("customerEmailInput");
const customerPhoneInput = document.getElementById("customerPhoneInput");

// Tra Cứu
const btnTrackingSearch = document.getElementById("btnTrackingSearch");
const trackingPhoneInput = document.getElementById("trackingPhoneInput");
const trackingResultArea = document.getElementById("trackingResultArea");

function showShopToast(message, icon = "success") {
  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.addEventListener("mouseenter", Swal.stopTimer);
      toast.addEventListener("mouseleave", Swal.resumeTimer);
    },
  });
  Toast.fire({ icon: icon, title: message });
}
function showShopError(message) {
  Swal.fire({
    icon: "error",
    title: "Lỗi",
    text: message,
    confirmButtonColor: "#dc3545",
  });
}

function loadCart() {
  const storedCart = localStorage.getItem("shopCart");
  if (storedCart) {
    cart = JSON.parse(storedCart);
  }
  updateCartDisplay();
}
function saveCart() {
  localStorage.setItem("shopCart", JSON.stringify(cart));
  updateCartDisplay();
}
function updateCartDisplay() {
  if (!cartCount) return;
  cartCount.textContent = cart.length;
  if (cartItemsContainer) {
    if (cart.length === 0) {
      cartEmptyMessage.classList.remove("d-none");
      cartItemsContainer.innerHTML = "";
      cartItemsContainer.appendChild(cartEmptyMessage);
      checkoutForm.classList.add("d-none");
      btnGoToCheckout.classList.remove("d-none");
      cartTotal.textContent = "0 VNĐ";
    } else {
      cartEmptyMessage.classList.add("d-none");
      cartItemsContainer.innerHTML = "";
      let total = 0;
      cart.forEach((cartItem) => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "cart-item";
        itemDiv.innerHTML = `<img src="${cartItem.img}" alt="${
          cartItem.name
        }"><div class="cart-item-info"><h6>${
          cartItem.name
        }</h6><span class="cart-item-price">${cartItem.price.toLocaleString(
          "vi-VN"
        )} VNĐ</span></div><button class="btn btn-sm btn-outline-danger remove-from-cart-btn" data-id="${
          cartItem.id
        }"><i class="fas fa-trash"></i></button>`;
        cartItemsContainer.appendChild(itemDiv);
        total += cartItem.price;
      });
      cartTotal.textContent = `${total.toLocaleString("vi-VN")} VNĐ`;
    }
  }
}
if (cartItemsContainer) {
  cartItemsContainer.addEventListener("click", function (e) {
    const btn = e.target.closest(".remove-from-cart-btn");
    if (btn) {
      const index = cart.findIndex((item) => item.id === btn.dataset.id);
      if (index > -1) cart.splice(index, 1);
      saveCart();
    }
  });
}
if (btnGoToCheckout) {
  btnGoToCheckout.addEventListener("click", () => {
    if (cart.length > 0) {
      checkoutForm.classList.remove("d-none");
      btnGoToCheckout.classList.add("d-none");
    } else {
      showShopToast("Giỏ hàng trống!", "warning");
    }
  });
}

// ============================================================
// XỬ LÝ ĐẶT HÀNG (CÓ QR CODE)
// ============================================================
if (btnPlaceOrder) {
  btnPlaceOrder.addEventListener("click", async function () {
    const name = customerNameInput.value.trim();
    const email = customerEmailInput.value.trim();
    const phone = customerPhoneInput.value.trim();

    if (!name || !email || !phone) {
      return showShopError(
        "Vui lòng điền đầy đủ: Tên, Email và Số điện thoại."
      );
    }

    btnPlaceOrder.disabled = true;
    btnPlaceOrder.innerHTML =
      '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';

    try {
      // Kiểm tra kho
      const outOfStockItems = [];
      const checkPromises = cart.map(async (item) => {
        const doc = await db.collection("products").doc(item.id).get();
        if (doc.exists) {
          const data = doc.data();
          if (!data.stock || data.stock < 1) outOfStockItems.push(item.name);
        } else {
          outOfStockItems.push(item.name);
        }
      });
      await Promise.all(checkPromises);
      if (outOfStockItems.length > 0) {
        showShopError(
          `Sản phẩm sau vừa hết hàng: ${outOfStockItems.join(", ")}.`
        );
        btnPlaceOrder.disabled = false;
        btnPlaceOrder.innerHTML =
          '<i class="fas fa-check"></i> Xác nhận Đặt Hàng';
        return;
      }

      // Tính toán
      const totalAmount = cart.reduce((sum, item) => sum + item.price, 0);
      const now = new Date();
      const formattedDate = `${now.getDate()}/${
        now.getMonth() + 1
      }/${now.getFullYear()}`;
      const dateInput = now.toISOString().split("T")[0];

      // Tạo mã đơn hàng ngắn gọn để làm nội dung chuyển khoản
      // Ví dụ: DH + 6 số cuối của timestamp
      const orderCode = "DH" + Date.now().toString().slice(-6);

      const orderItems = cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        img: item.img,
      }));
      const batch = db.batch();
      const newOrderRef = db.collection("orders").doc(); // ID tự sinh của Firebase

      batch.set(newOrderRef, {
        orderCode: orderCode, // Lưu thêm mã đơn hàng dễ đọc
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        items: orderItems,
        date: formattedDate,
        dateInput: dateInput,
        amount: totalAmount,
        status: "pending",
        statusText: "Đang xử lý",
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      });

      cart.forEach((item) => {
        const productRef = db.collection("products").doc(item.id);
        batch.update(productRef, {
          stock: firebase.firestore.FieldValue.increment(-1),
        });
      });

      await batch.commit();
      await handleCustomerData(name, email, phone, totalAmount);

      // ---------------------------------------------------
      // TẠO LINK VIETQR
      // Format: https://img.vietqr.io/image/<BANK>-<ACC_NO>-<TEMPLATE>.png?amount=<AMOUNT>&addInfo=<CONTENT>
      // ---------------------------------------------------
      const qrUrl = `https://img.vietqr.io/image/${MY_BANK.BANK_ID}-${MY_BANK.ACCOUNT_NO}-${MY_BANK.TEMPLATE}.png?amount=${totalAmount}&addInfo=${orderCode}`;

      // HIỂN THỊ SWEETALERT VỚI MÃ QR
      Swal.fire({
        title: "Đặt hàng thành công!",
        html: `
                    <p>Mã đơn hàng: <b>${orderCode}</b></p>
                    <p>Vui lòng quét mã QR để thanh toán:</p>
                    <img src="${qrUrl}" alt="Mã QR Thanh Toán" style="max-width: 100%; border: 1px solid #ddd; border-radius: 8px;">
                    <p class="mt-2 text-muted small">Nội dung CK: ${orderCode}</p>
                `,
        icon: "success",
        confirmButtonText: "Hoàn tất",
        allowOutsideClick: false,
      });

      // Dọn dẹp
      cart = [];
      saveCart();
      customerNameInput.value = "";
      customerEmailInput.value = "";
      customerPhoneInput.value = "";
      checkoutForm.classList.add("d-none");
      btnGoToCheckout.classList.remove("d-none");
      const modalInstance = bootstrap.Modal.getInstance(
        document.getElementById("cartModal")
      );
      if (modalInstance) modalInstance.hide();
    } catch (error) {
      console.error("Lỗi đặt hàng:", error);
      showShopError("Lỗi khi xử lý đơn hàng. Vui lòng thử lại.");
    } finally {
      btnPlaceOrder.disabled = false;
      btnPlaceOrder.innerHTML =
        '<i class="fas fa-check"></i> Xác nhận Đặt Hàng';
    }
  });
}

async function handleCustomerData(name, email, phone, amount) {
  try {
    const snapshot = await db
      .collection("customers")
      .where("email", "==", email)
      .get();
    if (!snapshot.empty) {
      const customerDoc = snapshot.docs[0];
      await db
        .collection("customers")
        .doc(customerDoc.id)
        .update({
          total: firebase.firestore.FieldValue.increment(amount),
          phone: phone,
          name: name,
        });
    } else {
      await db.collection("customers").add({
        name: name,
        email: email,
        phone: phone,
        total: amount,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      });
    }
  } catch (e) {
    console.error("Lỗi lưu khách hàng:", e);
  }
}

// --- TRA CỨU ĐƠN ---
if (btnTrackingSearch) {
  btnTrackingSearch.addEventListener("click", function () {
    const phone = trackingPhoneInput.value.trim();
    if (!phone) return showShopError("Vui lòng nhập số điện thoại.");
    btnTrackingSearch.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    trackingResultArea.innerHTML = "";
    db.collection("orders")
      .where("customerPhone", "==", phone)
      .orderBy("timestamp", "desc")
      .get()
      .then((snapshot) => {
        if (snapshot.empty) {
          trackingResultArea.innerHTML = `<div class="alert alert-warning">Không tìm thấy đơn hàng.</div>`;
        } else {
          let html = '<div class="list-group">';
          snapshot.forEach((doc) => {
            const order = doc.data();
            let badgeClass =
              order.status === "completed"
                ? "bg-success"
                : order.status === "cancelled"
                ? "bg-danger"
                : "bg-warning text-dark";
            // Hiển thị thêm Mã đơn hàng (nếu có)
            const codeDisplay = order.orderCode
              ? `<b>#${order.orderCode}</b>`
              : "";

            html += `
                            <div class="list-group-item list-group-item-action">
                                <div class="d-flex w-100 justify-content-between"><h6 class="mb-1">${codeDisplay} <span class="badge ${badgeClass}">${
              order.statusText
            }</span></h6><small>${order.date}</small></div>
                                <p class="mb-1">Tổng: <strong>${order.amount.toLocaleString()} VNĐ</strong></p>
                                <small class="text-muted">${
                                  order.items
                                    ? order.items.map((i) => i.name).join(", ")
                                    : "..."
                                }</small>
                            </div>`;
          });
          html += "</div>";
          trackingResultArea.innerHTML = html;
        }
      })
      .catch((error) => {
        console.error(error);
        trackingResultArea.innerHTML = `<div class="alert alert-danger">Lỗi tìm kiếm.</div>`;
      })
      .finally(() => {
        btnTrackingSearch.textContent = "Tìm kiếm";
      });
  });
}

loadCart();

// -----------------------------------------------------------------
// LOGIC CỬA HÀNG (DISPLAY)
// -----------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {
  const shopProductList = document.getElementById("shopProductList");
  const loadingMessage = document.getElementById("loading-message");
  const categoryList = document.getElementById("category-list");
  const productListTitle = document.getElementById("product-list-title");
  const shopSearchInput = document.getElementById("shopSearchInput");
  const sortOptions = document.getElementById("sortOptions");
  const carouselIndicatorsContainer = document.getElementById(
    "carousel-indicators-container"
  );
  const carouselInnerContainer = document.getElementById(
    "carousel-inner-container"
  );

  let allProducts = [];
  let currentCategoryFilter = "all";

  function fetchAllProducts() {
    if (!shopProductList) return;
    db.collection("products")
      .orderBy("timestamp", "desc")
      .onSnapshot((snapshot) => {
        allProducts = [];
        snapshot.forEach((doc) => {
          allProducts.push({ id: doc.id, ...doc.data() });
        });
        loadingMessage.classList.add("d-none");
        renderFilteredProducts();
      });
  }

  function renderFilteredProducts() {
    if (!shopProductList) return;
    const searchTerm = shopSearchInput.value.toLowerCase();
    let filteredProducts = allProducts;
    if (currentCategoryFilter !== "all")
      filteredProducts = filteredProducts.filter(
        (p) => p.category === currentCategoryFilter
      );
    if (searchTerm.trim() !== "")
      filteredProducts = filteredProducts.filter((p) =>
        p.name.toLowerCase().includes(searchTerm)
      );
    const sortValue = sortOptions.value;
    if (sortValue === "price-asc")
      filteredProducts.sort((a, b) => a.price - b.price);
    else if (sortValue === "price-desc")
      filteredProducts.sort((a, b) => b.price - a.price);
    shopProductList.innerHTML = "";
    if (filteredProducts.length === 0) {
      shopProductList.innerHTML =
        '<p class="text-muted">Không tìm thấy sản phẩm.</p>';
    } else {
      filteredProducts.forEach((product) => {
        const col = document.createElement("div");
        col.className = "col";
        const detailUrl = `product-detail.html?id=${product.id}`;
        let buttonHtml =
          product.stock && product.stock > 0
            ? `<a href="${detailUrl}" class="btn btn-outline-primary w-100 mt-auto"><i class="fas fa-eye"></i> Xem Chi Tiết</a>`
            : `<button class="btn btn-outline-secondary w-100 mt-auto" disabled><i class="fas fa-ban"></i> Hết hàng</button>`;
        col.innerHTML = `<div class="card h-100 shadow-sm shop-product-card"><a href="${detailUrl}"><img src="${
          product.img
        }" class="card-img-top" alt="${
          product.name
        }"></a><div class="card-body d-flex flex-column"><h5 class="card-title"><a href="${detailUrl}" class="text-dark text-decoration-none">${
          product.name
        }</a></h5><p class="card-price">${product.price.toLocaleString(
          "vi-VN"
        )} VNĐ</p>${buttonHtml}</div></div>`;
        shopProductList.appendChild(col);
      });
    }
  }

  if (categoryList) {
    categoryList.addEventListener("click", function (e) {
      const target = e.target.closest(".category-filter");
      if (!target) return;
      currentCategoryFilter = target.dataset.category;
      categoryList
        .querySelectorAll(".category-filter")
        .forEach((item) => item.classList.remove("active"));
      target.classList.add("active");
      productListTitle.textContent = target.textContent.trim();
      renderFilteredProducts();
    });
  }
  if (shopSearchInput)
    shopSearchInput.addEventListener("input", renderFilteredProducts);
  if (sortOptions)
    sortOptions.addEventListener("change", renderFilteredProducts);

  function listenToBanners() {
    if (!carouselInnerContainer) return;
    db.collection("banners")
      .orderBy("timestamp", "desc")
      .onSnapshot((snapshot) => {
        carouselInnerContainer.innerHTML = "";
        carouselIndicatorsContainer.innerHTML = "";
        if (snapshot.empty) {
          carouselInnerContainer.innerHTML = `<div class="carousel-item active"><img src="https://via.placeholder.com/900x350/6c757d/FFFFFF?text=Chao+Mung" class="d-block w-100"></div>`;
          return;
        }
        let index = 0;
        snapshot.forEach((doc) => {
          const banner = doc.data();
          const isActive = index === 0;
          const indicator = document.createElement("button");
          indicator.type = "button";
          indicator.dataset.bsTarget = "#heroCarousel";
          indicator.dataset.bsSlideTo = index;
          if (isActive) indicator.className = "active";
          carouselIndicatorsContainer.appendChild(indicator);
          const slide = document.createElement("div");
          slide.className = `carousel-item ${isActive ? "active" : ""}`;
          slide.innerHTML = `<img src="${banner.imgUrl}" class="d-block w-100">`;
          carouselInnerContainer.appendChild(slide);
          index++;
        });
        const carouselElement = document.getElementById("heroCarousel");
        const oldInstance = bootstrap.Carousel.getInstance(carouselElement);
        if (oldInstance) oldInstance.dispose();
        new bootstrap.Carousel(carouselElement, {
          interval: 3000,
          ride: "carousel",
        });
      });
  }

  fetchAllProducts();
  listenToBanners();
});
