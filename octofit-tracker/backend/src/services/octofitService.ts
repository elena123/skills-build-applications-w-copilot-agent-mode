import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isObject(input)) throw httpError('Invalid activity', 400);
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw httpError('Invalid activity', 400);
  }
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw httpError('Invalid user or team ID', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw httpError('User or team not found', 404);

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isObject(input) || typeof input.name !== 'string' || input.name.trim().length === 0) {
    throw httpError('Team name is required', 400);
  }

  const mascot = typeof input.mascot === 'string' ? input.mascot.trim() : '';
  if (!mascot) throw httpError('Team mascot is required', 400);

  const rawMembers = input.members ?? [];
  if (!Array.isArray(rawMembers)) throw httpError('Team members must be an array', 400);

  const memberIds: mongoose.Types.ObjectId[] = [];
  for (const member of rawMembers) {
    if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) {
      throw httpError('Invalid team member ID', 400);
    }
    memberIds.push(new mongoose.Types.ObjectId(member));
  }

  const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  if (existingMembers.length !== memberIds.length) {
    throw httpError('One or more team members were not found', 404);
  }

  const team = await Team.create({
    name: input.name.trim(),
    mascot,
    members: memberIds,
  });
  if (memberIds.length > 0) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const entries = await Promise.all(teams.map(async (team) => {
    const activities = await Activity.find({ team: team._id }).select('points').lean();
    const totalPoints = activities.reduce((total, activity) => total + (activity.points ?? 0), 0);
    return { teamName: team.name, totalPoints };
  }));

  return entries
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const preferredFocuses = [user.fitnessGoal, recentActivity?.type].filter(
    (focus): focus is string => typeof focus === 'string' && focus.length > 0,
  );
  const workouts = await Workout.find().lean();
  const scored = workouts.map((workout) => {
    const index = preferredFocuses.indexOf(workout.focus);
    let reason: string;
    if (index === 0) {
      reason = `Matches your ${workout.focus} fitness goal`;
    } else if (index >= 0) {
      reason = `Matches your recent ${workout.focus} activity`;
    } else {
      reason = 'Additional workout option';
    }
    return { workout, score: index === -1 ? 2 : index, reason };
  });

  return scored
    .sort((a, b) => a.score - b.score)
    .map(({ workout, reason }) => ({
      ...workout,
      reason,
    }));
}

export { User };
