// TODO: inferred from build; shared placeholder until module evidence exists.
import ProductForm from '../components/ProductForm';
import { sourceOrigin } from '../config/site';
export default function Tool({path,label}:{path:string;label:string}){return <section><h1>{label}</h1><p>Local route scaffold. Original UI and API are not recovered.</p><ProductForm/><p><a href={sourceOrigin+path}>View observed public page</a></p></section>}
