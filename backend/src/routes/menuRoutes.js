
const express = require("express");
const router = express.Router();

const {
  getMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require("../controllers/menuController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Public: Get all available menu items
router.get("/", getMenu);

// Admin-only routes
router.post("/", protect, authorize("admin"), createMenuItem);
router.patch("/:id", protect, authorize("admin"), updateMenuItem);
router.delete("/:id", protect, authorize("admin"), deleteMenuItem);

module.exports = router;
