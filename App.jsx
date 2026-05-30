import { useState, useEffect, useCallback, useRef } from "react";
import { fetchProducts, fetchVendors, submitVendorApplication, submitOrder, fetchFeedPosts, submitFeedPost } from "./lib/dataService.js";
import { supabase } from "./lib/supabase.js";
import { useAuth } from "./context/AuthContext.jsx";
import { useLang } from "./context/LangContext.jsx";
import AuthModal from "./components/AuthModal.jsx";
import PaymentModal from "./components/PaymentModal.jsx";
import VendorDashboard from "./components/VendorDashboard.jsx";
import { ImageGallery } from "./components/ImageGallery.jsx";
import Chatbot from "./components/Chatbot.jsx";
import HowToOrderTutorial from "./components/HowToOrderTutorial.jsx";
import { PWAInstallBanner, OfflineBanner, usePWA } from "./lib/pwa.js";
import { FlashDeals, LoyaltyWidget, LoyaltyBadge, addLoyaltyPoints } from "./components/FlashDealsLoyalty.jsx";
import { ReferralWidget, WhatsAppCatalog, FloatingActions } from "./components/SocialReferral.jsx";
import ProductReviews from "./components/ProductReviews.jsx";
import { initAnalytics, trackAddToCart, trackPurchase, trackVendorApplication, trackReferral } from "./lib/analytics.js";
import { updateMeta, setMarketplaceStructuredData } from "./lib/seo.js";

const CATEGORIES_EN = ["All","Electronics","Fashion","Food & Groceries","Home & Living","Beauty","Sports","Motors","Services"];
const BADGE_COLORS = { HOT:"#FF3B30",NEW:"#007AFF",FRESH:"#34C759",ORGANIC:"#30B852",SAVE:"#FF9500",BESTSELLER:"#AF52DE",SAFETY:"#FF3B30",VERIFIED:"#007AFF" };

