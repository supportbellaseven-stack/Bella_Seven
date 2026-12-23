const express = require("express");
const router = express.Router();
const multer = require("multer");
const cloudinary = require("cloudinary").v2;

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post("/", upload.single("image"), async (req, res) => {
  try {
    const file = req.file;

    const stream = cloudinary.uploader.upload_stream(
      { folder: "bella-seven" },
      (error, result) => {
        if (error) {
          return res.status(500).json({ error: "Upload failed" });
        }
        res.json({ url: result.secure_url });
      }
    );

    stream.end(file.buffer);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;