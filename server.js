const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "THAY_BANG_CHUOI_BI_MAT_DAI_IT_NHAT_32_KY_TU";

const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads");
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

for (const dir of [DATA_DIR, UPLOAD_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const files = {
  users: path.join(DATA_DIR, "users.json"),
  books: path.join(DATA_DIR, "books.json"),
  messages: path.join(DATA_DIR, "messages.json"),
  categories: path.join(DATA_DIR, "categories.json")
};

const initialCategories = [
  { id: "DM01", name: "Công nghệ thông tin" },
  { id: "DM02", name: "Kinh tế - Quản lý" },
  { id: "DM03", name: "Luật - Quản lý nhà nước" },
  { id: "DM04", name: "Ngoại ngữ" },
  { id: "DM05", name: "Khoa học sức khỏe" },
  { id: "DM06", name: "Nông nghiệp - Môi trường" },
  { id: "DM07", name: "Đại cương" }
];

function readData(key) {
  try {
    return JSON.parse(fs.readFileSync(files[key], "utf8"));
  } catch {
    return [];
  }
}

function writeData(key, data) {
  const temp = files[key] + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(temp, files[key]);
}

for (const key of Object.keys(files)) {
  if (!fs.existsSync(files[key])) {
    writeData(key, key === "categories" ? initialCategories : []);
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP."));
  }
});

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(FRONTEND_DIR));

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}


function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập."
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = readData("users").find(item => item.id === decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản không còn tồn tại."
      });
    }

    req.user = publicUser(user);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Phiên đăng nhập đã hết hạn."
    });
  }
}

function admin(req, res, next) {
  if (!req.user || req.user.role !== "Chủ") {
    return res.status(403).json({
      success: false,
      message: "Chỉ tài khoản Chủ mới được thực hiện chức năng này."
    });
  }

  next();
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "Chủ" ? "Chủ" : "Thành viên",
    createdAt: user.createdAt
  };
}

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "TraoSach TVU API đang hoạt động.",
    storage: "JSON"
  });
});

app.get("/api/categories", (req, res) => {
  res.json({
    success: true,
    data: readData("categories")
  });
});


function normalizeSearchText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

app.get("/api/books", (req, res) => {
  try {
    const books = readData("books").filter(book => !book.deleted);

    const {
      q = "",
      category = "",
      condition = "",
      sort = "newest"
    } = req.query;

    let result = books.filter(book => {
      const title = normalizeSearchText(book.title || "");
      const author = normalizeSearchText(book.author || "");
      const description = normalizeSearchText(book.description || "");
      const searchText = `${title} ${author} ${description}`;

      const matchesSearch =
        !q || searchText.includes(normalizeSearchText(q));

      const matchesCategory =
        !category ||
        String(book.categoryId || "").trim() === String(category).trim();

      const matchesCondition =
        !condition ||
        String(book.condition || "").trim() === String(condition).trim();

      return matchesSearch && matchesCategory && matchesCondition;
    });

    if (sort === "price-asc") {
      result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sort === "price-desc") {
      result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else {
      result.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    }

    res.json({
      success: true,
      total: result.length,
      data: result
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách sách:", error);

    res.status(500).json({
      success: false,
      message: "Không thể tải danh sách sách."
    });
  }
});

app.get("/api/books/:id", (req, res) => {
  const book = readData("books").find(
    item => item.id === req.params.id && !item.deleted
  );

  if (!book) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy sách."
    });
  }

  res.json({
    success: true,
    data: book
  });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin."
      });
    }

    if (name.length > 100 || email.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Thông tin quá dài."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Email không hợp lệ."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu cần ít nhất 8 ký tự."
      });
    }

    const users = readData("users");

    if (users.some(user => user.email === email)) {
      return res.status(409).json({
        success: false,
        message: "Email đã được đăng ký."
      });
    }

   const user = {
  id: `ND_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  name,
  email,
  passwordHash: await bcrypt.hash(password, 12),
  role: "Thành viên",
  createdAt: new Date().toISOString()
};

    users.push(user);
    writeData("users", users);

    res.status(201).json({
      success: true,
      message: "Đăng ký thành công.",
      token: makeToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể đăng ký tài khoản."
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const user = readData("users").find(item => item.email === email);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng."
      });
    }

    res.json({
      success: true,
      message: "Đăng nhập thành công.",
      token: makeToken(user),
      user: publicUser(user)
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Không thể đăng nhập."
    });
  }
});

app.get("/api/auth/me", auth, (req, res) => {
  const user = readData("users").find(item => item.id === req.user.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Tài khoản không tồn tại."
    });
  }

  res.json({
    success: true,
    user: publicUser(user)
  });
});

app.post("/api/books", auth, upload.single("image"), (req, res) => {
  const title = String(req.body.title || "").trim();
  const price = Number(req.body.price);

  if (!title || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({
      success: false,
      message: "Tên sách và giá bán hợp lệ là bắt buộc."
    });
  }

  const books = readData("books");

  const book = {
    id: `SACH_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    author: String(req.body.author || "").trim(),
    description: String(req.body.description || "").trim(),
    price,
    condition: String(req.body.condition || "Tốt"),
    categoryId: String(req.body.categoryId || "DM07"),
    image: req.file ? `/uploads/${req.file.filename}` : "",
    contact: String(req.body.contact || "").trim(),
    ownerId: req.user.id,
    ownerName: readData("users").find(
      user => user.id === req.user.id
    )?.name || "",
    createdAt: new Date().toISOString()
  };

  books.push(book);
  writeData("books", books);

  res.status(201).json({
    success: true,
    message: "Đăng sách thành công.",
    data: book
  });
});

