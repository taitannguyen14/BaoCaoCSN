
const API = "/api";
const $ = selector => document.querySelector(selector);

let token = localStorage.getItem("traosach_token") || "";
let currentUser = null;
let categories = [];
let toastTimer;
let searchTimer;
let adminBooks = [];
let adminUsers = [];
let adminMessages = [];

function notify(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(API + path, {
    ...options,
    headers
  });

  let result = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.message || "Có lỗi xảy ra.");
  }

  return result;
}

function money(value) {
  return new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + " đ";
}

function categoryName(id) {
  return categories.find(item => item.id === id)?.name || "Sách chia sẻ";
}

function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function getData(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.users)) return result.users;
  if (Array.isArray(result?.books)) return result.books;
  if (Array.isArray(result?.messages)) return result.messages;
  return [];
}

async function loadCategories() {
  const result = await api("/categories");

  categories = result.data || [];

  $("#categoryFilter").innerHTML =
    '<option value="">Tất cả danh mục</option>' +
    categories.map(item =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`
    ).join("");

  $("#bookCategory").innerHTML = categories.map(item =>
    `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`
  ).join("");
}

async function loadBooks() {
  const params = new URLSearchParams();

  const searchInput = $("#searchInput");
  const categoryFilter = $("#categoryFilter");
  const sortFilter = $("#sortFilter");

  if (searchInput.value.trim()) {
    params.set("q", searchInput.value.trim());
  }

  if (categoryFilter.value) {
    params.set("category", categoryFilter.value);
  }

  params.set("sort", sortFilter.value);

  try {
    const result = await api("/books?" + params.toString());
    renderBooks(result.data || []);
  } catch (error) {
    $("#bookGrid").innerHTML =
      `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}

function renderBooks(books) {
  if (!books.length) {
    $("#bookGrid").innerHTML = `
      <div class="empty-state">
        Chưa có sách phù hợp. Bạn có thể là người đầu tiên chia sẻ một cuốn sách.
      </div>
    `;
    return;
  }

  $("#bookGrid").innerHTML = books.map(book => `
    <article class="book-card" data-id="${escapeHtml(book.id)}">
      <div class="book-image">
        <img
          src="${book.image ? escapeHtml(book.image) : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80'}"
          alt="Bìa sách ${escapeHtml(book.title)}"
          loading="lazy"
        >
      </div>

      <div class="book-meta">
        <div class="book-category">
          ${escapeHtml(categoryName(book.categoryId))}
        </div>

        <h3 class="book-title">${escapeHtml(book.title)}</h3>

        <div class="book-author">
          ${escapeHtml(book.author || "Chưa cập nhật tác giả")}
        </div>

        <div class="book-bottom">
          <span class="book-price">${money(book.price)}</span>
          <span class="book-condition">${escapeHtml(book.condition || "")}</span>
        </div>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".book-card").forEach(card => {
    card.addEventListener("click", () => {
      showBook(card.dataset.id);
    });
  });
}


async function showBook(id) {
  try {
    const result = await api("/books/" + encodeURIComponent(id));
    const book = result.data;

    const canManage = currentUser &&
      (currentUser.id === book.ownerId || currentUser.role === "Chủ");

    $("#detailDialog").innerHTML = `
      <form method="dialog" class="dialog-close">
        <button aria-label="Đóng">×</button>
      </form>

      <div class="detail-layout">
        <img
          src="${book.image ? escapeHtml(book.image) : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80'}"
          alt="Bìa ${escapeHtml(book.title)}"
        >

        <div>
          <p class="eyebrow">${escapeHtml(categoryName(book.categoryId))}</p>

          <h2>${escapeHtml(book.title)}</h2>

          <p>${escapeHtml(book.author || "Chưa cập nhật tác giả")}</p>

          <p class="detail-price">${money(book.price)}</p>

          <p>Tình trạng: ${escapeHtml(book.condition || "Chưa cập nhật")}</p>

          <p>${escapeHtml(book.description || "Người đăng chưa thêm mô tả.")}</p>

          <p>Người đăng: ${escapeHtml(book.ownerName || "Thành viên TVU")}</p>

          <p>Liên hệ: ${escapeHtml(book.contact || "Người đăng chưa cung cấp thông tin liên hệ.")}</p>

          <button type="button" class="button button-primary" id="contactSeller">
            Liên hệ người đăng
          </button>

          ${
            canManage
              ? `
                <button type="button" class="button button-light" id="editMyBook">
                  Chỉnh sửa sách
                </button>

                <button type="button" class="button button-light" id="deleteMyBook">
                  Xóa sách
                </button>
              `
              : ""
          }
        </div>
      </div>
    `;

    $("#detailDialog").showModal();

    $("#contactSeller").addEventListener("click", () => {
      if (!currentUser) {
        $("#detailDialog").close();
        openAuth();
        return;
      }

      if (book.contact) {
        notify("Thông tin liên hệ: " + book.contact);
      } else {
        notify("Người đăng chưa cung cấp thông tin liên hệ.");
      }
    });

    const editButton = $("#editMyBook");

    if (editButton) {
      editButton.addEventListener("click", () => {
        openEditBook(book);
      });
    }

    const deleteButton = $("#deleteMyBook");

    if (deleteButton) {
      deleteButton.addEventListener("click", async () => {
        if (!confirm("Bạn chắc chắn muốn xóa sách này?")) return;

        try {
          await api("/books/" + encodeURIComponent(book.id), {
            method: "DELETE"
          });

          $("#detailDialog").close();

          notify("Đã xóa sách.");

          await loadBooks();
        } catch (error) {
          notify(error.message);
        }
      });
    }
  } catch (error) {
    notify(error.message);
  }
}

function openEditBook(book) {
  const bookForm = document.getElementById("bookForm");
  const bookDialog = document.getElementById("bookDialog");
  const bookCategory = document.getElementById("bookCategory");

  if (!bookForm || !bookDialog || !bookCategory) {
    notify("Không tìm thấy biểu mẫu chỉnh sửa sách.");
    return;
  }

  bookForm.reset();

  bookForm.elements.title.value = book.title || "";
  bookForm.elements.author.value = book.author || "";
  bookForm.elements.price.value = book.price ?? 0;
  bookForm.elements.condition.value = book.condition || "Tốt";
  bookForm.elements.description.value = book.description || "";
  bookForm.elements.contact.value = book.contact || "";

  bookCategory.value = book.categoryId || "";

  bookForm.dataset.editId = book.id;

  const submitButton = bookForm.querySelector('[type="submit"]');

  if (submitButton) {
    submitButton.textContent = "Lưu thay đổi";
  }

  $("#detailDialog").close();

  bookDialog.showModal();
}


async function refreshUser() {
  if (!token) {
    currentUser = null;
    updateLoginButton();
    return;
  }

  try {
    const result = await api("/auth/me");

    currentUser = result.user || result.data?.user || result.data || null;

    updateLoginButton();
  } catch {
    token = "";
    currentUser = null;

    localStorage.removeItem("traosach_token");

    updateLoginButton();
  }
}

function updateLoginButton() {
  const loginButton = $("#loginOpen");
  const adminButton = $("#adminOpen");

  if (loginButton) {
    loginButton.textContent = currentUser
      ? currentUser.name
      : "Đăng nhập";
  }

  if (adminButton) {
    adminButton.hidden = !currentUser || currentUser.role !== "Chủ";
  }
}

function logout() {
  if (!currentUser) return;

  const confirmLogout = confirm(
    "Bạn có muốn đăng xuất tài khoản " + currentUser.name + " không?"
  );

  if (!confirmLogout) return;

  token = "";
  currentUser = null;

  localStorage.removeItem("traosach_token");

  const adminDialog = $("#adminDialog");

  if (adminDialog?.open) {
    adminDialog.close();
  }

  updateLoginButton();

  notify("Đã đăng xuất thành công.");
}




function openAuth(mode = "login") {
  const dialog = $("#authDialog");
  const form = $("#authForm");
  const title = $("#authTitle");
  const nameWrap = $("#nameWrap");
  const submit = $("#authSubmit");
  const switchText = $("#authSwitch");

  if (!dialog || !form) {
    console.error("Không tìm thấy cửa sổ đăng nhập.");
    return;
  }

  form.reset();
  form.dataset.mode = mode;

  if (mode === "register") {
    title.textContent = "Tạo tài khoản mới.";
    nameWrap.hidden = false;
    nameWrap.querySelector("input").required = true;
    submit.textContent = "Đăng ký tài khoản";
    switchText.innerHTML =
      'Đã có tài khoản? <button type="button">Đăng nhập</button>';
  } else {
    title.textContent = "Chào mừng trở lại.";
    nameWrap.hidden = true;
    nameWrap.querySelector("input").required = false;
    submit.textContent = "Đăng nhập";
    switchText.innerHTML =
      'Chưa có tài khoản? <button type="button">Đăng ký</button>';
  }

  if (!dialog.open) {
    dialog.showModal();
  }
}

$("#authSwitch").addEventListener("click", event => {
  if (event.target.tagName !== "BUTTON") return;

  const currentMode = $("#authForm").dataset.mode || "login";

  openAuth(currentMode === "login" ? "register" : "login");
});
function openBookDialog() {
  if (!currentUser) {
    openAuth();
    return;
  }

  const bookForm = document.getElementById("bookForm");
  const bookDialog = document.getElementById("bookDialog");
  const bookCategory = document.getElementById("bookCategory");

  if (!bookForm || !bookDialog || !bookCategory) {
    console.error("Không tìm thấy thành phần biểu mẫu đăng sách.");
    return;
  }

  bookForm.reset();

  if (categories.length > 0) {
    bookCategory.innerHTML = categories.map(item =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`
    ).join("");
  } else {
    bookCategory.innerHTML =
      '<option value="">Chưa tải được danh mục</option>';

    loadCategories().catch(error => {
      console.error("Lỗi tải danh mục:", error);
    });
  }

  bookDialog.showModal();
}


