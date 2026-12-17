import {notFound} from 'next/navigation';
import Landing from '../../components/landing/Landing';
import RouteView from '../../components/RouteView';
import routes from '../../config/routes.json';
export const dynamicParams=false;
export function generateStaticParams(){return routes.map(r=>({slug:r.path.split('/').filter(Boolean)}))}
export default async function Page({params}:{params:Promise<{slug?:string[]}>}){const {slug}=await params;const path='/'+(slug??[]).join('/');const route=routes.find(r=>r.path===path);if(!route)notFound();return path==='/'?<Landing/>:<RouteView route={route}/>}
