import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Leaderboard" description="Compare team point totals." />;
  if (error) return <section role="alert" className="alert alert-danger">Unable to load leaderboard: {error}</section>;
  if (leaderboard.length === 0) return <section className="card h-100"><div className="card-body"><h2 className="h4">Leaderboard</h2><p>No rankings or scores available.</p></div></section>;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <ol className="list-group list-group-numbered">
          {leaderboard.map((entry) => (
            <li className="list-group-item" key={`${entry.teamName}-${entry.rank}`}>
              {entry.teamName}: {entry.totalPoints} points
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
