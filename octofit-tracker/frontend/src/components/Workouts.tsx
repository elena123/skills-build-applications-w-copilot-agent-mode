import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; focus?: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setSuggestions(data.suggestions))
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." />;
  if (error) return <section role="alert" className="alert alert-danger">Unable to load workout suggestions: {error}</section>;
  if (suggestions.length === 0) return <section className="card h-100"><div className="card-body"><h2 className="h4">Workout suggestions</h2><p>No workout suggestions available.</p></div></section>;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <ul className="list-group">
          {suggestions.map((workout, index) => (
            <li className="list-group-item" key={`${workout.title}-${index}`}>
              {workout.title}{workout.reason ? ` - ${workout.reason}` : ''}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
