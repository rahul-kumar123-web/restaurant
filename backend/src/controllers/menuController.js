const MenuItem = require("../models/MenuItem");

// Customer: saare available food items dekh sakta hai
exports.getMenu = async (req, res, next) => {
  try {
    const menu = await MenuItem.find({ isAvailable: true })
      .sort({ category: 1, name: 1 });

    res.json({
      success: true,
      count: menu.length,
      menu,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: food item add karega
exports.createMenuItem = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      imageUrl,
      isVeg,
      isAvailable,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid name, category and price are required",
      });
    }

    const item = await MenuItem.create({
      name: name.trim(),
      description,
      price: Number(price),
      category: category.trim(),
      imageUrl,
      isVeg: isVeg ?? true,
      isAvailable: isAvailable ?? true,
    });

    res.status(201).json({
      success: true,
      message: "Food item created successfully",
      item,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: food item update karega
exports.updateMenuItem = async (req, res, next) => {
  try {
    const updates = {};
    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "imageUrl",
      "isVeg",
      "isAvailable",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (
      updates.price !== undefined &&
      (
        updates.price === "" ||
        !Number.isFinite(Number(updates.price)) ||
        Number(updates.price) < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }

    if (updates.name !== undefined) {
      if (typeof updates.name !== "string" || !updates.name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }
      updates.name = updates.name.trim();
    }

    if (updates.category !== undefined) {
      if (
        typeof updates.category !== "string" ||
        !updates.category.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Category cannot be empty",
        });
      }
      updates.category = updates.category.trim();
    }

    if (
      updates.isVeg !== undefined &&
      typeof updates.isVeg !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isVeg must be true or false",
      });
    }

    if (
      updates.isAvailable !== undefined &&
      typeof updates.isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
    }

    const item = await MenuItem.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Food item not found",
      });
    }

    res.json({
      success: true,
      message: "Food item updated successfully",
      item,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid food item ID",
      });
    }
    next(error);
  }
};

// Admin: food item delete karega
exports.deleteMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Food item not found",
      });
    }

    res.json({
      success: true,
      message: "Food item deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid food item ID",
      });
    }
    next(error);
  }
};