import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Teams" description="Manage teams and members." />;
  if (error) return <section role="alert" className="alert alert-danger">Unable to load teams: {error}</section>;
  if (teams.length === 0) return <section className="card h-100"><div className="card-body"><h2 className="h4">Teams</h2><p>No teams available.</p></div></section>;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={`${team.name}-${index}`}>
              {team.name}{team.mascot ? ` - ${team.mascot}` : ''} ({team.members.length} members)
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
