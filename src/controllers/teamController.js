const { Team, sequelize } = require("../models");
const { FUND_TYPES, SEASONS } = require("../constants/enums");
const { getDefaultBudget } = require("../services/budgetService");
const { getTeamFundUsage } = require("../services/expenseValidationService");
const { TEAM_CLASSIFICATION_TO_TYPE } = require("../constants/teamClassificationMap");
const { ApiError } = require("../utils/errors");

const toIntOrUndefined = (value) => {
  if (value == null) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : NaN;
};

const listTeamsDashboard = async (req, res, next) => {
  try {
    const teams = await Team.findAll({
      order: [["id", "ASC"]],
      raw: true,
    });

    const withBalances = await Promise.all(
      teams.map(async (team) => {
        const usage = await getTeamFundUsage(team.id);
        const supportUsed = usage[FUND_TYPES.SUPPORT_FUND] || 0;
        const scholarshipUsed = usage[FUND_TYPES.TALENT_SCHOLARSHIP] || 0;

        return {
          id: team.id,
          team_name: team.team_name,
          team_type: team.team_type,
          season: team.season,
          support_fund: team.support_fund,
          support_fund_used: supportUsed,
          support_fund_balance: team.support_fund - supportUsed,
          talent_scholarship: team.talent_scholarship,
          talent_scholarship_used: scholarshipUsed,
          talent_scholarship_balance: team.talent_scholarship - scholarshipUsed,
          created_at: team.created_at,
          updated_at: team.updated_at,
        };
      })
    );

    res.json({
      teams: withBalances,
      total_count: withBalances.length,
    });
  } catch (error) {
    next(error);
  }
};

const getTeamById = async (req, res, next) => {
  try {
    const team = await Team.findByPk(req.params.teamId);
    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const plain = team.toJSON();
    const usage = await getTeamFundUsage(team.id);
    const supportUsed = usage[FUND_TYPES.SUPPORT_FUND] || 0;
    const scholarshipUsed = usage[FUND_TYPES.TALENT_SCHOLARSHIP] || 0;

    res.json({
      team: {
        id: plain.id,
        team_name: plain.team_name,
        support_fund: plain.support_fund,
        talent_scholarship: plain.talent_scholarship,
        team_type: plain.team_type,
        season: plain.season,
        created_at: plain.created_at ?? plain.createdAt,
        updated_at: plain.updated_at ?? plain.updatedAt,
        support_fund_used: supportUsed,
        support_fund_balance: team.support_fund - supportUsed,
        talent_scholarship_used: scholarshipUsed,
        talent_scholarship_balance: team.talent_scholarship - scholarshipUsed,
      },
    });
  } catch (error) {
    next(error);
  }
};

const createTeam = async (req, res, next) => {
  try {
    const { team_name, team_type, season, support_fund, talent_scholarship } = req.body;
    if (!team_name || !team_type || !season) {
      throw new ApiError(400, "team_name, team_type, season are required");
    }

    const defaults = getDefaultBudget(team_type, season);
    const parsedSupport = toIntOrUndefined(support_fund);
    const parsedScholarship = toIntOrUndefined(talent_scholarship);

    if (Number.isNaN(parsedSupport) || Number.isNaN(parsedScholarship)) {
      throw new ApiError(400, "support_fund and talent_scholarship must be integers");
    }

    const team = await Team.create({
      team_name,
      team_type,
      season,
      support_fund: parsedSupport ?? defaults.supportFund,
      talent_scholarship: parsedScholarship ?? defaults.talentScholarship,
    });

    res.status(201).json({ team });
  } catch (error) {
    next(error);
  }
};

const updateTeam = async (req, res, next) => {
  try {
    const team = await Team.findByPk(req.params.teamId);
    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const { team_name, team_type, season, support_fund, talent_scholarship, reset_budget_by_rule } =
      req.body;

    if (team_name != null) team.team_name = team_name;
    if (team_type != null) team.team_type = team_type;
    if (season != null) team.season = season;

    const needBudgetReset =
      reset_budget_by_rule === true &&
      (team_type != null || season != null);

    if (needBudgetReset) {
      const defaults = getDefaultBudget(team.team_type, team.season);
      team.support_fund = defaults.supportFund;
      team.talent_scholarship = defaults.talentScholarship;
    }

    if (support_fund != null) {
      const parsedSupport = toIntOrUndefined(support_fund);
      if (Number.isNaN(parsedSupport) || parsedSupport < 0) {
        throw new ApiError(400, "support_fund must be a non-negative integer");
      }
      team.support_fund = parsedSupport;
    }

    if (talent_scholarship != null) {
      const parsedScholarship = toIntOrUndefined(talent_scholarship);
      if (Number.isNaN(parsedScholarship) || parsedScholarship < 0) {
        throw new ApiError(400, "talent_scholarship must be a non-negative integer");
      }
      team.talent_scholarship = parsedScholarship;
    }

    await team.save();
    res.json({ team });
  } catch (error) {
    next(error);
  }
};

const deleteTeam = async (req, res, next) => {
  try {
    const team = await Team.findByPk(req.params.teamId);
    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    await team.destroy();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const upsertTeamsByClassification = async (req, res, next) => {
  const tx = await sequelize.transaction();
  try {
    const { rows, season = SEASONS.FIRST_HALF } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new ApiError(400, "rows must be a non-empty array");
    }

    const createdTeamIds = new Set();
    const teamCache = new Map();

    for (const row of rows) {
      const classification = row["팀분류"];
      const teamName = row["팀명"];

      if (!classification || !teamName) {
        throw new ApiError(400, "Each row must include 팀분류, 팀명");
      }

      const mappedTeamType = TEAM_CLASSIFICATION_TO_TYPE[classification];
      if (!mappedTeamType) {
        throw new ApiError(400, `Unsupported 팀분류: ${classification}`);
      }

      const teamKey = `${classification}::${teamName}`;
      let team = teamCache.get(teamKey);
      if (!team) {
        const defaults = getDefaultBudget(mappedTeamType, season);
        const [foundOrCreated, created] = await Team.findOrCreate({
          where: { team_name: teamName, team_type: mappedTeamType },
          defaults: {
            team_name: teamName,
            team_type: mappedTeamType,
            season,
            support_fund: defaults.supportFund,
            talent_scholarship: defaults.talentScholarship,
          },
          transaction: tx,
        });

        if (!created) {
          foundOrCreated.season = season;
          foundOrCreated.support_fund = defaults.supportFund;
          foundOrCreated.talent_scholarship = defaults.talentScholarship;
          await foundOrCreated.save({ transaction: tx });
        } else {
          createdTeamIds.add(foundOrCreated.id);
        }

        team = foundOrCreated;
        teamCache.set(teamKey, team);
      }
    }

    await tx.commit();

    return res.status(201).json({
      message: "Team import completed",
      imported_team_count: createdTeamIds.size,
      touched_team_count: teamCache.size,
      season_applied: season,
    });
  } catch (error) {
    await tx.rollback();
    return next(error);
  }
};

module.exports = {
  listTeamsDashboard,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  upsertTeamsByClassification,
};