const SAMPLE_POSTS = [
  { id:1,vendor_name:"TechHub Kisumu",vendor_icon:"💻",media_type:"image",media_emoji:"📱",caption:"🔥 Just arrived! Samsung Galaxy A55 — 50MP camera. Only KSh 42,000! #TechKisumu",category:"Electronics",price:42000,product_name:"Samsung Galaxy A55",likes:47,comments:12,shares:8,is_promoted:true,created_at:new Date(Date.now()-3600000).toISOString(),color1:"#1A1A2E",color2:"#16213E" },
  { id:2,vendor_name:"Kisumu Threads",vendor_icon:"👗",media_type:"image",media_emoji:"👗",caption:"✨ New Kitenge collection! Hand-tailored, all sizes. KSh 1,800. #KitengeKisumu",category:"Fashion",price:1800,product_name:"Kitenge Dress",likes:93,comments:31,shares:22,is_promoted:false,created_at:new Date(Date.now()-7200000).toISOString(),color1:"#7B2D8B",color2:"#C2185B" },
  { id:3,vendor_name:"Lake Fresh Vendors",vendor_icon:"🐟",media_type:"video",media_emoji:"🐟",caption:"🌊 Freshest tilapia from Lake Victoria! KSh 480/kg. #FreshFish",category:"Food & Groceries",price:480,product_name:"Fresh Tilapia 1kg",likes:128,comments:45,shares:37,is_promoted:true,created_at:new Date(Date.now()-10800000).toISOString(),color1:"#006994",color2:"#0097A7" },
  { id:4,vendor_name:"Afro Naturals KE",vendor_icon:"🌿",media_type:"image",media_emoji:"🧴",caption:"🌿 Pure Shea Butter — for skin & hair. KSh 650! #NaturalBeauty",category:"Beauty",price:650,product_name:"Natural Shea Butter",likes:74,comments:18,shares:14,is_promoted:false,created_at:new Date(Date.now()-14400000).toISOString(),color1:"#2E7D32",color2:"#558B2F" },
  { id:5,vendor_name:"GreenPower Kisumu",vendor_icon:"☀️",media_type:"video",media_emoji:"☀️",caption:"⚡ Solar Home Kit 200W — lights 4 rooms! KSh 18,500. #SolarKisumu",category:"Electronics",price:18500,product_name:"Solar Home Kit 200W",likes:212,comments:67,shares:89,is_promoted:true,created_at:new Date(Date.now()-18000000).toISOString(),color1:"#E65100",color2:"#F57C00" },
  { id:6,vendor_name:"Mama Furniture",vendor_icon:"🛋️",media_type:"image",media_emoji:"🛋️",caption:"🏠 Ankara sofa sets — bold & durable. 3+2+1 KSh 28,500. #KisumuFurniture",category:"Home & Living",price:28500,product_name:"Ankara Sofa Set",likes:56,comments:9,shares:11,is_promoted:false,created_at:new Date(Date.now()-21600000).toISOString(),color1:"#4E342E",color2:"#6D4C41" },
];

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Playfair+Display:wght@700;800&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  ::-webkit-scrollbar{width:6px}::-webkit-scrollbar-thumb{background:#C9A86C;border-radius:3px}
  .btn-primary{background:linear-gradient(135deg,#C9A86C,#A67C52);color:#fff;border:none;border-radius:10px;padding:11px 22px;font-weight:600;cursor:pointer;font-size:14px;transition:all .2s;font-family:inherit}
  .btn-primary:hover{transform:translateY(-1px);box-shadow:0 4px 16px rgba(169,124,82,.4)}
  .btn-primary:disabled{opacity:.5;cursor:not-allowed;transform:none}
  .btn-ghost{background:transparent;border:1.5px solid #C9A86C;color:#A67C52;border-radius:10px;padding:10px 20px;font-weight:600;cursor:pointer;font-size:14px;transition:all .2s;font-family:inherit}
  .btn-ghost:hover{background:#C9A86C;color:#fff}
  .card{background:#fff;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.07);transition:all .2s;overflow:hidden}
  .card:hover{transform:translateY(-3px);box-shadow:0 8px 28px rgba(0,0,0,.12)}
  .feed-card{background:#fff;border-radius:20px;box-shadow:0 2px 16px rgba(0,0,0,.08);overflow:hidden;transition:all .2s}
  .feed-card:hover{box-shadow:0 8px 32px rgba(0,0,0,.14)}
  .nav-link{padding:8px 12px;border-radius:8px;cursor:pointer;font-weight:500;font-size:13px;transition:all .15s;color:#555;background:none;border:none;font-family:inherit;white-space:nowrap}
  .nav-link:hover,.nav-link.active{background:#C9A86C22;color:#A67C52}
  .tag{display:inline-block;padding:3px 8px;border-radius:5px;font-size:10px;font-weight:700;letter-spacing:.5px}
  .input-field{width:100%;padding:11px 14px;border:1.5px solid #E8E3D8;border-radius:10px;font-size:14px;outline:none;font-family:inherit;transition:border .2s;background:#FDFCFA}
  .input-field:focus{border-color:#C9A86C}
  .cat-pill{padding:7px 16px;border-radius:20px;font-size:13px;font-weight:500;cursor:pointer;border:1.5px solid #E8E3D8;background:#fff;transition:all .15s;white-space:nowrap;font-family:inherit}
  .cat-pill.active,.cat-pill:hover{background:#C9A86C;color:#fff;border-color:#C9A86C}
  .section-title{font-family:'Playfair Display',serif;font-size:26px;font-weight:800;color:#1A1A1A}
  .skeleton{background:linear-gradient(90deg,#f0ece4 25%,#e4dfd5 50%,#f0ece4 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:10px}
  .live-dot{width:8px;height:8px;background:#FF3B30;border-radius:50%;animation:livePulse 1.2s ease-in-out infinite;display:inline-block}
  .story-ring{border-radius:50%;padding:3px;background:linear-gradient(135deg,#C9A86C,#FF6B35,#A67C52);cursor:pointer;transition:transform .2s}
  .story-ring:hover{transform:scale(1.06)}
  .like-btn{background:none;border:none;cursor:pointer;display:flex;align-items:center;gap:5px;font-size:13px;color:#888;padding:6px 10px;border-radius:8px;transition:all .15s;font-family:inherit}
  .like-btn:hover{background:#FFF0F0;color:#FF3B30}
  .like-btn.liked{color:#FF3B30;font-weight:600}
  .post-overlay{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.75) 0%,transparent 50%);pointer-events:none}
  .upload-zone{border:2px dashed #C9A86C;border-radius:14px;padding:28px;text-align:center;cursor:pointer;transition:all .2s;background:#FDFCFA}
  .upload-zone:hover,.upload-zone.drag{background:#FDF6EC;border-color:#A67C52}
  .lang-btn{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:8px;padding:6px 12px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;transition:all .2s;white-space:nowrap}
  .lang-btn:hover{background:rgba(255,255,255,.22)}
  @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
  @keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}
  @keyframes fadeUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes toastIn{from{transform:translate(-50%,30px);opacity:0}to{transform:translate(-50%,0);opacity:1}}
  @keyframes livePulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  .hero-animate{animation:fadeUp .7s ease both}
  .slide-in{animation:slideIn .3s ease both}
  .toast-anim{animation:toastIn .3s ease both}
  .fade-in{animation:fadeIn .4s ease both}
  video{display:block;width:100%;background:#000}
  @media(max-width:640px){
    .hide-mobile{display:none!important}
    .products-grid{grid-template-columns:repeat(2,1fr)!important}
    .hero-grid{grid-template-columns:1fr!important}
    .vendor-grid{grid-template-columns:1fr!important}
    .sell-grid{grid-template-columns:1fr!important}
    .stats-grid{grid-template-columns:repeat(2,1fr)!important}
    .feed-cols{grid-template-columns:1fr!important}
  }
`;

function timeAgo(iso){const d=(Date.now()-new Date(iso).getTime())/1000;if(d<60)return"just now";if(d<3600)return`${Math.floor(d/60)}m ago`;if(d<86400)return`${Math.floor(d/3600)}h ago`;return`${Math.floor(d/86400)}d ago`;}
function Skel({w="100%",h=20,style={}}){return<div className="skeleton" style={{width:w,height:h,...style}}/>;}

function ProductCard({p,onAdd,t,onReview}){
  const hasImages=p.images?.length>0;
  return(
    <div className="card" style={{display:"flex",flexDirection:"column"}}>
      <div style={{position:"relative"}}>
        {hasImages?<ImageGallery images={p.images} emoji={p.image||"🛍️"} productName={p.name}/>:<div style={{background:"linear-gradient(135deg,#F7F0E4,#EDE4D0)",padding:"28px 16px",textAlign:"center",fontSize:52,minHeight:110,display:"flex",alignItems:"center",justifyContent:"center"}}><span>{p.image||"🛍️"}</span></div>}
        {p.badge&&<span className="tag" style={{position:"absolute",top:10,right:10,background:BADGE_COLORS[p.badge]||"#333",color:"#fff",zIndex:1}}>{p.badge}</span>}
      </div>
      <div style={{padding:"12px 12px 14px",flex:1,display:"flex",flexDirection:"column"}}>
        <div style={{fontSize:10,color:"#C9A86C",fontWeight:700,letterSpacing:.5,textTransform:"uppercase",marginBottom:3}}>{p.category}</div>
        <div style={{fontWeight:700,fontSize:13,marginBottom:3,color:"#1A1A1A",lineHeight:1.3}}>{p.name}</div>
        <div style={{fontSize:11,color:"#999",marginBottom:6,lineHeight:1.4}}>{p.description}</div>
        <div style={{fontSize:11,color:"#888",marginBottom:6}}>🏪 {p.vendor_name}</div>
        <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:10}}>
          <span style={{color:"#F5A623",fontSize:12}}>★</span>
          <span style={{fontSize:12,fontWeight:600}}>{Number(p.rating).toFixed(1)}</span>
          <span style={{fontSize:11,color:"#bbb"}}>({p.reviews})</span>
          {onReview&&<button onClick={onReview} style={{background:"none",border:"none",color:"#C9A86C",fontSize:11,cursor:"pointer",fontFamily:"inherit",fontWeight:600,marginLeft:2}}>+ Review</button>}
        </div>
        <div style={{marginTop:"auto"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div style={{fontFamily:"'Playfair Display',serif",fontWeight:800,fontSize:16,color:"#C9A86C"}}>KSh {Number(p.price).toLocaleString()}</div>
            <button className="btn-primary" style={{padding:"7px 12px",fontSize:12}} onClick={()=>onAdd(p)}>{t("addToCart")}</button>
          </div>
          {/* Share bar */}
          <div style={{display:"flex",gap:6,justifyContent:"flex-end"}}>
            <button onClick={()=>{ const {shareViaWhatsApp}=window.__ksmShare||{}; if(shareViaWhatsApp){shareViaWhatsApp(p);}else{const msg=`🛍️ ${p.name} — KSh ${Number(p.price).toLocaleString()} on KSM.store`;window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,"_blank");}}} style={{background:"#25D366",border:"none",borderRadius:7,width:28,height:28,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}>💬</button>
            <button onClick={()=>{navigator.clipboard?.writeText(`KSh ${Number(p.price).toLocaleString()} — ${p.name} on KSM.store https://ksm.store`);}} style={{background:"#F0ECE4",border:"none",borderRadius:7,width:28,height:28,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center"}}>🔗</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductSkeleton(){return(<div className="card" style={{overflow:"hidden"}}><div style={{background:"#F0ECE4",height:110}}/><div style={{padding:14,display:"flex",flexDirection:"column",gap:8}}><Skel h={10} w="50%"/><Skel h={16} w="85%"/><Skel h={10} w="70%"/><Skel h={10} w="40%"/><div style={{display:"flex",justifyContent:"space-between",marginTop:8}}><Skel h={20} w="40%"/><Skel h={32} w="72px" style={{borderRadius:10}}/></div></div></div>);}

function FeedPostCard({post,onAddToCart,products}){
  const[liked,setLiked]=useState(false);
  const[likeCount,setLikeCount]=useState(post.likes||0);
  const[expanded,setExpanded]=useState(false);
  const[showVideo,setShowVideo]=useState(false);
  const mediaColor=`linear-gradient(135deg,${post.color1||"#1A1A1A"},${post.color2||"#3D2B1F"})`;
  const linkedProduct=products?.find(p=>p.name?.toLowerCase().includes(post.product_name?.toLowerCase())||post.product_name?.toLowerCase().includes(p.name?.toLowerCase()));
  return(
    <div className="feed-card fade-in">
      <div style={{padding:"14px 16px 10px",display:"flex",alignItems:"center",gap:10}}>
        <div className="story-ring"><div style={{width:40,height:40,borderRadius:"50%",background:mediaColor,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,border:"2px solid #fff"}}>{post.vendor_icon||"🏪"}</div></div>
        <div style={{flex:1}}>
          <div style={{fontWeight:700,fontSize:14}}>{post.vendor_name}</div>
          <div style={{fontSize:11,color:"#aaa",display:"flex",alignItems:"center",gap:5}}>
            {post.is_promoted&&<span style={{background:"#C9A86C",color:"#fff",padding:"1px 6px",borderRadius:4,fontSize:9,fontWeight:700}}>PROMOTED</span>}
            <span>{timeAgo(post.created_at)}</span><span>· {post.category}</span>
          </div>
        </div>
        <a href={`https://wa.me/254748108189?text=${encodeURIComponent(`Hi! I saw ${post.product_name} on KSM.store feed. Interested!`)}`} target="_blank" rel="noreferrer" style={{background:"#25D366",border:"none",borderRadius:8,padding:"6px 10px",fontSize:14,color:"#fff",textDecoration:"none",fontWeight:600}}>💬</a>
      </div>
      <div style={{position:"relative",background:mediaColor,minHeight:240,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
        {post.media_type==="video"&&!showVideo?(<>
          {post.image_url?<img src={post.image_url} alt="" style={{width:"100%",maxHeight:300,objectFit:"cover"}} onError={e=>{e.target.style.display="none"}}/>:<span style={{fontSize:80,filter:"drop-shadow(0 4px 12px rgba(0,0,0,.4))"}}>{post.media_emoji||"📦"}</span>}
          <div className="post-overlay"/>
          <button onClick={()=>setShowVideo(true)} style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",background:"rgba(255,255,255,.92)",border:"none",borderRadius:"50%",width:60,height:60,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,zIndex:2}}>▶️</button>
          <div style={{position:"absolute",top:12,left:12,background:"rgba(0,0,0,.6)",borderRadius:8,padding:"4px 10px",display:"flex",alignItems:"center",gap:5,zIndex:2}}><div className="live-dot"/><span style={{color:"#fff",fontSize:11,fontWeight:700}}>VIDEO</span></div>
        </>):post.media_type==="video"&&showVideo&&post.video_url?(<video controls autoPlay><source src={post.video_url}/></video>):(<>
          {post.image_url?<img src={post.image_url} alt="" style={{width:"100%",maxHeight:300,objectFit:"cover"}} onError={e=>{e.target.style.display="none"}}/>:<span style={{fontSize:88,filter:"drop-shadow(0 4px 16px rgba(0,0,0,.35))"}}>{post.media_emoji||"🛍️"}</span>}
          <div className="post-overlay"/>
        </>)}
        {post.price>0&&<div style={{position:"absolute",bottom:12,right:12,background:"linear-gradient(135deg,#C9A86C,#A67C52)",color:"#fff",borderRadius:10,padding:"6px 12px",fontFamily:"'Playfair Display',serif",fontWeight:800,fontSize:16,zIndex:2}}>KSh {Number(post.price).toLocaleString()}</div>}
      </div>
      <div style={{padding:"12px 16px 4px"}}>
        <p style={{fontSize:13.5,lineHeight:1.55,color:"#333"}}>
          {expanded||post.caption?.length<=120?post.caption:post.caption?.slice(0,120)+"..."}
          {post.caption?.length>120&&<button onClick={()=>setExpanded(!expanded)} style={{background:"none",border:"none",color:"#C9A86C",fontWeight:600,cursor:"pointer",fontSize:12,marginLeft:4,fontFamily:"inherit"}}>{expanded?"less":"more"}</button>}
        </p>
      </div>
      <div style={{padding:"8px 12px 12px",display:"flex",alignItems:"center",gap:4}}>
        <button className={`like-btn ${liked?"liked":""}`} onClick={()=>{setLiked(!liked);setLikeCount(c=>liked?c-1:c+1)}}>{liked?"❤️":"🤍"} {likeCount}</button>
        <button className="like-btn">💬 {post.comments||0}</button>
        <button className="like-btn" onClick={()=>{const tx=`Check out ${post.product_name} on KSM.store`;navigator.share?navigator.share({text:tx,url:location.href}):navigator.clipboard?.writeText(tx)}}>🔗 {post.shares||0}</button>
        <div style={{flex:1}}/>
        {linkedProduct?<button className="btn-primary" style={{padding:"7px 14px",fontSize:12}} onClick={()=>onAddToCart(linkedProduct)}>🛒 Add</button>
          :<a href={`https://wa.me/254748108189?text=${encodeURIComponent(`Hi! I'm interested in ${post.product_name} — KSh ${post.price}`)}`} target="_blank" rel="noreferrer" style={{background:"#25D366",color:"#fff",borderRadius:10,padding:"7px 14px",fontSize:12,fontWeight:600,textDecoration:"none"}}>Order</a>}
      </div>
    </div>
  );
}

function CreatePostModal({onClose,onSubmit}){
  const[form,setForm]=useState({vendor_name:"",caption:"",product_name:"",price:"",category:"Electronics",media_type:"image",media_emoji:"🛍️"});
  const[dragOver,setDragOver]=useState(false);
  const[preview,setPreview]=useState(null);
  const[submitting,setSubmitting]=useState(false);
  const fileRef=useRef();
  const handleFile=(file)=>{if(!file)return;const url=URL.createObjectURL(file);setPreview({url,type:file.type.startsWith("video")?"video":"image"});setForm(f=>({...f,media_type:file.type.startsWith("video")?"video":"image",_file:file}));};
  const handleSubmit=async()=>{if(!form.vendor_name||!form.caption)return;setSubmitting(true);await onSubmit({...form,image_url:preview?.type==="image"?preview.url:null,video_url:preview?.type==="video"?preview.url:null});setSubmitting(false);onClose();};
  return(
    <div style={{position:"fixed",inset:0,zIndex:1000,display:"flex",alignItems:"flex-end"}}>
      <div onClick={onClose} style={{position:"absolute",inset:0,background:"rgba(0,0,0,.55)"}}/>
      <div className="slide-in" style={{position:"relative",width:"100%",maxWidth:560,margin:"0 auto",background:"#fff",borderRadius:"24px 24px 0 0",padding:"24px 24px 32px",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:800}}>📣 Tangaza Bidhaa / Post Promotion</div>
          <button onClick={onClose} style={{background:"#F0ECE4",border:"none",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        <div className={`upload-zone ${dragOver?"drag":""}`} onClick={()=>fileRef.current?.click()} onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)} onDrop={e=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files[0])}} style={{marginBottom:18}}>
          <input ref={fileRef} type="file" accept="image/*,video/*" style={{display:"none"}} onChange={e=>handleFile(e.target.files[0])}/>
          {preview?preview.type==="video"?<video src={preview.url} style={{width:"100%",borderRadius:10,maxHeight:200}} controls/>:<img src={preview.url} alt="" style={{width:"100%",borderRadius:10,maxHeight:200,objectFit:"cover"}}/>:<><div style={{fontSize:36,marginBottom:8}}>📸</div><div style={{fontWeight:600,fontSize:14}}>Tap to upload photo or video / Bonyeza kupakia picha</div><div style={{fontSize:12,color:"#aaa",marginTop:4}}>JPG, PNG, MP4 · Max 50MB</div></>}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {[{label:"Business Name / Jina la Biashara *",key:"vendor_name",ph:"e.g. TechHub Kisumu"},{label:"Product Name / Jina la Bidhaa",key:"product_name",ph:"e.g. Samsung Galaxy A55"},{label:"Price / Bei (KSh)",key:"price",ph:"e.g. 42000",type:"number"}].map(({label,key,ph,type})=>(
            <div key={key}><label style={{fontSize:12,fontWeight:600,color:"#555",display:"block",marginBottom:5}}>{label}</label><input className="input-field" type={type||"text"} placeholder={ph} value={form[key]} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}/></div>
          ))}
          <div><label style={{fontSize:12,fontWeight:600,color:"#555",display:"block",marginBottom:5}}>Category / Aina ya Bidhaa</label><select className="input-field" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>{CATEGORIES_EN.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}</select></div>
          <div><label style={{fontSize:12,fontWeight:600,color:"#555",display:"block",marginBottom:5}}>Caption / Maelezo *</label><textarea className="input-field" rows={4} placeholder="Describe your product... / Elezea bidhaa yako... Use #hashtags!" value={form.caption} onChange={e=>setForm(f=>({...f,caption:e.target.value}))} style={{resize:"vertical"}}/></div>
          <div><label style={{fontSize:12,fontWeight:600,color:"#555",display:"block",marginBottom:5}}>Emoji (if no image)</label><input className="input-field" placeholder="e.g. 📱 👗 🐟" value={form.media_emoji} onChange={e=>setForm(f=>({...f,media_emoji:e.target.value}))}/></div>
        </div>
        <button className="btn-primary" style={{width:"100%",padding:14,fontSize:15,marginTop:20}} onClick={handleSubmit} disabled={submitting||!form.vendor_name||!form.caption}>{submitting?"Posting...":"📣 Post to Feed / Tuma Tangazo"}</button>
      </div>
    </div>
  );
}

export default function App() {
  const { vendor, isLoggedIn } = useAuth();
  const { lang, t, tc, toggle: toggleLang } = useLang();
  const { isOnline } = usePWA();

  const [view,setView]=useState(()=>{const p=new URLSearchParams(location.search).get("view");return p||"home";});
  const [category,setCategory]=useState("All");
  const [products,setProducts]=useState([]);
  const [vendors,setVendors]=useState([]);
  const [feedPosts,setFeedPosts]=useState([]);
  const [loading,setLoading]=useState(true);
  const [feedLoading,setFeedLoading]=useState(true);
  const [cart,setCart]=useState([]);
  const [cartOpen,setCartOpen]=useState(false);
  const [search,setSearch]=useState("");
  const [vendorForm,setVendorForm]=useState({name:"",phone:"",category:"",description:""});
  const [vendorSubmitting,setVendorSubmitting]=useState(false);
  const [vendorSubmitted,setVendorSubmitted]=useState(false);
  const [buyerInfo,setBuyerInfo]=useState({name:"",phone:"",location:""});
  const [checkoutStep,setCheckoutStep]=useState("cart");
  const [toast,setToast]=useState(null);
  const [dataSource,setDataSource]=useState("loading");
  const [showCreatePost,setShowCreatePost]=useState(false);
  const [feedFilter,setFeedFilter]=useState("All");
  const [newPostCount,setNewPostCount]=useState(0);
  const [showAuthModal,setShowAuthModal]=useState(false);
  const [showPayment,setShowPayment]=useState(false);
  const [showTutorial,setShowTutorial]=useState(()=>!localStorage.getItem("ksm_tutorial_seen"));
  const [showLoyalty,setShowLoyalty]=useState(false);
  const [showReferral,setShowReferral]=useState(false);
  const [showCatalog,setShowCatalog]=useState(false);
  const [selectedProduct,setSelectedProduct]=useState(null);
  const [showReviews,setShowReviews]=useState(false);

  // Init analytics + SEO on mount
  useEffect(()=>{
    initAnalytics();
    trackReferral();
    updateMeta({});
    setMarketplaceStructuredData();
    // Award install points
    if(window.matchMedia("(display-mode: standalone)").matches){
      addLoyaltyPoints(2000,"Installed the app");
    }
  },[]);

  const showToast=useCallback((msg,type="success")=>{setToast({msg,type});setTimeout(()=>setToast(null),3200);},[]);

  useEffect(()=>{
    async function load(){setLoading(true);try{const[prods,vends]=await Promise.all([fetchProducts(),fetchVendors()]);setProducts(prods);setVendors(vends);setDataSource(supabase?"supabase":import.meta.env.VITE_GSHEETS_PRODUCTS_URL?.includes("YOUR_SHEET")?"static":"sheets");}catch{setDataSource("static");}finally{setLoading(false);}}
    load();
  },[]);

  useEffect(()=>{
    async function loadFeed(){setFeedLoading(true);try{const posts=await fetchFeedPosts();setFeedPosts(posts);}catch{setFeedPosts(SAMPLE_POSTS);}finally{setFeedLoading(false);}}
    loadFeed();
  },[]);

  useEffect(()=>{
    if(!supabase)return;
    const ch=supabase.channel('feed-rt').on('postgres_changes',{event:'INSERT',schema:'public',table:'feed_posts'},(p)=>{if(p.new?.status==='approved'){setFeedPosts(prev=>[p.new,...prev]);if(view!=="feed")setNewPostCount(c=>c+1);}}).subscribe();
    return()=>supabase.removeChannel(ch);
  },[view]);

  const addToCart=useCallback((product)=>{
    setCart(prev=>{const e=prev.find(i=>i.id===product.id);if(e)return prev.map(i=>i.id===product.id?{...i,qty:i.qty+1}:i);return[...prev,{...product,qty:1}];});
    showToast(`${product.name} added!`);
    trackAddToCart(product);
  },[showToast]);
  const removeFromCart=(id)=>setCart(prev=>prev.filter(i=>i.id!==id));
  const updateQty=(id,delta)=>setCart(prev=>prev.map(i=>i.id===id?{...i,qty:Math.max(1,i.qty+delta)}:i));
  const cartTotal=cart.reduce((s,i)=>s+i.price*i.qty,0);
  const cartCount=cart.reduce((s,i)=>s+i.qty,0);

  const CATEGORIES_DISPLAY=CATEGORIES_EN.map(c=>({key:c,label:tc(c)}));
  const filtered=products.filter(p=>(category==="All"||p.category===category)&&(p.name?.toLowerCase().includes(search.toLowerCase())||p.vendor_name?.toLowerCase().includes(search.toLowerCase())||p.description?.toLowerCase().includes(search.toLowerCase())));
  const filteredFeed=feedPosts.filter(p=>feedFilter==="All"||(feedFilter==="Videos"&&p.media_type==="video")||(feedFilter==="Photos"&&p.media_type==="image")||(feedFilter==="Promoted"&&p.is_promoted)||p.category===feedFilter);

  const handleOrder=async()=>{await submitOrder(cart,buyerInfo);setCart([]);setCheckoutStep("done");};
  const handleVendorApply=async()=>{if(!vendorForm.name||!vendorForm.phone){showToast(t("phoneWhatsApp")+" required","error");return;}setVendorSubmitting(true);try{await submitVendorApplication(vendorForm);trackVendorApplication();setVendorSubmitted(true);}catch{showToast("Error. Try again.","error");}finally{setVendorSubmitting(false);}};
  const handleNewPost=async(postData)=>{const newPost={...postData,id:Date.now(),likes:0,comments:0,shares:0,created_at:new Date().toISOString(),is_promoted:false};try{await submitFeedPost(postData);}catch{}setFeedPosts(prev=>[newPost,...prev]);showToast("Post submitted! Pending review.");nav("feed");};
  const handlePaymentSuccess=(method,ref)=>{
    trackPurchase(cart,cartTotal,method);
    const {pts,newTotal}=addLoyaltyPoints(cartTotal,`${method} purchase`);
    setCart([]);setCheckoutStep("done");setCartOpen(false);setShowPayment(false);
    showToast(`Payment confirmed! +${pts} loyalty points 🎯`);
  };
  const nav=(v)=>{setView(v);setCartOpen(false);if(v==="feed")setNewPostCount(0);window.scrollTo(0,0);};

  const NAV_ITEMS=[["home",t("home")],["shop",t("shop")],["feed",t("feed")],["vendors",t("vendors")],["sell",t("sell")]];

  return (
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:"#F7F5F0",minHeight:"100vh",color:"#1A1A1A"}}>
      <style>{STYLES}</style>

      {/* Modals */}
      {showTutorial&&<HowToOrderTutorial onClose={()=>{setShowTutorial(false);localStorage.setItem("ksm_tutorial_seen","true");}}/>}
      {showCreatePost&&<CreatePostModal onClose={()=>setShowCreatePost(false)} onSubmit={handleNewPost}/>}
      {showAuthModal&&<AuthModal onClose={()=>setShowAuthModal(false)} onSuccess={()=>{setShowAuthModal(false);nav("dashboard");}}/>}
      {showPayment&&<PaymentModal cart={cart} buyerInfo={buyerInfo} onClose={()=>setShowPayment(false)} onSuccess={handlePaymentSuccess}/>}
      {showLoyalty&&<LoyaltyWidget onClose={()=>setShowLoyalty(false)}/>}
      {showReferral&&<ReferralWidget vendorName={vendor?.name||"KSM Shopper"} showToast={showToast} onClose={()=>setShowReferral(false)}/>}
      {showCatalog&&<WhatsAppCatalog products={products} vendorName={vendor?.name||"KSM.store"} showToast={showToast} onClose={()=>setShowCatalog(false)}/>}
      {showReviews&&selectedProduct&&(
        <div style={{position:"fixed",inset:0,zIndex:2000,display:"flex",alignItems:"flex-end"}}>
          <div onClick={()=>setShowReviews(false)} style={{position:"absolute",inset:0,background:"rgba(0,0,0,.55)"}}/>
          <div style={{position:"relative",width:"100%",maxWidth:520,margin:"0 auto",background:"#fff",borderRadius:"24px 24px 0 0",padding:"24px 20px 40px",maxHeight:"90vh",overflowY:"auto",fontFamily:"'DM Sans',sans-serif"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:800}}>{selectedProduct.name} — Reviews</div>
              <button onClick={()=>setShowReviews(false)} style={{background:"#F0ECE4",border:"none",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:15}}>✕</button>
            </div>
            <ProductReviews productId={selectedProduct.id} productName={selectedProduct.name} showToast={showToast}/>
          </div>
        </div>
      )}

      {/* PWA */}
      <OfflineBanner/>
      <PWAInstallBanner/>
      <Chatbot/>
      <LoyaltyBadge onClick={()=>setShowLoyalty(true)}/>
      <FloatingActions onReferral={()=>setShowReferral(true)} onCatalog={()=>setShowCatalog(true)}/>

      {/* Data source banner */}
      {dataSource!=="loading"&&dataSource!=="supabase"&&(
        <div style={{background:dataSource==="static"?"#FFF3CD":"#D4EDDA",color:dataSource==="static"?"#856404":"#155724",textAlign:"center",padding:"6px 16px",fontSize:12,fontWeight:500}}>
          {dataSource==="static"?"⚠️ Sample data — Add Supabase keys to .env.local to go live":"✅ Live from Google Sheets"}
        </div>
      )}

      {/* HEADER */}
      <header style={{background:"#fff",borderBottom:"1px solid #EDE8DF",position:"sticky",top:0,zIndex:100,padding:"0 16px"}}>
        <div style={{maxWidth:1200,margin:"0 auto",display:"flex",alignItems:"center",gap:12,height:64}}>
          <div onClick={()=>nav("home")} style={{cursor:"pointer",display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
            <div style={{width:36,height:36,background:"linear-gradient(135deg,#C9A86C,#8B5E3C)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🏪</div>
            <div>
              <div style={{fontFamily:"'Playfair Display',serif",fontWeight:800,fontSize:17,lineHeight:1}}>KSM<span style={{color:"#C9A86C"}}>.store</span></div>
              <div style={{fontSize:9,color:"#999",letterSpacing:1,textTransform:"uppercase"}}>Kisumu Kenya</div>
            </div>
          </div>
          <div style={{flex:1,position:"relative",maxWidth:440,margin:"0 auto"}}>
            <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",fontSize:14,pointerEvents:"none"}}>🔍</span>
            <input className="input-field" value={search} onChange={e=>{setSearch(e.target.value);nav("shop");}} placeholder={t("searchPlaceholder")} style={{paddingLeft:34,borderRadius:24,fontSize:13}}/>
          </div>
          <nav style={{display:"flex",gap:1,flexShrink:0}}>
            {NAV_ITEMS.map(([v,label])=>(
              <button key={v} className={`nav-link hide-mobile ${view===v?"active":""}`} onClick={()=>nav(v)} style={{position:"relative"}}>
                {label}
                {v==="feed"&&newPostCount>0&&<span style={{position:"absolute",top:2,right:2,background:"#FF3B30",color:"#fff",borderRadius:"50%",width:14,height:14,fontSize:9,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700}}>{newPostCount}</span>}
              </button>
            ))}
            {isLoggedIn
              ?<button className={`nav-link hide-mobile ${view==="dashboard"?"active":""}`} onClick={()=>nav("dashboard")} style={{color:"#C9A86C",fontWeight:700}}>🏪 {vendor?.name?.split(" ")[0]}</button>
              :<button className="nav-link hide-mobile" onClick={()=>setShowAuthModal(true)} style={{color:"#C9A86C",fontWeight:700,border:"1.5px solid #C9A86C55",borderRadius:8}}>{t("vendorLogin")}</button>
            }
          </nav>
          {/* Language toggle */}
          <button onClick={toggleLang} style={{background:"#F0ECE4",border:"1px solid #E8E3D8",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontFamily:"inherit",fontSize:12,fontWeight:700,color:"#A67C52",flexShrink:0}}>
            {lang==="en"?"🇰🇪 SW":"🇬🇧 EN"}
          </button>
          <button onClick={()=>{setCartOpen(true);setCheckoutStep("cart");}} style={{background:"#1A1A1A",border:"none",borderRadius:10,padding:"9px 13px",cursor:"pointer",display:"flex",alignItems:"center",gap:5,color:"#fff",fontWeight:600,fontSize:14,flexShrink:0}}>
            🛒{cartCount>0&&<span style={{background:"#C9A86C",borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700}}>{cartCount}</span>}
          </button>
        </div>
      </header>

      {/* CART DRAWER */}
      {cartOpen&&(
        <div style={{position:"fixed",inset:0,zIndex:999,display:"flex"}}>
          <div onClick={()=>setCartOpen(false)} style={{flex:1,background:"rgba(0,0,0,.45)"}}/>
          <div className="slide-in" style={{width:400,background:"#fff",height:"100%",overflowY:"auto",padding:24,display:"flex",flexDirection:"column"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div className="section-title" style={{fontSize:20}}>{checkoutStep==="cart"?t("yourCart"):checkoutStep==="details"?t("deliveryDetails"):t("orderSent")}</div>
              <button onClick={()=>setCartOpen(false)} style={{background:"#F0ECE4",border:"none",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:16}}>✕</button>
            </div>
            {checkoutStep==="cart"&&(cart.length===0?(
              <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",color:"#aaa",gap:12}}>
                <div style={{fontSize:48}}>🛒</div>
                <div style={{fontWeight:500}}>{t("cartEmpty")}</div>
                <button className="btn-primary" onClick={()=>{setCartOpen(false);nav("shop");}}>{t("startShopping")}</button>
              </div>
            ):(
              <>
                <div style={{flex:1,display:"flex",flexDirection:"column",gap:10}}>
                  {cart.map(item=>(
                    <div key={item.id} style={{display:"flex",gap:10,padding:12,background:"#F7F5F0",borderRadius:12,alignItems:"center"}}>
                      <div style={{fontSize:28,width:44,height:44,background:"#fff",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{item.image||"🛍️"}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:600,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.name}</div>
                        <div style={{color:"#C9A86C",fontWeight:700,fontSize:13}}>KSh {(item.price*item.qty).toLocaleString()}</div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
                        <button onClick={()=>updateQty(item.id,-1)} style={{width:26,height:26,border:"1px solid #ddd",borderRadius:6,cursor:"pointer",background:"#fff",fontWeight:700}}>-</button>
                        <span style={{fontSize:13,fontWeight:600,minWidth:16,textAlign:"center"}}>{item.qty}</span>
                        <button onClick={()=>updateQty(item.id,1)} style={{width:26,height:26,border:"1px solid #ddd",borderRadius:6,cursor:"pointer",background:"#fff",fontWeight:700}}>+</button>
                        <button onClick={()=>removeFromCart(item.id)} style={{background:"#FFE5E5",border:"none",borderRadius:6,padding:"4px 7px",cursor:"pointer",color:"#FF3B30",fontWeight:700}}>✕</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{borderTop:"1px solid #EDE8DF",paddingTop:16,marginTop:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:16,fontWeight:700,marginBottom:16}}>
                    <span>{t("total")}</span><span style={{color:"#C9A86C"}}>KSh {cartTotal.toLocaleString()}</span>
                  </div>
                  <button className="btn-primary" style={{width:"100%",padding:14,fontSize:15}} onClick={()=>setCheckoutStep("details")}>{t("proceedCheckout")}</button>
                </div>
              </>
            ))}
            {checkoutStep==="details"&&(
              <div style={{flex:1,display:"flex",flexDirection:"column",gap:14}}>
                <p style={{color:"#777",fontSize:13}}>Optional — helps us deliver faster.</p>
                {[[t("yourName"),"name","e.g. John Otieno"],[t("phone"),"phone","e.g. 0712 345 678"],[t("deliveryLocation"),"location","e.g. Milimani, Kisumu"]].map(([label,key,ph])=>(
                  <div key={key}><label style={{fontSize:12,fontWeight:600,color:"#444",display:"block",marginBottom:5}}>{label}</label><input className="input-field" placeholder={ph} value={buyerInfo[key]} onChange={e=>setBuyerInfo(p=>({...p,[key]:e.target.value}))}/></div>
                ))}
                <div style={{marginTop:"auto",display:"flex",flexDirection:"column",gap:8}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontWeight:700,marginBottom:4}}>
                    <span>{t("total")}</span><span style={{color:"#C9A86C"}}>KSh {cartTotal.toLocaleString()}</span>
                  </div>
                  {/* ALL PAYMENT OPTIONS */}
                  <button onClick={()=>{setCartOpen(false);setShowPayment(true);}} style={{width:"100%",padding:14,background:"linear-gradient(135deg,#1A1A1A,#3D2B1F)",color:"#fff",border:"none",borderRadius:12,fontWeight:700,fontSize:15,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
                    💳 {t("choosePayment")}
                  </button>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                    <div style={{background:"#F0FDF4",borderRadius:10,padding:"8px 10px",textAlign:"center",fontSize:11,color:"#166534",fontWeight:600}}>📲 M-Pesa</div>
                    <div style={{background:"#FFF5F5",borderRadius:10,padding:"8px 10px",textAlign:"center",fontSize:11,color:"#C62828",fontWeight:600}}>📡 Airtel Money</div>
                    <div style={{background:"#FFF8EE",borderRadius:10,padding:"8px 10px",textAlign:"center",fontSize:11,color:"#E07800",fontWeight:600}}>💵 {t("cashOnDelivery")}</div>
                    <div style={{background:"#F0FFF4",borderRadius:10,padding:"8px 10px",textAlign:"center",fontSize:11,color:"#166534",fontWeight:600}}>💬 WhatsApp</div>
                  </div>
                  <button onClick={()=>setCheckoutStep("cart")} style={{background:"none",border:"none",color:"#aaa",cursor:"pointer",fontFamily:"inherit",fontSize:13,padding:6}}>{t("backToCart")}</button>
                </div>
              </div>
            )}
            {checkoutStep==="done"&&(
              <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",gap:12}}>
                <div style={{fontSize:56}}>🎉</div>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:800}}>{t("orderSent")}</div>
                <p style={{color:"#777",fontSize:14}}>{t("orderConfirm")}</p>
                <button className="btn-primary" onClick={()=>{setCartOpen(false);setCheckoutStep("cart");nav("home");}}>{t("continueShopping")}</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast&&<div className="toast-anim" style={{position:"fixed",bottom:80,left:"50%",transform:"translateX(-50%)",background:toast.type==="error"?"#FF3B30":toast.type==="warn"?"#FF9500":"#1A1A1A",color:"#fff",padding:"12px 22px",borderRadius:12,fontWeight:500,fontSize:14,zIndex:9999,maxWidth:"90vw",textAlign:"center",boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>{toast.type==="error"?"❌":toast.type==="warn"?"⚠️":"✅"} {toast.msg}</div>}

      <main style={{maxWidth:1200,margin:"0 auto",padding:"0 16px 110px"}}>

        {/* HOME */}
        {view==="home"&&(<>
          <div className="hero-animate" style={{margin:"28px 0",background:"linear-gradient(135deg,#1A1A1A 0%,#3D2B1F 50%,#5C3D2E 100%)",borderRadius:24,padding:"44px 36px",position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",right:-20,top:-20,width:280,height:280,background:"radial-gradient(circle,rgba(201,168,108,.25) 0%,transparent 70%)",borderRadius:"50%",pointerEvents:"none"}}/>
            <div className="hero-grid" style={{display:"grid",gridTemplateColumns:"1fr auto",gap:28,alignItems:"center"}}>
              <div>
                <div style={{display:"inline-block",background:"rgba(201,168,108,.2)",border:"1px solid rgba(201,168,108,.4)",borderRadius:20,padding:"4px 12px",fontSize:12,color:"#C9A86C",fontWeight:600,marginBottom:14,letterSpacing:.5}}>📍 Kisumu, Kenya</div>
                <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(24px,5vw,48px)",fontWeight:800,color:"#fff",lineHeight:1.15,marginBottom:14}}>
                  {t("heroTitle")}<br/><span style={{color:"#C9A86C"}}>{t("heroTitleAccent")}</span>
                </h1>
                <p style={{color:"#C8BFB0",fontSize:14,lineHeight:1.65,marginBottom:24,maxWidth:400}}>{t("heroSubtitle")}</p>
                <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                  <button className="btn-primary" style={{fontSize:14}} onClick={()=>nav("shop")}>{t("shopNow")}</button>
                  <button onClick={()=>nav("feed")} style={{background:"rgba(255,255,255,.12)",border:"1.5px solid rgba(255,255,255,.25)",color:"#fff",borderRadius:10,padding:"10px 18px",fontWeight:600,fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",gap:8,fontFamily:"inherit"}}>
                    <div className="live-dot"/>{t("liveFeed")}
                  </button>
                  <button onClick={()=>setShowTutorial(true)} style={{background:"rgba(201,168,108,.2)",border:"1px solid rgba(201,168,108,.4)",color:"#C9A86C",borderRadius:10,padding:"10px 18px",fontWeight:600,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
                    ❓ {t("howToOrder")}
                  </button>
                </div>
              </div>
              <div style={{fontSize:72,filter:"drop-shadow(0 8px 16px rgba(0,0,0,.4))"}} className="hide-mobile">🏪</div>
            </div>
          </div>

          {/* Payment badges */}
          <div style={{display:"flex",gap:8,marginBottom:28,flexWrap:"wrap"}}>
            {[["📲 M-Pesa","#E8F5E9","#2E7D32"],["📡 Airtel Money","#FFF5F5","#C62828"],["💵 "+t("cashOnDelivery"),"#FFF8EE","#E65100"],["🤖 AI Chatbot","#F3E5F5","#6A1B9A"],["📱 "+t("installApp"),"#E3F2FD","#1565C0"]].map(([label,bg,color])=>(
              <div key={label} style={{background:bg,color,padding:"5px 12px",borderRadius:20,fontSize:11,fontWeight:600}}>{label}</div>
            ))}
          </div>

          {/* Live feed strip */}
          <div style={{marginBottom:36}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div className="section-title" style={{fontSize:20}}>Live Promotions</div>
                <div style={{display:"flex",alignItems:"center",gap:5,background:"#FF3B3015",border:"1px solid #FF3B3030",borderRadius:20,padding:"3px 10px"}}>
                  <div className="live-dot"/><span style={{fontSize:11,fontWeight:700,color:"#FF3B30"}}>LIVE</span>
                </div>
              </div>
              <button className="btn-ghost" style={{fontSize:12}} onClick={()=>nav("feed")}>{t("viewAll")}</button>
            </div>
            <div style={{display:"flex",gap:12,overflowX:"auto",paddingBottom:8}}>
              {(feedLoading?SAMPLE_POSTS:feedPosts).slice(0,6).map(post=>(
                <div key={post.id} onClick={()=>nav("feed")} style={{flexShrink:0,width:120,cursor:"pointer"}}>
                  <div style={{width:120,height:120,borderRadius:14,background:`linear-gradient(135deg,${post.color1||"#1A1A1A"},${post.color2||"#3D2B1F"})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:48,position:"relative",overflow:"hidden",border:"2.5px solid #C9A86C"}}>
                    {post.image_url?<img src={post.image_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>{e.target.style.display="none"}}/>:post.media_emoji}
                    {post.media_type==="video"&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{background:"rgba(0,0,0,.5)",borderRadius:"50%",width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12}}>▶️</div></div>}
                  </div>
                  <div style={{fontSize:10,fontWeight:600,marginTop:5,textAlign:"center",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",color:"#444"}}>{post.vendor_name}</div>
                </div>
              ))}
              <div onClick={()=>setShowCreatePost(true)} style={{flexShrink:0,width:120,cursor:"pointer"}}>
                <div style={{width:120,height:120,borderRadius:14,background:"#F0ECE4",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:5,border:"2px dashed #C9A86C"}}>
                  <div style={{fontSize:24}}>➕</div><div style={{fontSize:10,fontWeight:600,color:"#C9A86C",textAlign:"center",lineHeight:1.3}}>Post<br/>Promo</div>
                </div>
                <div style={{fontSize:10,fontWeight:600,marginTop:5,textAlign:"center",color:"#C9A86C"}}>Promote</div>
              </div>
            </div>
          </div>

          <div className="stats-grid" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:36}}>
            {[[loading?"—":`${products.length}+`,t("products")],[`${vendors.length}+`,t("activeVendors")],["1,200+",t("happyBuyers")],["4.7★",t("avgRating")]].map(([n,l])=>(
              <div key={l} className="card" style={{padding:"18px 14px",textAlign:"center"}}>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:800,color:"#C9A86C"}}>{n}</div>
                <div style={{fontSize:11,color:"#888",marginTop:3}}>{l}</div>
              </div>
            ))}
          </div>

          {/* ⚡ FLASH DEALS */}
          <FlashDeals onAddToCart={addToCart}/>

          <div style={{marginBottom:36}}>
            <div className="section-title" style={{marginBottom:16}}>{t("browseCategories")}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(110px,1fr))",gap:10}}>
              {[["Electronics","💻"],["Fashion","👗"],["Food & Groceries","🛒"],["Home & Living","🏠"],["Beauty","✨"],["Sports","⚽"],["Motors","🏍️"],["Services","🔧"]].map(([cat,icon])=>(
                <div key={cat} className="card" onClick={()=>{setCategory(cat);nav("shop");}} style={{padding:"18px 10px",textAlign:"center",cursor:"pointer"}}>
                  <div style={{fontSize:28,marginBottom:6}}>{icon}</div>
                  <div style={{fontSize:12,fontWeight:600,color:"#333"}}>{tc(cat)}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{marginBottom:36}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <div className="section-title">{t("featuredProducts")}</div>
              <button className="btn-ghost" style={{fontSize:12}} onClick={()=>nav("shop")}>{t("viewAll")}</button>
            </div>
            <div className="products-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:14}}>
              {loading?Array(8).fill(0).map((_,i)=><ProductSkeleton key={i}/>):products.slice(0,8).map(p=><ProductCard key={p.id} p={p} onAdd={addToCart} t={t} onReview={()=>{setSelectedProduct(p);setShowReviews(true);}}/>)}
            </div>
          </div>

          <div style={{background:"linear-gradient(135deg,#C9A86C,#8B5E3C)",borderRadius:20,padding:"36px 32px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:20,flexWrap:"wrap"}}>
            <div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:800,color:"#fff",marginBottom:6}}>{t("grow")}</div>
              <div style={{color:"rgba(255,255,255,.85)",fontSize:13}}>{t("growDesc")}</div>
            </div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              <button onClick={()=>nav("sell")} style={{background:"#fff",color:"#8B5E3C",border:"none",borderRadius:12,padding:"12px 22px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>{t("startSellingFree")}</button>
              <button onClick={()=>setShowAuthModal(true)} style={{background:"rgba(255,255,255,.15)",color:"#fff",border:"1.5px solid rgba(255,255,255,.4)",borderRadius:12,padding:"12px 22px",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>{t("vendorLogin")}</button>
            </div>
          </div>
        </>)}

        {/* SHOP */}
        {view==="shop"&&(<>
          <div style={{margin:"24px 0 18px",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
            <div className="section-title">{t("shop")}</div>
            <div style={{color:"#888",fontSize:13}}>{loading?t("loading"):`${filtered.length} ${t("itemsFound")}`}</div>
          </div>
          <div style={{display:"flex",gap:7,overflowX:"auto",paddingBottom:8,marginBottom:20}}>
            {CATEGORIES_DISPLAY.map(c=><button key={c.key} className={`cat-pill ${category===c.key?"active":""}`} onClick={()=>setCategory(c.key)}>{c.label}</button>)}
          </div>
          {loading?<div className="products-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:14}}>{Array(12).fill(0).map((_,i)=><ProductSkeleton key={i}/>)}</div>
            :filtered.length===0?<div style={{textAlign:"center",padding:"60px 0",color:"#aaa"}}><div style={{fontSize:48,marginBottom:12}}>🔍</div><div style={{fontWeight:600}}>{t("noProductsFound")}</div><button className="btn-primary" style={{marginTop:16}} onClick={()=>{setSearch("");setCategory("All");}}>{t("clearFilters")}</button></div>
            :<div className="products-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:14}}>{filtered.map(p=><ProductCard key={p.id} p={p} onAdd={addToCart} t={t} onReview={()=>{setSelectedProduct(p);setShowReviews(true);}}/>)}</div>}
        </>)}

        {/* FEED */}
        {view==="feed"&&(<>
          <div style={{margin:"24px 0 18px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
              <div>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div className="section-title">{t("promotionsFeed")}</div>
                  <div style={{display:"flex",alignItems:"center",gap:5,background:"#FF3B3015",border:"1px solid #FF3B3030",borderRadius:20,padding:"4px 10px"}}>
                    <div className="live-dot"/><span style={{fontSize:11,fontWeight:700,color:"#FF3B30"}}>LIVE</span>
                  </div>
                </div>
                <p style={{color:"#777",marginTop:5,fontSize:13}}>{t("liveUpdates")}</p>
              </div>
              <button className="btn-primary" style={{display:"flex",alignItems:"center",gap:7,fontSize:13}} onClick={()=>setShowCreatePost(true)}>{t("postPromotion")}</button>
            </div>
            <div style={{display:"flex",gap:7,marginTop:16,overflowX:"auto",paddingBottom:5}}>
              {["All",t("photos"),t("videos"),t("promoted"),...CATEGORIES_EN.filter(c=>c!=="All")].map((f,i)=>(
                <button key={i} className={`cat-pill ${feedFilter===(i<4?["All","Photos","Videos","Promoted"][i]:f)?"active":""}`} onClick={()=>setFeedFilter(i<4?["All","Photos","Videos","Promoted"][i]:f)}>{f}</button>
              ))}
            </div>
          </div>
          {feedLoading?<div className="feed-cols" style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:16}}>{Array(4).fill(0).map((_,i)=><div key={i} className="card" style={{overflow:"hidden"}}><div style={{padding:14,display:"flex",gap:10,alignItems:"center"}}><Skel w={44} h={44} style={{borderRadius:"50%"}}/><div style={{flex:1,display:"flex",flexDirection:"column",gap:7}}><Skel h={14} w="60%"/><Skel h={10} w="40%"/></div></div><Skel h={200} style={{borderRadius:0}}/><div style={{padding:14,display:"flex",flexDirection:"column",gap:8}}><Skel h={12}/><Skel h={12} w="80%"/></div></div>)}</div>
            :filteredFeed.length===0?<div style={{textAlign:"center",padding:"60px 0",color:"#aaa"}}><div style={{fontSize:48,marginBottom:12}}>📭</div><div style={{fontWeight:600}}>No posts in this filter</div><button className="btn-primary" style={{marginTop:16}} onClick={()=>setFeedFilter("All")}>Show All</button></div>
            :<div className="feed-cols" style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:16}}>{filteredFeed.map(post=><FeedPostCard key={post.id} post={post} onAddToCart={addToCart} products={products}/>)}</div>}
          <div style={{margin:"36px 0",background:"linear-gradient(135deg,#1A1A1A,#3D2B1F)",borderRadius:20,padding:"32px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:20,flexWrap:"wrap"}}>
            <div><div style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:800,color:"#fff",marginBottom:5}}>Vendors: Promote Here</div><p style={{color:"#C8BFB0",fontSize:13}}>Post photos & videos to reach all KSM.store buyers instantly.</p></div>
            <button className="btn-primary" style={{fontSize:14,flexShrink:0}} onClick={()=>setShowCreatePost(true)}>📸 Post Now — Free</button>
          </div>
        </>)}

        {/* VENDORS */}
        {view==="vendors"&&(<>
          <div style={{margin:"24px 0 20px"}}>
            <div className="section-title">{t("ourVendors")}</div>
            <p style={{color:"#777",marginTop:7,fontSize:13}}>{t("trustedSellers")}</p>
          </div>
          <div className="vendor-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:14}}>
            {(loading?[]:vendors).map(v=>(
              <div key={v.id} className="card" style={{padding:22}}>
                <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
                  <div style={{width:52,height:52,background:"linear-gradient(135deg,#F7F0E4,#EDE4D0)",borderRadius:13,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>{v.icon||"🏪"}</div>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:3}}>
                      <div style={{fontWeight:700,fontSize:14}}>{v.name}</div>
                      {v.verified&&<span style={{background:"#E8F5E9",color:"#2E7D32",fontSize:9,padding:"2px 6px",borderRadius:8,fontWeight:700}}>✓ {t("verified")}</span>}
                    </div>
                    <div style={{color:"#888",fontSize:12}}>{v.category}</div>
                    <div style={{display:"flex",gap:12,marginTop:8}}><span style={{fontSize:12,color:"#555"}}>📦 {v.product_count||0}</span><span style={{fontSize:12,color:"#F5A623"}}>★ {Number(v.rating).toFixed(1)}</span></div>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,marginTop:14}}>
                  <button className="btn-primary" style={{flex:1,background:"#1A1A1A",padding:"9px 0",fontSize:13}} onClick={()=>{setSearch(v.name);nav("shop");}}>{t("viewProducts")}</button>
                  {v.whatsapp&&<a href={`https://wa.me/${v.whatsapp}`} target="_blank" rel="noreferrer" style={{background:"#25D366",color:"#fff",border:"none",borderRadius:10,padding:"9px 13px",fontWeight:600,fontSize:13,cursor:"pointer",textDecoration:"none",display:"flex",alignItems:"center"}}>💬</a>}
                </div>
              </div>
            ))}
            {loading&&Array(6).fill(0).map((_,i)=><div key={i} className="card" style={{padding:22}}><div style={{display:"flex",gap:12}}><Skel w={52} h={52} style={{borderRadius:13,flexShrink:0}}/><div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}><Skel h={15} w="70%"/><Skel h={11} w="40%"/><Skel h={11} w="55%"/></div></div><Skel h={36} style={{marginTop:14,borderRadius:10}}/></div>)}
          </div>
          <div style={{marginTop:36,background:"#F0ECE4",borderRadius:20,padding:28,textAlign:"center"}}>
            <div style={{fontSize:32,marginBottom:10}}>🤝</div>
            <div className="section-title" style={{fontSize:20,marginBottom:7}}>{t("becomeVendor")}</div>
            <p style={{color:"#777",marginBottom:18,fontSize:13}}>{t("joinNetwork")}</p>
            <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
              <button className="btn-primary" onClick={()=>nav("sell")} style={{fontSize:14}}>{t("applyToSell")}</button>
              <button className="btn-ghost" onClick={()=>setShowAuthModal(true)} style={{fontSize:14}}>{t("vendorLogin")}</button>
            </div>
          </div>
        </>)}

        {/* SELL */}
        {view==="sell"&&(<>
          <div style={{margin:"24px 0 28px"}}>
            <div className="section-title">{t("startSelling")}</div>
            <p style={{color:"#777",marginTop:7,fontSize:13}}>{t("fillForm")}</p>
          </div>
          <div className="sell-grid" style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:24,alignItems:"start"}}>
            <div className="card" style={{padding:28}}>
              {vendorSubmitted?(
                <div style={{textAlign:"center",padding:"20px 0"}}>
                  <div style={{fontSize:52,marginBottom:14}}>🎉</div>
                  <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:800,marginBottom:7}}>{t("applicationReceived")}</div>
                  <p style={{color:"#777",marginBottom:22,fontSize:13}}>{t("teamContact")}</p>
                  <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
                    <button className="btn-primary" onClick={()=>{setVendorSubmitted(false);setVendorForm({name:"",phone:"",category:"",description:""});}}>{t("submitAnother")}</button>
                    <button className="btn-ghost" onClick={()=>setShowAuthModal(true)}>{t("createVendorAccount")}</button>
                  </div>
                </div>
              ):(
                <div style={{display:"flex",flexDirection:"column",gap:16}}>
                  {[[t("businessName"),"name","e.g. Mama Wanjiku Groceries"],[t("phoneWhatsApp"),"phone","e.g. 0712345678"],[t("productCategory"),"category","e.g. Fashion, Electronics..."]].map(([label,key,ph])=>(
                    <div key={key}><label style={{fontSize:12,fontWeight:600,color:"#444",display:"block",marginBottom:5}}>{label}</label><input className="input-field" placeholder={ph} value={vendorForm[key]} onChange={e=>setVendorForm(p=>({...p,[key]:e.target.value}))}/></div>
                  ))}
                  <div><label style={{fontSize:12,fontWeight:600,color:"#444",display:"block",marginBottom:5}}>{t("briefDescription")}</label><textarea className="input-field" rows={4} placeholder="Tell us about your products..." value={vendorForm.description} onChange={e=>setVendorForm(p=>({...p,description:e.target.value}))} style={{resize:"vertical"}}/></div>
                  <button className="btn-primary" style={{padding:13,fontSize:14}} disabled={vendorSubmitting} onClick={handleVendorApply}>{vendorSubmitting?t("submitting"):t("submitApplication")}</button>
                  <div style={{textAlign:"center",fontSize:12,color:"#888"}}>Already registered? <button onClick={()=>setShowAuthModal(true)} style={{background:"none",border:"none",color:"#C9A86C",fontWeight:700,cursor:"pointer",fontFamily:"inherit",fontSize:12}}>Login</button></div>
                </div>
              )}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div className="card" style={{padding:22}}>
                <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>{t("whySell")}</div>
                {[["🆓",t("freeListing")],["📣",t("postPromos")],["📲",t("acceptMpesa")],["📊",t("vendorDashboard")],["🤖",t("aiSupport")],["📍",t("reachBuyers")]].map(([icon,text])=>(
                  <div key={text} style={{display:"flex",gap:9,alignItems:"center",marginBottom:9,fontSize:13,color:"#555"}}><span style={{fontSize:17}}>{icon}</span>{text}</div>
                ))}
              </div>
              <div className="card" style={{padding:22,background:"linear-gradient(135deg,#1A1A1A,#3D2B1F)",color:"#fff"}}>
                <div style={{fontWeight:700,fontSize:14,marginBottom:5}}>{t("needHelp")}</div>
                <div style={{fontSize:12,color:"#C8BFB0",marginBottom:12}}>{t("chatTeam")}</div>
                <a href="https://wa.me/254748108189" target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:7,background:"#25D366",color:"#fff",padding:"10px 14px",borderRadius:10,textDecoration:"none",fontWeight:600,fontSize:13}}>
                  <span style={{fontSize:17}}>💬</span> 0748 108 189
                </a>
              </div>
            </div>
          </div>
        </>)}

        {/* DASHBOARD */}
        {view==="dashboard"&&(isLoggedIn
          ?<div style={{margin:"24px 0"}}><VendorDashboard onNav={nav}/></div>
          :<div style={{textAlign:"center",padding:"60px 20px"}}>
            <div style={{fontSize:52,marginBottom:14}}>🔐</div>
            <div className="section-title" style={{fontSize:22,marginBottom:7}}>Vendor Access Only</div>
            <p style={{color:"#777",marginBottom:20,fontSize:14}}>Login or create a vendor account to access your dashboard.</p>
            <button className="btn-primary" style={{fontSize:14}} onClick={()=>setShowAuthModal(true)}>{t("vendorLogin")} →</button>
          </div>
        )}
      </main>

      {/* BOTTOM NAV */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#fff",borderTop:"1px solid #EDE8DF",display:"flex",padding:"6px 0 env(safe-area-inset-bottom,10px)",zIndex:90}}>
        {[["🏠",t("home"),"home"],["🛍️",t("shop"),"shop"],["📣",t("feed"),"feed"],["🏪",t("vendors"),"vendors"],["📝",t("sell"),"sell"]].map(([icon,label,v])=>(
          <button key={v} onClick={()=>nav(v)} style={{flex:1,background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:1,color:view===v?"#C9A86C":"#888",fontSize:9,fontWeight:view===v?700:400,padding:"5px 0",fontFamily:"inherit",position:"relative"}}>
            <span style={{fontSize:20}}>{icon}</span>{label}
            {v==="feed"&&newPostCount>0&&<span style={{position:"absolute",top:1,right:"14%",background:"#FF3B30",color:"#fff",borderRadius:"50%",width:13,height:13,fontSize:8,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700}}>{newPostCount}</span>}
          </button>
        ))}
        <button onClick={()=>{setCartOpen(true);setCheckoutStep("cart");}} style={{flex:1,background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:1,color:"#888",fontSize:9,fontWeight:400,padding:"5px 0",fontFamily:"inherit",position:"relative"}}>
          <span style={{fontSize:20}}>🛒</span>{t("cart")}
          {cartCount>0&&<span style={{position:"absolute",top:1,right:"11%",background:"#C9A86C",color:"#fff",borderRadius:"50%",width:15,height:15,fontSize:9,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700}}>{cartCount}</span>}
        </button>
      </div>

      <footer style={{background:"#1A1A1A",color:"#C8BFB0",textAlign:"center",padding:"22px 16px 100px",fontSize:12}}>
        <div style={{fontFamily:"'Playfair Display',serif",color:"#C9A86C",fontWeight:800,fontSize:18,marginBottom:5}}>KSM.store</div>
        <div>{t("locationText")} &nbsp;|&nbsp; 📱 <a href="https://wa.me/254748108189" style={{color:"#C9A86C",textDecoration:"none"}}>0748 108 189</a></div>
        <div style={{marginTop:7,color:"#555",fontSize:10}}>{t("copyrightText")}</div>
      </footer>
    </div>
  );
}
