const express = require("express");
const {
  listTeamsDashboard,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  upsertTeamsByClassification,
} = require("../controllers/teamController");
const {
  listExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
} = require("../controllers/expenseController");

const router = express.Router();

router.get("/dashboard", listTeamsDashboard);
router.post("/import-teams", upsertTeamsByClassification);
router.post("/", createTeam);
router.get("/:teamId", getTeamById);
router.patch("/:teamId", updateTeam);
router.delete("/:teamId", deleteTeam);

router.get("/:teamId/expenses", listExpenses);
router.post("/:teamId/expenses", createExpense);
router.get("/:teamId/expenses/:expenseId", getExpenseById);
router.patch("/:teamId/expenses/:expenseId", updateExpense);
router.delete("/:teamId/expenses/:expenseId", deleteExpense);

module.exports = router;
