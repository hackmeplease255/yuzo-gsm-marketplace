import { UnlockKeyhole, Cpu, ShieldCheck, Flame, Layers, Smartphone, Zap, KeyRound, FolderDown } from 'lucide-react';
export function ProductArt({brand,small=false}:{brand:string;small?:boolean}){
 const Icon=brand==='UnlockTool'?UnlockKeyhole:brand==='Chimera'?ShieldCheck:brand==='Phoenix'?Flame:brand==='TSM'?Cpu:brand==='DFT Pro'?Layers:brand==='Samsung'||brand==='Xiaomi'||brand==='Tecno'?Smartphone:brand==='Cerberus'?ShieldCheck:brand==='Fenix'?Flame:brand==='Files'?FolderDown:KeyRound;
 return <div className={`product-art ${small?'small':''} art-${brand.toLowerCase().replace(/[^a-z]/g,'')}`}><span className="product-circuit"/><div className="software-box"><span className="box-kicker">PROFESSIONAL GSM</span><Icon strokeWidth={1.4}/><strong>{brand}</strong><span className="box-bottom"><Zap size={9}/> POWERED BY TECHFIX</span></div></div>;
}
