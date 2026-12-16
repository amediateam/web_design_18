import { Link } from 'react-router-dom';
import routes from '../config/routes.json';
export default function RouteDirectory(){return <section><h2>Observed public pages</h2><div className="grid">{routes.filter(r=>r.path!=='/').map(r=><Link className="tile" key={r.path} to={r.path}>{r.label}</Link>)}</div></section>}
