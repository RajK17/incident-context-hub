import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <p className="card narrow">
      Page not found. <Link to="/">Back to incidents</Link>
    </p>
  );
}
