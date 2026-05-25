const { TEAM_BUDGET_MATRIX } = require("../constants/budgetRules");
const { ApiError } = require("../utils/errors");

const getDefaultBudget = (teamType, season) => {
  const byTeamType = TEAM_BUDGET_MATRIX[teamType];
  if (!byTeamType) {
    throw new ApiError(400, `Invalid team_type: ${teamType}`);
  }

  const budget = byTeamType[season];
  if (!budget) {
    throw new ApiError(400, `Invalid season: ${season}`);
  }

  return budget;
};

module.exports = {
  getDefaultBudget,
};
