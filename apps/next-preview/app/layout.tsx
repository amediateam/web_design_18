import type {ReactNode} from 'react';
import Link from 'next/link';
import './style.css';
export const metadata={title:'PROMER recovery preview',description:'Independent local reconstruction',robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body><header><Link href="/">Recovery preview</Link><nav><Link href="/pricing">Pricing</Link><Link href="/about">About</Link><Link href="/blog">Blog</Link></nav></header><aside>Independent reconstruction · original UI and APIs not recovered</aside><main>{children}</main><footer>Local evidence preview · HOLD</footer></body></html>}
