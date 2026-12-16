// TODO: inferred from build (public page evidence only; original router unknown).
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import routes from '../config/routes.json';
const Home=lazy(()=>import('../pages/Home'));
const Tool=lazy(()=>import('../pages/Tool'));
const Resource=lazy(()=>import('../pages/Resource'));
const NotFound=lazy(()=>import('../pages/NotFound'));
const resources=new Set(['/pricing','/blog','/about','/winning-ad-library']);
export default function App(){return <Layout><Suspense fallback={<p role="status">Loading preview…</p>}><Routes>{routes.map(r=><Route key={r.path} path={r.path} element={r.path==='/'?<Home/>:resources.has(r.path)?<Resource {...r}/>:<Tool {...r}/>}/>)}<Route path="*" element={<NotFound/>}/></Routes></Suspense></Layout>}
