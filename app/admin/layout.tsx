import type {Metadata} from 'next';
import './admin.css';
export const metadata:Metadata={title:'Nerdora Admin',description:'Administração do catálogo e da comunidade Nerdora.',manifest:'/admin/manifest.webmanifest',appleWebApp:{capable:true,title:'Nerdora Admin',statusBarStyle:'black-translucent'},robots:{index:false,follow:false}};
export default function AdminLayout({children}:{children:React.ReactNode}){return children;}
