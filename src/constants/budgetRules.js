const {
  TEAM_TYPES,
  SEASONS,
  FUNDING_PURPOSES,
} = require("./enums");

const TEAM_BUDGET_MATRIX = Object.freeze({
  [TEAM_TYPES.WAVE_INNOVATION]: {
    [SEASONS.FIRST_HALF]: { supportFund: 6000000, talentScholarship: 0 },
    [SEASONS.SECOND_HALF]: { supportFund: 4000000, talentScholarship: 0 },
  },
  [TEAM_TYPES.WAVE_SERIES]: {
    [SEASONS.FIRST_HALF]: { supportFund: 6000000, talentScholarship: 0 },
    [SEASONS.SECOND_HALF]: { supportFund: 4000000, talentScholarship: 0 },
  },
  [TEAM_TYPES.WAVE_LAB_1]: {
    [SEASONS.FIRST_HALF]: { supportFund: 1000000, talentScholarship: 500000 },
    [SEASONS.SECOND_HALF]: { supportFund: 500000, talentScholarship: 1000000 },
  },
  [TEAM_TYPES.WAVE_LAB_2]: {
    [SEASONS.FIRST_HALF]: { supportFund: 300000, talentScholarship: 250000 },
    [SEASONS.SECOND_HALF]: { supportFund: 200000, talentScholarship: 250000 },
  },
  [TEAM_TYPES.WAVE_LOCAL_PRACTICAL]: {
    [SEASONS.FIRST_HALF]: { supportFund: 1000000, talentScholarship: 500000 },
    [SEASONS.SECOND_HALF]: { supportFund: 500000, talentScholarship: 1000000 },
  },
  [TEAM_TYPES.WAVE_LOCAL_EXPERIENCE]: {
    [SEASONS.FIRST_HALF]: { supportFund: 300000, talentScholarship: 250000 },
    [SEASONS.SECOND_HALF]: { supportFund: 200000, talentScholarship: 250000 },
  },
});

const PURPOSE_RULES = Object.freeze({
  [FUNDING_PURPOSES.OFFICE_SUPPLIES]: {
    perCaseMaxExclusive: 500000,
    supportFundRatioLimit: 0.3,
  },
  [FUNDING_PURPOSES.PRINTED_PROMOTIONAL]: {
    perCaseMaxExclusive: 500000,
  },
  [FUNDING_PURPOSES.MEETING_EXPENSES]: {
    perCaseMaxExclusive: 500000,
    supportFundRatioLimit: 0.15,
  },
  [FUNDING_PURPOSES.PARTICIPATION_FEE]: {},
  [FUNDING_PURPOSES.MATERIALS_COST]: {
    perCaseMinInclusive: 10000,
  },
  [FUNDING_PURPOSES.OUTSOURCING_FEE]: {},
});

module.exports = {
  TEAM_BUDGET_MATRIX,
  PURPOSE_RULES,
};
