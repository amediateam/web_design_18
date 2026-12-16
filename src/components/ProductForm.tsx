// TODO: inferred from build; no production request contract recovered.
import { useProductDraft } from '../hooks/useProductDraft';
export default function ProductForm(){const draft=useProductDraft();return <form onSubmit={draft.submit}><label htmlFor="product-url">Product URL</label><input id="product-url" type="url" required placeholder="https://example.com/product" value={draft.url} onChange={e=>draft.setUrl(e.target.value)}/><button>Validate local draft</button>{draft.message&&<p role="status">{draft.message}</p>}</form>}
