'use client';
// TODO: inferred from build; local validation only, no external request.
import {useState} from 'react';
export default function ProductDraft(){const [message,setMessage]=useState('');return <form onSubmit={e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('url')??'');try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error();setMessage('URL validated. Production generation is unavailable.')}catch{setMessage('Enter a valid HTTP or HTTPS URL.')}}}><label htmlFor="product-url">Product URL</label><input id="product-url" name="url" type="url" required onChange={()=>setMessage('')}/><button>Validate local draft</button><p role="status">{message}</p></form>}
