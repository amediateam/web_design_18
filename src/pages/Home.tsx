// TODO: inferred from build; structure derived from rendered public page.
import ProductForm from '../components/ProductForm';
import RouteDirectory from '../components/RouteDirectory';
export default function Home(){return <><section className="hero"><p>LOCAL RECOVERY</p><h1>Product to advertising creative</h1><p>Explore a local draft and the observed public route inventory.</p><ProductForm/></section><section><h2>Observed product areas</h2><div className="grid">{['Product research','Creative formats','Publishing','Ad references'].map(x=><article className="tile" key={x}>{x}</article>)}</div></section><RouteDirectory/></>}
