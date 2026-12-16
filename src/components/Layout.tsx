import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import routes from '../config/routes.json';
export default function Layout({children}:{children:ReactNode}){return <><header><Link to="/">Recovery preview</Link><nav aria-label="Main navigation">{routes.filter(r=>['/pricing','/about','/blog','/winning-ad-library'].includes(r.path)).map(r=><Link key={r.path} to={r.path}>{r.label}</Link>)}</nav></header><aside role="note">Independent reconstruction · original bundle not verified · no live generation</aside><main>{children}</main><footer>Local development preview · HOLD</footer></>}
