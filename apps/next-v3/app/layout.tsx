import type {ReactNode} from 'react';
import Header from '../components/landing/Header';
import Link from 'next/link';
import './style.css';
export const metadata={title:'Product advertising — recovery preview',robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body><Header/><aside className="notice">Independent reconstruction · local preview · generation unavailable</aside><main>{children}</main><footer data-section="footer"><Link href="/">Recovery preview</Link><nav aria-label="Footer"><Link href="/pricing">Pricing</Link><Link href="/blog">Blog</Link><Link href="/about">About</Link></nav></footer></body></html>}