function closeMobileMenu() {
  $(".main-nav").classList.remove("mobile-visible");
}

/* QUẢN TRỊ */

function requireAdmin() {
  if (!currentUser || currentUser.role !== "Chủ") {
    notify("Bạn không có quyền truy cập khu vực quản trị.");
    return false;
  }

  return true;
}

function setAdminTab(tabName) {
  const sections = {
    overview: $("#adminOverview"),
    books: $("#adminBooks"),
    users: $("#adminUsers"),
    messages: $("#adminMessages")
  };

  Object.entries(sections).forEach(([name, section]) => {
    if (section) section.hidden = name !== tabName;
  });

  document.querySelectorAll("[data-admin-tab]").forEach(button => {
    const active = button.dataset.adminTab === tabName;

    button.classList.toggle("button-primary", active);
    button.classList.toggle("button-light", !active);
  });

  if (tabName === "books") loadAdminBooks();
  if (tabName === "users") loadAdminUsers();
  if (tabName === "messages") loadAdminMessages();
}

async function openAdmin() {
  if (!requireAdmin()) return;

  const dialog = $("#adminDialog");

  if (!dialog) {
    notify("Chưa tìm thấy giao diện quản trị trong index.html.");
    return;
  }

  dialog.showModal();

  setAdminTab("overview");

  await loadAdminSummary();
}

