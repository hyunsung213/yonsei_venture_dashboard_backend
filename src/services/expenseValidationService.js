const { Op, fn, col } = require("sequelize");
const { PURPOSE_RULES } = require("../constants/budgetRules");
const { FUND_TYPES } = require("../constants/enums");
const { ExpenseDetail } = require("../models");
const { ApiError } = require("../utils/errors");

const assertPositiveInteger = (value, fieldName) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative integer`);
  }
};

const validateExpenseInput = async ({
  team,
  fundingPurpose,
  fundType,
  amount,
  currentExpenseId = null,
}) => {
  assertPositiveInteger(amount, "amount");

  const rules = PURPOSE_RULES[fundingPurpose];
  if (!rules) {
    throw new ApiError(400, `Invalid funding_purpose: ${fundingPurpose}`);
  }

  if (rules.perCaseMaxExclusive != null && amount >= rules.perCaseMaxExclusive) {
    throw new ApiError(
      400,
      `${fundingPurpose} must be less than ${rules.perCaseMaxExclusive.toLocaleString()} KRW per case`
    );
  }

  if (rules.perCaseMinInclusive != null && amount < rules.perCaseMinInclusive) {
    throw new ApiError(
      400,
      `${fundingPurpose} must be at least ${rules.perCaseMinInclusive.toLocaleString()} KRW per case`
    );
  }

  const where = {
    team_id: team.id,
    fund_type: fundType,
    funding_purpose: fundingPurpose,
  };

  if (currentExpenseId) {
    where.id = { [Op.ne]: currentExpenseId };
  }

  const usedBySamePurpose =
    (await ExpenseDetail.sum("amount", {
      where,
    })) || 0;

  const projectedBySamePurpose = usedBySamePurpose + amount;
  const supportFund = team.support_fund;

  if (
    fundType === FUND_TYPES.SUPPORT_FUND &&
    rules.supportFundRatioLimit != null &&
    projectedBySamePurpose >= supportFund * rules.supportFundRatioLimit
  ) {
    const ratioPercent = Math.round(rules.supportFundRatioLimit * 100);
    throw new ApiError(
      400,
      `${fundingPurpose} total must stay below ${ratioPercent}% of support_fund`
    );
  }

  const whereAllSameFundType = {
    team_id: team.id,
    fund_type: fundType,
  };
  if (currentExpenseId) {
    whereAllSameFundType.id = { [Op.ne]: currentExpenseId };
  }

  const currentlyUsed =
    (await ExpenseDetail.sum("amount", { where: whereAllSameFundType })) || 0;
  const projectedUsage = currentlyUsed + amount;
  const fundBudget =
    fundType === FUND_TYPES.SUPPORT_FUND
      ? team.support_fund
      : team.talent_scholarship;

  if (projectedUsage > fundBudget) {
    throw new ApiError(400, `${fundType} balance is insufficient`);
  }
};

const getTeamFundUsage = async (teamId) => {
  const rows = await ExpenseDetail.findAll({
    attributes: [
      "fund_type",
      [fn("SUM", col("amount")), "used_amount"],
    ],
    where: { team_id: teamId },
    group: ["fund_type"],
    raw: true,
  });

  return rows.reduce((acc, row) => {
    acc[row.fund_type] = Number(row.used_amount || 0);
    return acc;
  }, {});
};

module.exports = {
  validateExpenseInput,
  getTeamFundUsage,
};
