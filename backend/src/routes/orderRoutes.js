const express = require("express");
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStatus,
} = require("../controllers/orderController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Customer can place an order
router.post("/", createOrder);
router.get("/:id/status", getOrderStatus);

// Only admins can view and manage orders
router.get("/", protect, authorize("admin"), getAllOrders);

router.patch(
  "/:id/status",
  protect,
  authorize("admin"),
  updateOrderStatus
);
module.exports = router;