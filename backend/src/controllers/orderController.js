
const mongoose = require("mongoose");
const Order = require("../models/Order");
const MenuItem = require("../models/MenuItem");

// 1. Create a new customer order
async function createOrder(req, res) {
  try {
    const { customerName, tableNumber, items } = req.body;

    if (
      !customerName?.trim() ||
      tableNumber === undefined ||
      tableNumber === null ||
      !String(tableNumber).trim() ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 30
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, table number and valid cart items are required.",
      });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const quantity = Number(item.quantity);

      if (
        !item.menuItemId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item or quantity.",
        });
      }

      if (!mongoose.isValidObjectId(item.menuItemId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item ID.",
        });
      }

      const food = await MenuItem.findById(item.menuItemId);

      if (!food || food.isAvailable === false) {
        return res.status(400).json({
          success: false,
          message: "A selected food item is unavailable.",
        });
      }

      orderItems.push({
        menuItemId: food._id,
        name: food.name,
        price: food.price,
        quantity,
      });

      totalAmount += food.price * quantity;
    }

    const order = await Order.create({
      customerName: customerName.trim(),
      tableNumber: String(tableNumber).trim(),
      items: orderItems,
      totalAmount,
    });

    const io = req.app.get("io");

    if (io) {
      io.to("admin-room").emit("newOrder", order);
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
    });
  } catch (error) {
    console.error("Create order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not place order. Please try again.",
    });
  }
}

// 2. Get all orders (Admin only)
async function getAllOrders(req, res) {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
    });
  }
}

// 3. Update order status (Admin only)
async function updateOrderStatus(req, res) {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "placed",
      "preparing",
      "ready",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const io = req.app.get("io");

    if (io) {
      io.to("admin-room").emit("orderUpdated", order);
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully!",
      order,
    });
  } catch (error) {
    console.error("Update order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status.",
    });
  }
}
// Get a single order's status
async function getOrderStatus(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(id).select(
      "status createdAt tableNumber items totalAmount"
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get order status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order status",
    });
  }
}

module.exports = {
  createOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStatus,
};