app.put("/api/books/:id", auth, upload.single("image"), (req, res) => {
  const books = readData("books");
  const index = books.findIndex(
    book => book.id === req.params.id && !book.deleted
  );

  if (index < 0) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy sách."
    });
  }

  const current = books[index];

  if (current.ownerId !== req.user.id && req.user.role !== "Chủ") {
    return res.status(403).json({
      success: false,
      message: "Bạn không có quyền sửa sách này."
    });
  }

  const price = Number(req.body.price);

  books[index] = {
    ...current,
    title: String(req.body.title || current.title).trim(),
    author: String(req.body.author ?? current.author).trim(),
    description: String(req.body.description ?? current.description).trim(),
    price: Number.isFinite(price) && price >= 0 ? price : current.price,
    condition: String(req.body.condition || current.condition),
    categoryId: String(req.body.categoryId || current.categoryId),
    contact: String(req.body.contact ?? current.contact).trim(),
    image: req.file ? `/uploads/${req.file.filename}` : current.image,
    updatedAt: new Date().toISOString()
  };

  writeData("books", books);

  res.json({
    success: true,
    message: "Cập nhật sách thành công.",
    data: books[index]
  });
});

app.delete("/api/books/:id", auth, (req, res) => {
  const books = readData("books");
  const index = books.findIndex(
    book => book.id === req.params.id && !book.deleted
  );

  if (index < 0) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy sách."
    });
  }

  if (books[index].ownerId !== req.user.id && req.user.role !== "Chủ") {
    return res.status(403).json({
      success: false,
      message: "Bạn không có quyền xóa sách này."
    });
  }

  books[index].deleted = true;
  books[index].deletedAt = new Date().toISOString();

  writeData("books", books);

  res.json({
    success: true,
    message: "Đã xóa sách."
  });
});

app.post("/api/messages", (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim();
  const subject = String(req.body.subject || "").trim();
  const content = String(req.body.content || "").trim();

  if (!name || !email || !content) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng nhập họ tên, email và nội dung."
    });
  }

  const messages = readData("messages");

  const message = {
    id: `TN_${Date.now()}`,
    name,
    email,
    subject,
    content,
    createdAt: new Date().toISOString(),
    status: "Chưa xử lý"
  };

  messages.push(message);
  writeData("messages", messages);

  res.status(201).json({
    success: true,
    message: "Gửi liên hệ thành công."
  });
});

app.get("/api/admin/summary", auth, admin, (req, res) => {
  const books = readData("books").filter(book => !book.deleted);
  const users = readData("users");
  const messages = readData("messages");

  res.json({
    success: true,
    data: {
      books: books.length,
      users: users.length,
      messages: messages.length
    }
  });
});

app.get("/api/admin/books", auth, admin, (req, res) => {
  const books = readData("books").sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  res.json({
    success: true,
    data: books
  });
});

app.get("/api/admin/users", auth, admin, (req, res) => {
  res.json({
    success: true,
    data: readData("users").map(publicUser)
  });
});

app.delete("/api/admin/users/:id", auth, admin, (req, res) => {
  const users = readData("users");
  const index = users.findIndex(user => user.id === req.params.id);

  if (index < 0) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy tài khoản."
    });
  }

  const targetUser = users[index];

  if (targetUser.role === "Chủ") {
    return res.status(403).json({
      success: false,
      message: "Không thể xóa tài khoản Chủ."
    });
  }

  if (targetUser.id === req.user.id) {
    return res.status(403).json({
      success: false,
      message: "Bạn không thể tự xóa tài khoản đang đăng nhập."
    });
  }

  users.splice(index, 1);
  writeData("users", users);

  const books = readData("books");

  const updatedBooks = books.map(book => {
    if (book.ownerId === targetUser.id && !book.deleted) {
      return {
        ...book,
        deleted: true,
        deletedAt: new Date().toISOString()
      };
    }

    return book;
  });

  writeData("books", updatedBooks);

  res.json({
    success: true,
    message: "Đã xóa tài khoản thành viên và ẩn các sách của tài khoản này."
  });
});

app.get("/api/admin/messages", auth, admin, (req, res) => {
  const messages = readData("messages").sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  res.json({
    success: true,
    data: messages
  });
});

app.patch("/api/admin/messages/:id", auth, admin, (req, res) => {
  const messages = readData("messages");
  const message = messages.find(item => item.id === req.params.id);

  if (!message) {
    return res.status(404).json({
      success: false,
      message: "Không tìm thấy tin nhắn."
    });
  }

  message.status = String(req.body.status || "Đã xử lý");
  writeData("messages", messages);

  res.json({
    success: true,
    message: "Đã cập nhật trạng thái."
  });
});

app.use((error, req, res, next) => {
  res.status(400).json({
    success: false,
    message: error.message || "Dữ liệu không hợp lệ."
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});


app.listen(PORT, () => {
  console.log("================================");
  console.log("TraoSach TVU - JSON API");
  console.log(`Website: http://localhost:${PORT}`);
  console.log("Luu tru: JSON files");
  console.log("================================");
});
