// TODO: inferred from build; no resource data/API contract confirmed.
import { sourceOrigin } from '../config/site';
export default function Resource({path,label}:{path:string;label:string}){return <section><h1>{label}</h1><p>Content recovery pending. No original resource data has been copied.</p><a href={sourceOrigin+path}>View observed public page</a></section>}
