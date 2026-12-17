// TODO: inferred from build. Page inventory only; no original component ownership claim.
import Link from 'next/link';
import ProductDraft from './ProductDraft';
import routes from '../../../src/config/routes.json';
export default function RouteView({route}:{route:{path:string,label:string}}){const resource=['/pricing','/about','/blog','/winning-ad-library'].includes(route.path);return <section><h1>{route.path==='/'?'Product to advertising creative':route.label}</h1><p>Independent local recovery preview. Production generation is unavailable.</p>{!resource&&<ProductDraft/>}{route.path==='/'&&<div className="grid">{routes.filter(r=>r.path!=='/').map(r=><Link key={r.path} href={r.path}>{r.label}</Link>)}</div>}</section>}
