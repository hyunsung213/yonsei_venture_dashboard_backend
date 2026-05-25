const express = require("express");
const teamRoutes = require("./teamRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

router.use("/teams", teamRoutes);

module.exports = router;
