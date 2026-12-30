"use strict";
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");

const app = express();
const port = Number(process.env.PORT || 10000);
const adminKey = process.env.ADMIN_API_KEY || "";
const origins = (process.env.CORS_ORIGINS || "https://joselio-joao.github.io").split(",").map(x => x.trim()).filter(Boolean);
const pool = process.env.DATABASE_URL ? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
}) : null;

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin(origin, cb) { if (!origin || origins.includes(origin)) return cb(null, true); return cb(new Error("Origin not allowed")); }, methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"], allowedHeaders: ["Content-Type","Authorization"] }));
app.use(express.json({ limit: "3mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-7", legacyHeaders: false }));

function dbRequired(req,res,next){ if(!pool) return res.status(503).json({error:"Database is not configured"}); next(); }
function admin(req,res,next){ if(!adminKey) return res.status(503).json({error:"Admin key is not configured"}); const value=req.get("authorization")||""; const supplied=value.startsWith("Bearer ")?value.slice(7):""; if(supplied.length!==adminKey.length || !require("node:crypto").timingSafeEqual(Buffer.from(supplied),Buffer.from(adminKey))) return res.status(401).json({error:"Unauthorized"}); next(); }
function validBody(b){ return b && typeof b.title==="string" && b.title.trim().length>0 && b.title.length<=100 && typeof b.category==="string" && b.category.trim().length>0 && b.category.length<=60 && typeof b.description==="string" && b.description.trim().length>0 && b.description.length<=600 && ["published","archived"].includes(b.status||"published") && Number.isFinite(Number(b.order??0)) && Number(b.order??0)>=0 && (b.externalUrl==="" || b.externalUrl==null || /^https:\/\//i.test(b.externalUrl)) && (b.cover==="" || b.cover==null || /^https:\/\//i.test(b.cover) || /^data:image\/webp;base64,[a-z0-9+/]+=*$/i.test(b.cover)); }
function mapRow(r){return {id:r.id,title:r.title,category:r.category,description:r.description,externalUrl:r.external_url||"",cover:r.cover_data||r.cover_url||"",status:r.status,order:r.display_order,createdAt:r.created_at,updatedAt:r.updated_at};}
async function init(){ if(!pool){ console.warn("DATABASE_URL missing; API starts in setup mode."); return; } const schema=fs.readFileSync(path.join(__dirname,"schema.sql"),"utf8"); await pool.query(schema); const seeds=JSON.parse(fs.readFileSync(path.join(__dirname,"seed.json"),"utf8")); for(const x of seeds){ await pool.query("INSERT INTO collections(id,title,category,description,external_url,cover_url,status,display_order,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(id) DO NOTHING",[x.id,x.title,x.category,x.description,x.externalUrl||"",x.cover||"",x.status||"published",x.order||0,x.createdAt||new Date().toISOString(),x.updatedAt||new Date().toISOString()]); } console.log("Aurora database ready"); }
app.get("/healthz", async (req,res)=>{ if(!pool) return res.status(200).json({ok:true,mode:"setup",database:"not-configured"}); try{await pool.query("SELECT 1");res.json({ok:true,database:"connected"});}catch(e){res.status(503).json({ok:false,database:"unavailable"});} });
app.get("/api/collections", async (req,res,next)=>{try{if(!pool){const seed=JSON.parse(fs.readFileSync(path.join(__dirname,"seed.json"),"utf8"));return res.set("Cache-Control","public, max-age=60").json(seed.filter(x=>x.status==="published").sort((a,b)=>a.title.localeCompare(b.title,"pt",{sensitivity:"base"})));}const {rows}=await pool.query("SELECT * FROM collections WHERE status='published' ORDER BY title ASC");res.set("Cache-Control","public, max-age=30, stale-while-revalidate=120");res.json(rows.map(mapRow));}catch(e){next(e);}});
app.get("/api/admin/collections", dbRequired, admin, async (req,res,next)=>{try{const {rows}=await pool.query("SELECT * FROM collections ORDER BY display_order ASC, created_at DESC");res.json(rows.map(mapRow));}catch(e){next(e);}});
app.post("/api/admin/collections", dbRequired, admin, async (req,res,next)=>{try{const b=req.body;if(!validBody(b))return res.status(400).json({error:"Invalid collection"});const id=require("node:crypto").randomUUID();const {rows}=await pool.query("INSERT INTO collections(id,title,category,description,external_url,cover_url,cover_data,status,display_order) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",[id,b.title.trim(),b.category.trim(),b.description.trim(),b.externalUrl||"",b.cover?.startsWith("data:")?"":b.cover||"",b.cover?.startsWith("data:")?b.cover:null,b.status||"published",Number(b.order||0)]);res.status(201).json(mapRow(rows[0]));}catch(e){next(e);}});
app.put("/api/admin/collections/:id", dbRequired, admin, async (req,res,next)=>{try{const b=req.body;if(!validBody(b))return res.status(400).json({error:"Invalid collection"});const {rows}=await pool.query("UPDATE collections SET title=$2,category=$3,description=$4,external_url=$5,cover_url=$6,cover_data=$7,status=$8,display_order=$9,updated_at=now() WHERE id=$1 RETURNING *",[req.params.id,b.title.trim(),b.category.trim(),b.description.trim(),b.externalUrl||"",b.cover?.startsWith("data:")?"":b.cover||"",b.cover?.startsWith("data:")?b.cover:null,b.status||"published",Number(b.order||0)]);if(!rows[0])return res.status(404).json({error:"Not found"});res.json(mapRow(rows[0]));}catch(e){next(e);}});
app.patch("/api/admin/collections/:id/status", dbRequired, admin, async (req,res,next)=>{try{if(!["published","archived"].includes(req.body.status))return res.status(400).json({error:"Invalid status"});const {rows}=await pool.query("UPDATE collections SET status=$2,updated_at=now() WHERE id=$1 RETURNING *",[req.params.id,req.body.status]);if(!rows[0])return res.status(404).json({error:"Not found"});res.json(mapRow(rows[0]));}catch(e){next(e);}});
app.delete("/api/admin/collections/:id", dbRequired, admin, async (req,res,next)=>{try{const r=await pool.query("DELETE FROM collections WHERE id=$1",[req.params.id]);if(!r.rowCount)return res.status(404).json({error:"Not found"});res.status(204).end();}catch(e){next(e);}});
app.use((err,req,res,next)=>{console.error(err);if(res.headersSent)return next(err);res.status(err.message==="Origin not allowed"?403:500).json({error:err.message==="Origin not allowed"?"Origin not allowed":"Internal server error"});});
init().then(()=>app.listen(port,()=>console.log("Aurora API listening on "+port))).catch(e=>{console.error("Startup failed",e);process.exit(1);});
