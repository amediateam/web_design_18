// TODO: inferred from build; local state only.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { validateProductUrl } from '../utils/productUrl';
import { prepareDraft } from '../services/drafts';
export function useProductDraft(){const [url,setValue]=useState('');const [message,setMessage]=useState('');function setUrl(value:string){setValue(value);setMessage('')}function submit(e:FormEvent){e.preventDefault();const parsed=validateProductUrl(url);setMessage(parsed?prepareDraft(parsed).message:'Enter a valid HTTP or HTTPS product URL.')}return {url,setUrl,message,submit}}
