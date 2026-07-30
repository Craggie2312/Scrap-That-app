(function(){
  const KEY='scrap-that-standalone-test-v1';
  const labels={rubber:'Rubber',metal_scrap:'Metal Scrap',plastic:'Plastic',glass:'Glass',aluminum:'Aluminum',reinforced_plastic:'Reinforced Plastic'};
  const now=()=>Math.floor(Date.now()/1000);
  const clone=o=>JSON.parse(JSON.stringify(o));
  const base=()=>({
    role:'customer', mechanic:false,
    prices:{bins:80,rubber:5,metal_scrap:5,plastic:5,glass:5,aluminum:5,reinforced_plastic:800},
    mechanicPrices:{rubber:4,metal_scrap:4,plastic:4,glass:4,aluminum:4,reinforced_plastic:800},
    delivery:{free:true,minimumOrder:0,fee:0},
    stock:{rubber:1000,metal_scrap:1000,plastic:1000,glass:1000,aluminum:1000,reinforced_plastic:100},
    lowStock:{rubber:100,metal_scrap:100,plastic:150,glass:100,aluminum:100,reinforced_plastic:25},
    orders:[
      {id:1001,owner:'test-customer',customerName:'Test Customer',items:[{key:'rubber',qty:10,unit:5,total:50},{key:'metal_scrap',qty:5,unit:5,total:25}],subtotal:75,deliveryFee:0,total:75,status:'placed',createdAt:now()-300,assignedEmployee:null,etaMinutes:null,paymentMethod:'in_person',paymentCollected:false,paymentCollectedBy:null,deliveryNotes:'Please leave at the side gate.',location:{x:123.4,y:456.7,z:78.9}},
      {id:1000,owner:'test-customer',customerName:'Test Customer',items:[{key:'plastic',qty:20,unit:5,total:100}],subtotal:100,deliveryFee:0,total:100,status:'paid',createdAt:now()-7200,assignedEmployee:'Demo Driver',etaMinutes:5,paymentMethod:'in_person',paymentCollected:true,paymentCollectedBy:'Demo Driver',deliveryNotes:'',location:{x:120,y:450,z:70}}
    ],
    receipts:[{orderId:1000,customerName:'Test Customer',total:100,collectedBy:'Demo Driver'}],
    employees:[
      {license:'demo-driver',name:'Demo Driver',role:'employee',availability:'available',updatedAt:now()},
      {license:'demo-manager',name:'Demo Manager',role:'manager',availability:'available',updatedAt:now()},
      {license:'demo-boss',name:'Demo Boss',role:'boss',availability:'unavailable',updatedAt:now()}
    ],
    schedules:{'Demo Driver':{Monday:{start:'09:00',finish:'17:00'},Wednesday:{start:'12:00',finish:'20:00'}},'Demo Manager':{Tuesday:{start:'10:00',finish:'18:00'}}},
    stockMovements:[{key:'plastic',delta:-20,reason:'Order #1000',actor:'Test Customer',timestamp:now()-7200}],
    restockRequests:[{id:500,items:[{key:'rubber',qty:250},{key:'aluminum',qty:100}],status:'requested',createdAt:now()-1800}],
    notifications:[{id:'demo-1',title:'Welcome to Standalone Test',message:'This browser build uses a simulated FiveM/server layer.',kind:'info',createdAt:now(),read:false}],
    auditLogs:[{actor:'Demo Boss',action:'TEST_DATA_LOADED',details:'Standalone browser test dataset initialized.',timestamp:now()-10}],
    stats:{today:{orders:2,revenue:100},yesterday:{orders:1,revenue:75},week:{orders:8,revenue:640},month:{orders:27,revenue:2140},active:1,completed:1,topMaterial:'plastic',averageOrder:100,materialRevenue:{plastic:100},employeeCollected:{'Demo Driver':100},employeeStats:{'Demo Driver':{deliveriesCompleted:1,successful:1,failed:0,revenueCollected:100}}},
    selfEmployee:{name:'Demo Driver',role:'employee',availability:'available'}, serverTime:now(), nextOrderId:1002, nextRestockId:501
  });
  let state=load();
  function load(){try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){} return base()}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
  function push(){state.serverTime=now();save();window.postMessage({action:'state',state:clone(state)},'*');window.dispatchEvent(new CustomEvent('scrap-test-state',{detail:clone(state)}))}
  function toast(title,message){window.postMessage({action:'toast',title,message},'*')}
  function notify(title,message){state.notifications.unshift({id:'n-'+Date.now(),title,message,kind:'info',createdAt:now(),read:false});toast(title,message)}
  function recalc(){
    const paid=state.orders.filter(o=>o.status==='paid');
    state.stats.today={orders:state.orders.length,revenue:paid.reduce((a,o)=>a+Number(o.total||0),0)};
    state.stats.yesterday={orders:Math.max(0,state.orders.length-1),revenue:state.orders.filter(o=>o.status==='paid').slice(0,-1).reduce((a,o)=>a+Number(o.total||0),0)};
    state.stats.week=state.stats.today; state.stats.month=state.stats.today;
    state.stats.active=state.orders.filter(o=>['accepted','enroute'].includes(o.status)).length;
    state.stats.completed=paid.length;
    state.stats.materialRevenue={}; state.stats.employeeCollected={}; state.stats.employeeStats={};
    paid.forEach(o=>{(o.items||[]).forEach(i=>state.stats.materialRevenue[i.key]=(state.stats.materialRevenue[i.key]||0)+Number(i.total||0)); if(o.paymentCollectedBy)state.stats.employeeCollected[o.paymentCollectedBy]=(state.stats.employeeCollected[o.paymentCollectedBy]||0)+Number(o.total||0); if(o.assignedEmployee){const n=o.assignedEmployee;const e=state.stats.employeeStats[n]||{deliveriesCompleted:0,successful:0,failed:0,revenueCollected:0};if(['delivered','paid'].includes(o.status))e.deliveriesCompleted++;if(o.status==='paid')e.successful++;e.revenueCollected+=Number(o.status==='paid'?o.total:0);state.stats.employeeStats[n]=e}});
    let top='None', topVal=-1;Object.keys(state.stats.materialRevenue).forEach(k=>{if(state.stats.materialRevenue[k]>topVal){top=k;topVal=state.stats.materialRevenue[k]}});state.stats.topMaterial=top;state.stats.averageOrder=paid.length?Math.round(paid.reduce((a,o)=>a+Number(o.total||0),0)/paid.length):0;
  }
  function pricesFor(){return state.mechanic?state.mechanicPrices:state.prices}
  window.fetchNui=async function(name,payload){
    payload=payload||{};
    if(name==='getState'){push();return {ok:true}}
    if(name==='placeOrder'){
      const items=(payload.items||[]).filter(i=>Number(i.qty)>0).map(i=>({key:i.key,qty:Number(i.qty),unit:Number(pricesFor()[i.key]||0),total:Number(i.qty)*Number(pricesFor()[i.key]||0)}));
      if(!items.length){toast('Scrap That','Your basket is empty.');return {ok:false}}
      for(const i of items){if((state.stock[i.key]||0)<i.qty){toast('Out of Stock','Not enough '+(labels[i.key]||i.key)+' is available.');return {ok:false}}}
      const subtotal=items.reduce((a,i)=>a+i.total,0);const fee=state.delivery.free?0:Number(state.delivery.fee||0);
      if(subtotal<Number(state.delivery.minimumOrder||0)){toast('Minimum Order','Minimum order is $'+Number(state.delivery.minimumOrder||0).toLocaleString());return {ok:false}}
      items.forEach(i=>{state.stock[i.key]-=i.qty;state.stockMovements.push({key:i.key,delta:-i.qty,reason:'Order #'+state.nextOrderId,actor:'Test Customer',timestamp:now()})});
      const id=state.nextOrderId++;const o={id,owner:'test-customer',customerName:'Test Customer',items,subtotal,deliveryFee:fee,total:subtotal+fee,status:'placed',createdAt:now(),assignedEmployee:null,etaMinutes:null,paymentMethod:'in_person',paymentCollected:false,paymentCollectedBy:null,deliveryNotes:String(payload.deliveryNotes||''),location:{x:123,y:456,z:78}};state.orders.push(o);state.auditLogs.push({actor:'Test Customer',action:'ORDER_PLACED',details:'Order #'+id+' total $'+o.total,orderId:id,timestamp:now()});notify('Order Placed','Order #'+id+' placed. Payment is collected in person on delivery.');recalc();push();return {ok:true,orderId:id};
    }
    if(name==='updateOrderStatus'){
      const o=state.orders.find(x=>Number(x.id)===Number(payload.orderId));if(!o)return {ok:false};const next=String(payload.status||'');
      const allowed={placed:['accepted'],accepted:['enroute'],enroute:['delivered','delivery_failed'],delivered:['paid']};if(!(allowed[o.status]||[]).includes(next)){toast('Test Server','Invalid status transition.');return {ok:false}}
      o.status=next;if(next==='accepted'){o.assignedEmployee='Demo Driver';o.etaMinutes=Number(payload.etaMinutes||10)}if(next==='enroute')o.etaMinutes=Number(payload.etaMinutes||10);if(next==='delivered')o.deliveredAt=now();if(next==='paid'){o.paymentCollected=true;o.paymentCollectedBy='Demo Driver';state.receipts.push({orderId:o.id,customerName:o.customerName,total:o.total,collectedBy:'Demo Driver'})}
      state.auditLogs.push({actor:'Demo Driver',action:'ORDER_'+next.toUpperCase(),details:'Order #'+o.id,orderId:o.id,timestamp:now()});recalc();push();return {ok:true};
    }
    if(name==='cancelOrder'){const o=state.orders.find(x=>Number(x.id)===Number(payload.orderId));if(o&&o.status==='placed'){o.status='cancelled';(o.items||[]).forEach(i=>{state.stock[i.key]+=i.qty;state.stockMovements.push({key:i.key,delta:i.qty,reason:'Cancelled Order #'+o.id,actor:'Test Customer',timestamp:now()})});notify('Order Cancelled','Order #'+o.id+' cancelled.');recalc();push();return {ok:true}}return {ok:false}}
    if(name==='setAvailability'){state.selfEmployee.availability=payload.available?'available':'unavailable';const e=state.employees.find(x=>x.name===state.selfEmployee.name);if(e)e.availability=state.selfEmployee.availability;recalc();push();return {ok:true}}
    if(name==='updateStock'){if(payload.key){state.stock[payload.key]=Math.max(0,Number(payload.amount)||0);state.stockMovements.push({key:payload.key,delta:0,reason:'Manual stock update',actor:'Demo Boss',timestamp:now()})}recalc();push();return {ok:true}}
    if(name==='updateLowStock'){if(payload.key)state.lowStock[payload.key]=Math.max(0,Number(payload.threshold)||0);push();return {ok:true}}
    if(name==='updatePrice'){if(payload.key)state.prices[payload.key]=Math.max(0,Number(payload.value)||0);push();return {ok:true}}
    if(name==='updateDeliveryRules'){state.delivery={free:!!payload.free,minimumOrder:Math.max(0,Number(payload.minimumOrder)||0),fee:Math.max(0,Number(payload.fee)||0)};push();return {ok:true}}
    if(name==='subscribeRestock'){state.notifications.unshift({id:'watch-'+Date.now(),title:'Restock Alert Added',message:(labels[payload.key]||payload.key)+' will trigger a notification when stock is refilled.',read:false,createdAt:now()});push();return {ok:true}}
    if(name==='saveFavorite'){state.auditLogs.push({actor:'Test Customer',action:'FAVORITE_SAVED',details:String(payload.name||'Favourite'),timestamp:now()});push();return {ok:true}}
    if(name==='requestRestock'){const items=(payload.items||[]).filter(i=>Number(i.qty)>0);if(items.length){state.restockRequests.push({id:state.nextRestockId++,items:items.map(i=>({key:i.key,qty:Number(i.qty)})),status:'requested',createdAt:now()});toast('Restock Request','Request created.');push()}return {ok:true}}
    if(name==='receiveRestock'){const r=state.restockRequests.find(x=>Number(x.id)===Number(payload.id));if(r&&r.status==='requested'){r.status='received';r.items.forEach(i=>{state.stock[i.key]+=i.qty;state.stockMovements.push({key:i.key,delta:i.qty,reason:'Restock #'+r.id,actor:'Demo Driver',timestamp:now()})});notify('Stock Updated','Restock #'+r.id+' received.');push()}return {ok:true}}
    if(name==='markNotificationRead'){const n=state.notifications.find(x=>String(x.id)===String(payload.id));if(n)n.read=true;push();return {ok:true}}
    if(name==='setWaypoint'){toast('GPS Test','Waypoint would be set in FiveM for order #'+payload.orderId+'.');return {ok:true}}
    return {ok:true};
  };
  window.SendNotification=function(x){ if(x&&x.title) console.log('[Scrap That]',x.title,x.content||'') };
  window.GetSettings=function(){return Promise.resolve({theme:'dark'});};
  window.OnSettingsChange=function(){};
  window.scrapThatTest={
    getState:()=>clone(state),
    setRole(role){state.role=role;state.mechanic=false;if(role==='customer')state.selfEmployee={name:'Test Customer',role:'customer',availability:'unavailable'};else if(role==='employee')state.selfEmployee={name:'Demo Driver',role:'employee',availability:'available'};else if(role==='manager')state.selfEmployee={name:'Demo Manager',role:'manager',availability:'available'};else state.selfEmployee={name:'Demo Boss',role:'boss',availability:'unavailable'};recalc();push()},
    setMechanic(on){state.mechanic=!!on;push()},
    theme(t){document.body.dataset.theme=t;},
    reset(){state=base();push()}
  };
  function bindToolbar(){
    document.querySelectorAll('[data-test-role]').forEach(b=>b.addEventListener('click',()=>window.scrapThatTest.setRole(b.dataset.testRole)));
    document.getElementById('test-reset').addEventListener('click',()=>{window.scrapThatTest.reset()});
    document.getElementById('test-mechanic').addEventListener('change',e=>window.scrapThatTest.setMechanic(e.target.checked));
    document.getElementById('test-theme').addEventListener('change',e=>window.scrapThatTest.theme(e.target.value));
    document.getElementById('test-refresh').addEventListener('click',()=>window.postMessage({action:'state',state:clone(state)},'*'));
    document.getElementById('test-help').addEventListener('click',()=>alert('Browser test mode simulates the FiveM callbacks and server state. It does not connect to sd-phone, QBCore, ESX, GPS, player identities, or your live server. The original FiveM resource is unchanged.'));
    window.addEventListener('scrap-test-state',e=>{const s=e.detail;document.getElementById('test-state').textContent='Role: '+s.role+'  •  Stock: '+Object.values(s.stock).reduce((a,b)=>a+b,0)+'  •  Orders: '+s.orders.length});
    document.getElementById('test-role').textContent=state.role;
  }
  window.addEventListener('DOMContentLoaded',bindToolbar);
})();