async function loadAdminSummary() {
  if (!requireAdmin()) return;

  try {
    const result = await api("/admin/summary");
    const data = result.data || result;

    const bookCount =
      data.totalBooks ?? data.bookCount ?? data.booksCount ?? data.books ?? 0;

    const userCount =
      data.totalUsers ?? data.userCount ?? data.usersCount ?? data.users ?? 0;

    const messageCount =
      data.totalMessages ?? data.messageCount ?? data.messagesCount ?? data.messages ?? 0;

    $("#adminBookCount").textContent =
      typeof bookCount === "number" ? bookCount : "—";

    $("#adminUserCount").textContent =
      typeof userCount === "number" ? userCount : "—";

    $("#adminMessageCount").textContent =
      typeof messageCount === "number" ? messageCount : "—";
  } catch (error) {
    notify("Không tải được thống kê: " + error.message);
  }
}

async function loadAdminBooks() {
  if (!requireAdmin()) return;

  const container = $("#adminBooksList");
  container.innerHTML = "<p>Đang tải danh sách sách...</p>";

  try {
    const result = await api("/admin/books");
    adminBooks = getData(result);
    renderAdminBooks();
  } catch (error) {
    container.innerHTML =
      `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

function renderAdminBooks() {
  const container = $("#adminBooksList");
  const keyword = normalizeText($("#adminBookSearch")?.value || "");

  const filtered = adminBooks.filter(book => {
    const text = normalizeText(
      `${book.title || ""} ${book.ownerName || ""} ${book.author || ""}`
    );

    return text.includes(keyword);
  });

  if (!filtered.length) {
    container.innerHTML = '<p class="empty-state">Không tìm thấy sách phù hợp.</p>';
    return;
  }

  container.innerHTML = filtered.map(book => `
    <article class="admin-list-item">
      <div class="admin-item-info">
        <strong>${escapeHtml(book.title || "Sách chưa có tên")}</strong>
        <span>Người đăng: ${escapeHtml(book.ownerName || "Chưa rõ")}</span>
        <span>Danh mục: ${escapeHtml(categoryName(book.categoryId))}</span>
        <span>Giá: ${money(book.price)}</span>
      </div>

      <button
        type="button"
        class="button button-light admin-delete-button"
        data-admin-delete-book="${escapeHtml(book.id)}"
      >
        Xóa sách
      </button>
    </article>
  `).join("");

  container.querySelectorAll("[data-admin-delete-book]").forEach(button => {
    button.addEventListener("click", () => {
      deleteAdminBook(button.dataset.adminDeleteBook);
    });
  });
}

async function deleteAdminBook(id) {
  if (!requireAdmin()) return;

  if (!confirm("Bạn chắc chắn muốn xóa sách này khỏi hệ thống?")) return;

  try {
    await api("/books/" + encodeURIComponent(id), {
      method: "DELETE"
    });

    notify("Đã xóa sách.");

    await loadAdminBooks();
    await loadAdminSummary();
    await loadBooks();
  } catch (error) {
    notify(error.message);
  }
}

async function loadAdminUsers() {
  if (!requireAdmin()) return;

  const container = $("#adminUsersList");
  container.innerHTML = "<p>Đang tải danh sách thành viên...</p>";

  try {
    const result = await api("/admin/users");
    adminUsers = getData(result);
    renderAdminUsers();
  } catch (error) {
    container.innerHTML =
      `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

function renderAdminUsers() {
  const container = $("#adminUsersList");
  const keyword = normalizeText($("#adminUserSearch")?.value || "");

  const filtered = adminUsers.filter(user => {
    const text = normalizeText(
      `${user.name || ""} ${user.email || ""}`
    );

    return text.includes(keyword);
  });

  if (!filtered.length) {
    container.innerHTML = '<p class="empty-state">Không tìm thấy thành viên phù hợp.</p>';
    return;
  }

  container.innerHTML = filtered.map(user => {
    const isOwner = user.role === "Chủ";
    const isCurrentUser = currentUser && user.id === currentUser.id;

    return `
      <article class="admin-list-item">
        <div class="admin-item-info">
          <strong>${escapeHtml(user.name || "Chưa có tên")}</strong>
          <span>Email: ${escapeHtml(user.email || "Chưa có email")}</span>
          <span>Vai trò: ${escapeHtml(user.role || "Khách")}</span>
        </div>

        ${
          !isOwner && !isCurrentUser
            ? `<button
                type="button"
                class="button button-light admin-delete-button"
                data-admin-delete-user="${escapeHtml(user.id)}"
              >
                Xóa tài khoản
              </button>`
            : '<span class="admin-protected-label">Được bảo vệ</span>'
        }
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-admin-delete-user]").forEach(button => {
    button.addEventListener("click", () => {
      deleteAdminUser(button.dataset.adminDeleteUser);
    });
  });
}

async function deleteAdminUser(id) {
  if (!requireAdmin()) return;

  if (!confirm("Bạn chắc chắn muốn xóa tài khoản thành viên này?")) return;

  try {
    await api("/admin/users/" + encodeURIComponent(id), {
      method: "DELETE"
    });

    notify("Đã xóa tài khoản thành viên.");

    await loadAdminUsers();
    await loadAdminSummary();
  } catch (error) {
    notify(error.message);
  }
}

async function loadAdminMessages() {
  if (!requireAdmin()) return;

  const container = $("#adminMessagesList");
  container.innerHTML = "<p>Đang tải tin nhắn liên hệ...</p>";

  try {
    const result = await api("/admin/messages");
    adminMessages = getData(result);
    renderAdminMessages();
  } catch (error) {
    container.innerHTML =
      `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

function renderAdminMessages() {
  const container = $("#adminMessagesList");

  if (!adminMessages.length) {
    container.innerHTML = '<p class="empty-state">Chưa có tin nhắn liên hệ.</p>';
    return;
  }

  container.innerHTML = adminMessages.map(message => {
    const status = message.status || message.trangThai || "Chưa xử lý";
    const isDone = normalizeText(status).includes("xu ly") ||
      normalizeText(status).includes("da xu ly") ||
      normalizeText(status).includes("done");

    return `
      <article class="admin-list-item admin-message-item">
        <div class="admin-item-info">
          <strong>${escapeHtml(message.subject || message.title || "Tin nhắn liên hệ")}</strong>
          <span>Người gửi: ${escapeHtml(message.name || message.senderName || "Chưa rõ")}</span>
          <span>Email: ${escapeHtml(message.email || "Chưa có email")}</span>
          <p>${escapeHtml(message.content || message.message || message.noiDung || "")}</p>
          <span>Trạng thái: ${escapeHtml(status)}</span>
        </div>

        <button
          type="button"
          class="button ${isDone ? "button-light" : "button-primary"}"
          data-admin-message-id="${escapeHtml(message.id)}"
          data-admin-message-status="${isDone ? "Chưa xử lý" : "Đã xử lý"}"
        >
          ${isDone ? "Đánh dấu chưa xử lý" : "Đánh dấu đã xử lý"}
        </button>
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-admin-message-id]").forEach(button => {
    button.addEventListener("click", () => {
      updateAdminMessage(
        button.dataset.adminMessageId,
        button.dataset.adminMessageStatus
      );
    });
  });
}

async function updateAdminMessage(id, status) {
  if (!requireAdmin()) return;

  try {
    await api("/admin/messages/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ status })
    });

    notify("Đã cập nhật trạng thái tin nhắn.");

    await loadAdminMessages();
    await loadAdminSummary();
  } catch (error) {
    notify(error.message);
  }
}


const searchInput = $("#searchInput");

if (searchInput) {
  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
      loadBooks();
    }, 300);
  });
}


const categoryFilter = $("#categoryFilter");

if (categoryFilter) {
  categoryFilter.addEventListener("change", () => {
    loadBooks();
  });
}

// SẮP XẾP SÁCH
const sortFilter = $("#sortFilter");

if (sortFilter) {
  sortFilter.addEventListener("change", () => {
    loadBooks();
  });
}



$("#loginOpen").addEventListener("click", () => {
  if (currentUser) {
    logout();
  } else {
    openAuth();
  }
});

const adminOpenButton = $("#adminOpen");

if (adminOpenButton) {
  adminOpenButton.addEventListener("click", openAdmin);
}

document.querySelectorAll("[data-admin-tab]").forEach(button => {
  button.addEventListener("click", () => {
    setAdminTab(button.dataset.adminTab);
  });
});

const adminBookSearch = $("#adminBookSearch");

if (adminBookSearch) {
  adminBookSearch.addEventListener("input", renderAdminBooks);
}


const adminUserSearch = $("#adminUserSearch");

if (adminUserSearch) {
  adminUserSearch.addEventListener("input", renderAdminUsers);
}

$("#sellOpen").addEventListener("click", openBookDialog);

$("#heroSell").addEventListener("click", openBookDialog);

const communitySellButton = $("#communitySell");

if (communitySellButton) {
  communitySellButton.addEventListener("click", openBookDialog);
}

$("#mobileMenu").addEventListener("click", () => {
  $(".main-nav").classList.toggle("mobile-visible");
});

document.querySelectorAll(".main-nav a").forEach(link => {
  link.addEventListener("click", closeMobileMenu);
});

document.querySelectorAll(".category-card").forEach(card => {
  card.addEventListener("click", () => {
    const categoryNameText = normalizeText(card.dataset.categoryName);

    const matchedCategory = categories.find(item =>
      normalizeText(item.name) === categoryNameText
    );

    if (!matchedCategory) {
      notify("Không tìm thấy danh mục này.");
      return;
    }

    $("#categoryFilter").value = matchedCategory.id;

    loadBooks();

    $("#books").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});

$("#authForm").addEventListener("submit", async event => {
  event.preventDefault();

  const authForm = event.currentTarget;
  const form = new FormData(authForm);
  const mode = authForm.dataset.mode;

  const payload = {
    email: form.get("email"),
    password: form.get("password")
  };

  if (mode === "register") {
    payload.name = form.get("name");
  }

  try {
    const result = await api("/auth/" + mode, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    token = result.token;
    currentUser = result.user || result.data?.user || result.data || null;

    localStorage.setItem("traosach_token", token);

    $("#authDialog").close();

    updateLoginButton();

    notify(result.message || "Thao tác thành công.");

    await loadBooks();
  } catch (error) {
    notify(error.message);
  }
});


const bookForm = document.getElementById("bookForm");

if (bookForm) {
  bookForm.addEventListener("submit", async event => {
    event.preventDefault();

    const formElement = event.currentTarget;
    const editId = formElement.dataset.editId || "";
    const form = new FormData(formElement);
    const file = form.get("image");

    if (!file || !file.size) {
      form.delete("image");
    }

    try {
      const url = editId
        ? "/books/" + encodeURIComponent(editId)
        : "/books";

      const result = await api(url, {
        method: editId ? "PUT" : "POST",
        body: form
      });

      formElement.reset();
      delete formElement.dataset.editId;

      const submitButton = formElement.querySelector('[type="submit"]');

      if (submitButton) {
        submitButton.textContent = "Đăng sách";
      }

      const bookDialog = document.getElementById("bookDialog");

      if (bookDialog?.open) {
        bookDialog.close();
      }

      notify(result.message || "Đã lưu thông tin sách.");

      await loadBooks();

      if (currentUser?.role === "Chủ" && $("#adminDialog")?.open) {
        await loadAdminBooks();
        await loadAdminSummary();
      }
    } catch (error) {
      notify(error.message || "Không thể lưu sách.");
    }
  });
}


async function startApp() {
  try {
    await loadCategories();
  } catch (error) {
    console.error("Không tải được danh mục:", error);
  }

  await refreshUser();

  await loadBooks();
}


document.addEventListener("DOMContentLoaded", function () {
  const contactForm = document.getElementById("contactForm");

  if (!contactForm) {
    console.error("Không tìm thấy contactForm trong index.html.");
    return;
  }

  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = contactForm.elements["name"].value.trim();
    const email = contactForm.elements["email"].value.trim();
    const subject = contactForm.elements["subject"].value.trim();
    const content = contactForm.elements["content"].value.trim();

    if (!name || !email || !content) {
      alert("Vui lòng nhập đầy đủ họ tên, email và nội dung.");
      return;
    }

    const button = contactForm.querySelector('button[type="submit"]');
    const oldText = button.innerHTML;

    try {
      button.disabled = true;
      button.textContent = "Đang gửi...";

      const response = await fetch("http://localhost:3000/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          subject,
          content
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gửi liên hệ thất bại.");
      }

      alert("Gửi liên hệ thành công!");
      contactForm.reset();

    } catch (error) {
      console.error("Lỗi gửi liên hệ:", error);
      alert("Không gửi được tin nhắn: " + error.message);

    } finally {
      button.disabled = false;
      button.innerHTML = oldText;
    }
  });
});



startApp();
