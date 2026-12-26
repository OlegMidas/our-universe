'use strict';
// All changes stay in this origin's IndexedDB. No upload or account requests.
const JournalStore = (() => {
  const name='our-universe-local-v1', store='planets';
  let dbPromise;
  function open(){
    if(!dbPromise) dbPromise=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('IndexedDB unavailable'));return}
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(store,{keyPath:'id'});
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null};resolve(req.result)};
      req.onerror=()=>reject(req.error); req.onblocked=()=>reject(new Error('Storage blocked'));
    }).catch(error=>{dbPromise=null;throw error});return dbPromise;
  }
  async function all(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readonly'),req=tx.objectStore(store).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error)})}
  async function update(id,patch){const db=await open();return new Promise((resolve,reject)=>{
    const tx=db.transaction(store,'readwrite'),os=tx.objectStore(store),req=os.get(id);let next;
    req.onsuccess=()=>{try{next=patch(req.result||{id,photos:[],note:''});if(!next||next.id!==id)throw new Error('Invalid planet');os.put(next)}catch(e){reject(e);tx.abort()}};
    tx.oncomplete=()=>resolve(next);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Save cancelled'));
  })}
  return {all,update};
})();
