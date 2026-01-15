const express = require("express");
const multer = require("multer");
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;


// Ensure folders exist
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
if (!fs.existsSync("public")) fs.mkdirSync("public");

app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));


// Temporary in-memory queue
let filesQueue = [];

// Multer config
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "_" + file.originalname);
  }
});
const upload = multer({ storage });

// Generate QR
app.get("/generate-qr", async (req, res) => {
  const shopId = uuidv4();

  // 🔴 CHANGE IP IF NEEDED
  const SERVER_IP = "0.0.0.0"; // placeholder
  const baseUrl = `${req.protocol}://${req.get("host")}`;
const url = `${baseUrl}/upload.html?shop=${shopId}`;


  const qr = await QRCode.toDataURL(url);

  res.send(`
    <h2>Shop QR Code</h2>
    <img src="${qr}" />
    <p>${url}</p>
    <p><a href="/dashboard.html" target="_blank">Open Dashboard</a></p>
  `);
});

// Upload endpoint
app.post("/upload", upload.single("file"), (req, res) => {
  const fileData = {
    id: uuidv4(),
    username: req.body.username,
    filename: req.file.filename,
    original: req.file.originalname,
    time: new Date().toLocaleTimeString()
  };

  filesQueue.push(fileData);

  // Auto delete after 30 minutes
  setTimeout(() => {
    filesQueue = filesQueue.filter(f => f.id !== fileData.id);
    fs.unlink(path.join("uploads", fileData.filename), () => {});
  }, 30 * 60 * 1000);

  res.send("File sent to shopkeeper successfully.");
});

// Dashboard API
app.get("/files", (req, res) => {
  res.json(filesQueue);
});

// Mark file as done
app.delete("/files/:id", (req, res) => {
  filesQueue = filesQueue.filter(f => f.id !== req.params.id);
  res.sendStatus(200);
});

// 🚨 IMPORTANT: listen on all interfaces
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on all interfaces at port ${PORT}`);
});
