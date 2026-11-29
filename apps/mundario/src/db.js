

/* ============ IndexedDB ============ */
export const DB_NAME='mundario_db', DB_VER=6;
export let db;
export function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,DB_VER);
  r.onupgradeneeded=e=>{const d=e.target.result;
    if(!d.objectStoreNames.contains('projects'))d.createObjectStore('projects',{keyPath:'id'});
    if(!d.objectStoreNames.contains('entities')){const s=d.createObjectStore('entities',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('links')){const s=d.createObjectStore('links',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('events')){const s=d.createObjectStore('events',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('manuscripts')){const s=d.createObjectStore('manuscripts',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('docnodes')){const s=d.createObjectStore('docnodes',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('sessions')){const s=d.createObjectStore('sessions',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('snapshots')){const s=d.createObjectStore('snapshots',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('todos')){const s=d.createObjectStore('todos',{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('templates'))d.createObjectStore('templates',{keyPath:'id'});
    for(const n of['trees','plots','moodboards','mooditems','groups','langs','lexicon','campaigns'])if(!d.objectStoreNames.contains(n)){const s=d.createObjectStore(n,{keyPath:'id'});s.createIndex('projectId','projectId');}
    if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'key'});
  };
  r.onsuccess=e=>{db=e.target.result;res();};
  r.onerror=()=>rej(r.error);});}
/* sincronização: quem quiser saber de cada gravação registra um gancho (ver nuvem.js) */
const hooks=[];export function setWriteHook(fn){hooks.push(fn);}
const hook=(op,name,v)=>{for(const f of hooks){try{f(op,name,v);}catch{}}};
/* gravações vindas da nuvem não voltam para a nuvem */
export function putRaw(name,val){return new Promise((res,rej)=>{const r=store(name,'readwrite').put(val);r.onsuccess=()=>res(val);r.onerror=()=>rej(r.error);});}
export function delRaw(name,key){return new Promise((res,rej)=>{const r=store(name,'readwrite').delete(key);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
export function store(name,mode){return db.transaction(name,mode).objectStore(name);}
export function put(name,val){if(val&&typeof val==='object')val._t=Date.now();return putRaw(name,val).then(v=>{hook('put',name,v);return v;});}
export function del(name,key){return delRaw(name,key).then(()=>{hook('del',name,key);});}
export function getAll(name){return new Promise((res,rej)=>{const r=store(name,'readonly').getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export function byIndex(name,idx,val){return new Promise((res,rej)=>{const r=store(name,'readonly').index(idx).getAll(val);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export function getOne(name,key){return new Promise((res,rej)=>{const r=store(name,'readonly').get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export function clearStore(name){return new Promise((res,rej)=>{const r=store(name,'readwrite').clear();r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
