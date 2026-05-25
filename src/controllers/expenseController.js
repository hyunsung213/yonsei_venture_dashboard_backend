const { Op } = require("sequelize");
const { ExpenseDetail, Team } = require("../models");
const { validateExpenseInput } = require("../services/expenseValidationService");
const { ApiError } = require("../utils/errors");

const EXCEL_SCHEMA_COLUMNS = Object.freeze([
  "id",
  "team_id",
  "team_name",
  "executed_at",
  "fund_type",
  "funding_purpose",
  "item_name",
  "purpose",
  "specification",
  "unit_price",
  "quantity",
  "amount",
  "created_at",
  "updated_at",
]);

const getTeamOr404 = async (teamId) => {
  const team = await Team.findByPk(teamId);
  if (!team) throw new ApiError(404, "Team not found");
  return team;
};

const buildAmount = (unitPrice, quantity) => {
  const parsedUnitPrice = Number(unitPrice);
  const parsedQuantity = Number(quantity);
  if (!Number.isInteger(parsedUnitPrice) || parsedUnitPrice < 0) {
    throw new ApiError(400, "unit_price must be a non-negative integer");
  }
  if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
    throw new ApiError(400, "quantity must be a positive integer");
  }
  return parsedUnitPrice * parsedQuantity;
};

const listExpenses = async (req, res, next) => {
  try {
    const team = await getTeamOr404(req.params.teamId);
    const { funding_purpose, fund_type, start_date, end_date } = req.query;

    const where = { team_id: team.id };
    if (funding_purpose) where.funding_purpose = funding_purpose;
    if (fund_type) where.fund_type = fund_type;

    if (start_date || end_date) {
      where.executed_at = {};
      if (start_date) where.executed_at[Op.gte] = start_date;
      if (end_date) where.executed_at[Op.lte] = end_date;
    }

    const rows = await ExpenseDetail.findAll({
      where,
      order: [["executed_at", "ASC"], ["id", "ASC"]],
      raw: true,
    });

    const tableRows = rows.map((row) => ({
      id: row.id,
      team_id: row.team_id,
      team_name: team.team_name,
      executed_at: row.executed_at,
      fund_type: row.fund_type,
      funding_purpose: row.funding_purpose,
      item_name: row.item_name,
      purpose: row.purpose,
      specification: row.specification || "",
      unit_price: row.unit_price,
      quantity: row.quantity,
      amount: row.amount,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    res.json({
      schema: EXCEL_SCHEMA_COLUMNS,
      rows: tableRows,
      total_count: tableRows.length,
    });
  } catch (error) {
    next(error);
  }
};

const getExpenseById = async (req, res, next) => {
  try {
    await getTeamOr404(req.params.teamId);
    const expense = await ExpenseDetail.findOne({
      where: { id: req.params.expenseId, team_id: req.params.teamId },
    });
    if (!expense) throw new ApiError(404, "Expense detail not found");

    res.json({ expense });
  } catch (error) {
    next(error);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const team = await getTeamOr404(req.params.teamId);
    const {
      item_name,
      purpose,
      funding_purpose,
      fund_type,
      specification,
      unit_price,
      quantity,
      executed_at,
    } = req.body;

    if (
      !item_name ||
      !purpose ||
      !funding_purpose ||
      !fund_type ||
      unit_price == null ||
      quantity == null ||
      !executed_at
    ) {
      throw new ApiError(
        400,
        "item_name, purpose, funding_purpose, fund_type, unit_price, quantity, executed_at are required"
      );
    }

    const amount = buildAmount(unit_price, quantity);
    await validateExpenseInput({
      team,
      fundingPurpose: funding_purpose,
      fundType: fund_type,
      amount,
    });

    const expense = await ExpenseDetail.create({
      team_id: team.id,
      item_name,
      purpose,
      funding_purpose,
      fund_type,
      specification: specification ?? null,
      unit_price,
      quantity,
      amount,
      executed_at,
    });

    res.status(201).json({ expense });
  } catch (error) {
    next(error);
  }
};

const updateExpense = async (req, res, next) => {
  try {
    const team = await getTeamOr404(req.params.teamId);
    const expense = await ExpenseDetail.findOne({
      where: { id: req.params.expenseId, team_id: req.params.teamId },
    });
    if (!expense) throw new ApiError(404, "Expense detail not found");

    const nextPayload = {
      item_name: req.body.item_name ?? expense.item_name,
      purpose: req.body.purpose ?? expense.purpose,
      funding_purpose: req.body.funding_purpose ?? expense.funding_purpose,
      fund_type: req.body.fund_type ?? expense.fund_type,
      specification: req.body.specification ?? expense.specification,
      unit_price: req.body.unit_price ?? expense.unit_price,
      quantity: req.body.quantity ?? expense.quantity,
      executed_at: req.body.executed_at ?? expense.executed_at,
    };

    const amount = buildAmount(nextPayload.unit_price, nextPayload.quantity);
    await validateExpenseInput({
      team,
      fundingPurpose: nextPayload.funding_purpose,
      fundType: nextPayload.fund_type,
      amount,
      currentExpenseId: expense.id,
    });

    await expense.update({
      ...nextPayload,
      amount,
    });

    res.json({ expense });
  } catch (error) {
    next(error);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    await getTeamOr404(req.params.teamId);
    const expense = await ExpenseDetail.findOne({
      where: { id: req.params.expenseId, team_id: req.params.teamId },
    });
    if (!expense) throw new ApiError(404, "Expense detail not found");

    await expense.destroy();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
};
