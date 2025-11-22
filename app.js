/* === TỆP APP.JS HOÀN CHỈNH (ĐÃ SỬA LỖI BIẾN listenersInitialized) === */

// 1. Khởi tạo Firebase
// ============================================================
// ⚠️⚠️⚠️ HÃY DÁN LẠI CONFIG CỦA BẠN VÀO ĐÂY ⚠️⚠️⚠️
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyD3Qu82_RqA9nl9_La7aTv74bgSoNrso0s",
  authDomain: "quanlybanhang-83aca.firebaseapp.com",
  projectId: "quanlybanhang-83aca",
  storageBucket: "quanlybanhang-83aca.appspot.com",
  messagingSenderId: "364273677500",
  appId: "1:364273677500:web:eac6b63a4b0bd92a7c8cb9",
  measurementId: "G-2JXL9ZNJTS",
};
// ============================================================

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

document.addEventListener("DOMContentLoaded", function () {
  // --- BIẾN TOÀN CỤC (ĐẶT Ở ĐẦU ĐỂ TRÁNH LỖI) ---
  let listenersInitialized = false; // <--- BIẾN QUAN TRỌNG ĐÃ ĐƯỢC KHAI BÁO
  let products = [],
    orders = [],
    customers = [],
    banners = [];
  let orderChartInstance = null;

  // --- MÀN HÌNH & AUTH ---
  const loginScreen = document.getElementById("login-screen");
  const appScreen = document.getElementById("app-screen");

  // Hàm khởi tạo ứng dụng (Được gọi khi đăng nhập thành công)
  function initializeApp() {
    if (listenersInitialized) return; // Kiểm tra biến đã khai báo ở trên

    // Gắn sự kiện tìm kiếm
    document
      .getElementById("searchProducts")
      ?.addEventListener("input", renderAllProducts);
    document
      .getElementById("searchOrders")
      ?.addEventListener("input", renderAllOrders);
    document
      .getElementById("searchCustomers")
      ?.addEventListener("input", renderAllCustomers);

    // Bắt đầu lấy dữ liệu
    listenToProducts();
    listenToOrders();
    listenToCustomers();
    listenToBanners();

    listenersInitialized = true; // Đánh dấu đã chạy
  }

  // Người gác cổng (Auth Listener)
  auth.onAuthStateChanged((user) => {
    if (user) {
      if (loginScreen) loginScreen.classList.add("d-none");
      if (appScreen) appScreen.classList.remove("d-none");
      initializeApp(); // Gọi hàm khởi tạo
    } else {
      if (loginScreen) loginScreen.classList.remove("d-none");
      if (appScreen) appScreen.classList.add("d-none");
    }
  });

  // Logic Đăng nhập / Đăng xuất
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value;
      const pass = document.getElementById("loginPassword").value;
      auth
        .signInWithEmailAndPassword(email, pass)
        .then(() => {
          loginForm.reset();
          document.getElementById("loginError").classList.add("d-none");
        })
        .catch(() => Swal.fire("Lỗi", "Sai email hoặc mật khẩu", "error"));
    });
  }
  document
    .getElementById("btnLogout")
    ?.addEventListener("click", () => auth.signOut());

  // --- CÁC BIẾN CONTAINER ---
  const productListContainer = document.getElementById("productListContainer");
  const orderTableBody = document.getElementById("orderTableBody");
  const customerTableBody = document.getElementById("customerTableBody");
  const bannerTableBody = document.getElementById("bannerTableBody");
  const pages = document.querySelectorAll(".page");
  const navButtons = document.querySelectorAll(".nav-link");

  // --- HÀM TIỆN ÍCH ---
  const showNotif = (msg) =>
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: msg,
      showConfirmButton: false,
      timer: 2000,
    });
  const showError = (msg) =>
    Swal.fire({ icon: "error", title: "Oops...", text: msg });

  // --- LISTENERS (DATA) ---
  function listenToProducts() {
    db.collection("products")
      .orderBy("timestamp", "desc")
      .onSnapshot((s) => {
        products = [];
        s.forEach((d) => products.push({ id: d.id, ...d.data() }));
        renderAllProducts();
        updateStats();
      });
  }
  function listenToOrders() {
    db.collection("orders")
      .orderBy("timestamp", "desc")
      .onSnapshot((s) => {
        orders = [];
        s.forEach((d) => {
          const data = d.data();
          orders.push({ id: d.id, ...data, items: data.items || [] });
        });
        renderAllOrders();
        updateStats();
        renderChart();
      });
  }
  function listenToCustomers() {
    db.collection("customers")
      .orderBy("timestamp", "desc")
      .onSnapshot((s) => {
        customers = [];
        s.forEach((d) => customers.push({ id: d.id, ...d.data() }));
        renderAllCustomers();
        updateStats();
      });
  }
  function listenToBanners() {
    db.collection("banners")
      .orderBy("timestamp", "desc")
      .onSnapshot((s) => {
        banners = [];
        s.forEach((d) => banners.push({ id: d.id, ...d.data() }));
        renderAllBanners();
      });
  }

  // --- RENDER FUNCTIONS ---
  function updateStats() {
    const cStat = document.getElementById("totalCustomersStat");
    const pStat = document.getElementById("totalProductsStat");
    const rStat = document.getElementById("totalRevenueStat");
    if (cStat) cStat.textContent = customers.length;
    if (pStat) pStat.textContent = products.length;
    if (rStat) {
      const rev = orders
        .filter((o) => o.status === "completed")
        .reduce((s, o) => s + Number(o.amount), 0);
      rStat.textContent = rev.toLocaleString("vi-VN") + " VNĐ";
    }
  }

  function renderChart() {
    const ctx = document.getElementById("orderStatusChart");
    if (!ctx) return;
    let p = 0,
      c = 0,
      x = 0;
    orders.forEach((o) => {
      if (o.status == "pending") p++;
      else if (o.status == "completed") c++;
      else if (o.status == "cancelled") x++;
    });
    if (orderChartInstance) orderChartInstance.destroy();
    orderChartInstance = new Chart(ctx.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: ["Đang xử lý", "Hoàn thành", "Đã hủy"],
        datasets: [
          {
            data: [p, c, x],
            backgroundColor: ["#ffc107", "#198754", "#dc3545"],
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  }

  function renderAllProducts() {
    if (!productListContainer) return;
    const term = (
      document.getElementById("searchProducts")?.value || ""
    ).toLowerCase();
    productListContainer.innerHTML = "";
    products
      .filter((p) => p.name.toLowerCase().includes(term))
      .forEach((p) => {
        const badge =
          p.stock > 0
            ? `<span class="badge bg-success position-absolute top-0 end-0 m-2">Còn: ${p.stock}</span>`
            : `<span class="badge bg-danger position-absolute top-0 end-0 m-2">Hết</span>`;
        const col = document.createElement("div");
        col.className = "col";
        col.dataset.id = p.id;
        col.innerHTML = `<div class="card h-100 shadow-sm"><img src="${
          p.img
        }" class="card-img-top" style="height:150px;object-fit:cover;">${badge}<div class="card-body p-2"><h6 class="card-title text-truncate">${
          p.name
        }</h6><p class="text-danger fw-bold small">${Number(
          p.price
        ).toLocaleString()}đ</p></div><div class="card-footer bg-white border-0 text-end p-2"><button class="btn btn-sm btn-warning edit-btn"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger del-btn"><i class="fas fa-trash"></i></button></div></div>`;
        productListContainer.appendChild(col);
      });
  }

  function renderAllOrders() {
    const tbody = document.getElementById("orderTableBody");
    if (!tbody) return;
    const term = (
      document.getElementById("searchOrders")?.value || ""
    ).toLowerCase();
    tbody.innerHTML = "";
    const filtered = orders.filter((o) =>
      o.customerName.toLowerCase().includes(term)
    );
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center text-muted">Không có đơn hàng nào</td></tr>';
      return;
    }
    filtered.forEach((o) => {
      const row = document.createElement("tr");
      row.dataset.id = o.id;
      let badge =
        o.status == "completed"
          ? "bg-success"
          : o.status == "cancelled"
          ? "bg-danger"
          : "bg-warning text-dark";
      row.innerHTML = `<td><small>${o.id.substring(0, 6)}</small></td><td>${
        o.customerName
      }</td><td>${o.date}</td><td><span class="badge ${badge}">${
        o.statusText
      }</span></td><td class="fw-bold">${Number(
        o.amount
      ).toLocaleString()}</td><td class="text-end"><button class="btn btn-sm btn-secondary view-btn" title="Chi tiết"><i class="fas fa-eye"></i></button> <button class="btn btn-sm btn-warning edit-btn" title="Sửa"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger del-btn" title="Xóa"><i class="fas fa-trash"></i></button></td>`;
      tbody.appendChild(row);
    });
  }

  function renderAllCustomers() {
    const tbody = document.getElementById("customerTableBody");
    if (!tbody) return;
    const term = (
      document.getElementById("searchCustomers")?.value || ""
    ).toLowerCase();
    tbody.innerHTML = "";
    customers
      .filter((c) => c.name.toLowerCase().includes(term))
      .forEach((c) => {
        const row = document.createElement("tr");
        row.dataset.id = c.id;
        row.innerHTML = `<td><small>${c.id.substring(0, 5)}</small></td><td>${
          c.name
        }</td><td>${c.email}</td><td>${c.phone}</td><td>${Number(
          c.total || 0
        ).toLocaleString()}</td><td class="text-end"><button class="btn btn-sm btn-warning edit-btn"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger del-btn"><i class="fas fa-trash"></i></button></td>`;
        tbody.appendChild(row);
      });
  }

  function renderAllBanners() {
    const tbody = document.getElementById("bannerTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";
    banners.forEach((b) => {
      const row = document.createElement("tr");
      row.dataset.id = b.id;
      row.innerHTML = `<td><img src="${b.imgUrl}" style="height:40px;"></td><td class="small text-truncate" style="max-width:150px;">${b.imgUrl}</td><td class="text-end"><button class="btn btn-sm btn-danger del-btn"><i class="fas fa-trash"></i></button></td>`;
      tbody.appendChild(row);
    });
  }

  // --- MODALS & CLICK HANDLERS ---
  const modals = {
    product: new bootstrap.Modal(document.getElementById("productModal")),
    order: new bootstrap.Modal(document.getElementById("orderModal")),
    customer: new bootstrap.Modal(document.getElementById("customerModal")),
    orderDetail: new bootstrap.Modal(
      document.getElementById("orderDetailModal")
    ),
  };

  // Product Actions
  document
    .getElementById("productListContainer")
    ?.addEventListener("click", (e) => {
      const id = e.target.closest(".col")?.dataset.id;
      if (!id) return;
      if (e.target.closest(".edit-btn")) {
        const p = products.find((i) => i.id === id);
        document.getElementById("productName").value = p.name;
        document.getElementById("productPrice").value = p.price;
        document.getElementById("productStock").value = p.stock;
        document.getElementById("productCategory").value = p.category;
        document.getElementById("productImageURL").value = p.img;
        document.getElementById("productDescription").value = p.desc;
        document.getElementById("editProductId").value = id;
        document.getElementById("productModalLabel").textContent =
          "Sửa Sản Phẩm";
        modals.product.show();
      }
      if (e.target.closest(".del-btn"))
        Swal.fire({
          title: "Xóa?",
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#d33",
        }).then((r) => {
          if (r.isConfirmed)
            db.collection("products")
              .doc(id)
              .delete()
              .then(() => showNotif("Đã xóa!"));
        });
    });

  // Order Actions
  document.getElementById("orderTableBody")?.addEventListener("click", (e) => {
    const id = e.target.closest("tr")?.dataset.id;
    if (!id) return;
    const o = orders.find((i) => i.id === id);
    if (e.target.closest(".view-btn")) {
      document.getElementById("detailOrderId").textContent =
        "#" + o.id.substring(0, 6);
      document.getElementById("detailCustomerName").textContent =
        o.customerName;
      document.getElementById("detailCustomerEmail").textContent =
        o.customerEmail || "N/A";
      document.getElementById("detailCustomerPhone").textContent =
        o.customerPhone || "N/A";
      document.getElementById("detailOrderDate").textContent = o.date;
      document.getElementById(
        "detailOrderStatus"
      ).innerHTML = `<span class="badge ${
        o.status == "completed"
          ? "bg-success"
          : o.status == "cancelled"
          ? "bg-danger"
          : "bg-warning text-dark"
      }">${o.statusText}</span>`;
      document.getElementById("detailTotalAmount").textContent =
        Number(o.amount).toLocaleString() + " VNĐ";
      const tbody = document.getElementById("detailItemsTable");
      tbody.innerHTML = "";
      if (o.items)
        o.items.forEach((i) => {
          tbody.innerHTML += `<tr><td><img src="${
            i.img
          }" style="width:40px"></td><td>${
            i.name
          }</td><td class="text-end">${Number(
            i.price
          ).toLocaleString()}</td><td class="text-center">1</td><td class="text-end">${Number(
            i.price
          ).toLocaleString()}</td></tr>`;
        });
      else
        tbody.innerHTML =
          '<tr><td colspan="5" class="text-center">Không có sản phẩm</td></tr>';
      modals.orderDetail.show();
    }
    if (e.target.closest(".edit-btn")) {
      document.getElementById("orderCustomerName").value = o.customerName;
      document.getElementById("orderDate").value = o.dateInput;
      document.getElementById("orderAmount").value = o.amount;
      document.getElementById("orderStatus").value = o.status;
      document.getElementById("editOrderId").value = id;
      document.getElementById("orderModalLabel").textContent = "Sửa Đơn Hàng";
      modals.order.show();
    }
    if (e.target.closest(".del-btn"))
      Swal.fire({
        title: "Xóa?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
      }).then((r) => {
        if (r.isConfirmed)
          db.collection("orders")
            .doc(id)
            .delete()
            .then(() => showNotif("Đã xóa!"));
      });
  });

  // Customer & Banner Actions
  document
    .getElementById("customerTableBody")
    ?.addEventListener("click", (e) => {
      const id = e.target.closest("tr")?.dataset.id;
      if (!id) return;
      if (e.target.closest(".edit-btn")) {
        const c = customers.find((i) => i.id === id);
        document.getElementById("customerName").value = c.name;
        document.getElementById("customerEmail").value = c.email;
        document.getElementById("customerPhone").value = c.phone;
        document.getElementById("editCustomerId").value = id;
        document.getElementById("customerModalLabel").textContent =
          "Sửa Khách Hàng";
        modals.customer.show();
      }
      if (e.target.closest(".del-btn"))
        Swal.fire({
          title: "Xóa?",
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#d33",
        }).then((r) => {
          if (r.isConfirmed)
            db.collection("customers")
              .doc(id)
              .delete()
              .then(() => showNotif("Đã xóa!"));
        });
    });
  document.getElementById("bannerTableBody")?.addEventListener("click", (e) => {
    const id = e.target.closest("tr")?.dataset.id;
    if (e.target.closest(".del-btn") && id)
      Swal.fire({
        title: "Xóa?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
      }).then((r) => {
        if (r.isConfirmed)
          db.collection("banners")
            .doc(id)
            .delete()
            .then(() => showNotif("Đã xóa!"));
      });
  });

  // --- FORMS ---
  const pForm = document.getElementById("productForm");
  document.getElementById("btnOpenAddProduct").addEventListener("click", () => {
    pForm.reset();
    document.getElementById("editProductId").value = "";
    document.getElementById("productModalLabel").textContent =
      "Thêm Sản Phẩm Mới";
  });
  pForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("editProductId").value;
    const data = {
      name: document.getElementById("productName").value,
      price: Number(document.getElementById("productPrice").value),
      stock: Number(document.getElementById("productStock").value),
      category: document.getElementById("productCategory").value,
      img:
        document.getElementById("productImageURL").value ||
        `https://via.placeholder.com/300x200?text=No+Image`,
      desc: document.getElementById("productDescription").value,
    };
    const action = id
      ? db.collection("products").doc(id).update(data)
      : ((data.timestamp = firebase.firestore.FieldValue.serverTimestamp()),
        db.collection("products").add(data));
    action
      .then(() => {
        showNotif(id ? "Đã cập nhật!" : "Đã thêm!");
        modals.product.hide();
      })
      .catch((err) => showError(err.message));
  });

  const oForm = document.getElementById("orderForm");
  document.getElementById("btnOpenAddOrder").addEventListener("click", () => {
    oForm.reset();
    document.getElementById("editOrderId").value = "";
    document.getElementById("orderModalLabel").textContent =
      "Thêm Đơn Hàng Mới";
  });
  oForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("editOrderId").value;
    const dRaw = document.getElementById("orderDate").value;
    const dParts = dRaw.split("-");
    const stVal = document.getElementById("orderStatus").value;
    const stMap = {
      pending: { t: "Đang xử lý", c: "pending" },
      completed: { t: "Hoàn thành", c: "completed" },
      cancelled: { t: "Đã hủy", c: "cancelled" },
    };
    const data = {
      customerName: document.getElementById("orderCustomerName").value,
      date: `${dParts[2]}/${dParts[1]}/${dParts[0]}`,
      dateInput: dRaw,
      amount: Number(document.getElementById("orderAmount").value),
      status: stMap[stVal].c,
      statusText: stMap[stVal].t,
    };
    const action = id
      ? db.collection("orders").doc(id).update(data)
      : ((data.timestamp = firebase.firestore.FieldValue.serverTimestamp()),
        db.collection("orders").add(data));
    action
      .then(() => {
        showNotif("Thành công!");
        modals.order.hide();
      })
      .catch((err) => showError(err.message));
  });

  const cForm = document.getElementById("customerForm");
  document
    .getElementById("btnOpenAddCustomer")
    .addEventListener("click", () => {
      cForm.reset();
      document.getElementById("editCustomerId").value = "";
      document.getElementById("customerModalLabel").textContent =
        "Thêm Khách Hàng Mới";
    });
  cForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("editCustomerId").value;
    const data = {
      name: document.getElementById("customerName").value,
      email: document.getElementById("customerEmail").value,
      phone: document.getElementById("customerPhone").value,
    };
    const action = id
      ? db.collection("customers").doc(id).update(data)
      : ((data.total = 0),
        (data.timestamp = firebase.firestore.FieldValue.serverTimestamp()),
        db.collection("customers").add(data));
    action
      .then(() => {
        showNotif("Thành công!");
        modals.customer.hide();
      })
      .catch((err) => showError(err.message));
  });
  document.getElementById("bannerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const url = document.getElementById("bannerImageURL").value;
    if (url)
      db.collection("banners")
        .add({
          imgUrl: url,
          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        })
        .then(() => {
          showNotif("Đã thêm!");
          document.getElementById("bannerForm").reset();
        });
  });

  // --- NAVIGATION ---
  navButtons.forEach((b) =>
    b.addEventListener("click", function () {
      pages.forEach((p) => p.classList.remove("active"));
      navButtons.forEach((n) => n.classList.remove("active"));
      this.classList.add("active");
      const idMap = {
        btnShowDashboard: "pageDashboard",
        btnShowProducts: "pageProducts",
        btnShowOrders: "pageOrders",
        btnShowCustomers: "pageCustomers",
        btnShowBanners: "pageBanners",
      };
      document.getElementById(idMap[this.id]).classList.add("active");
    })
  );
});
