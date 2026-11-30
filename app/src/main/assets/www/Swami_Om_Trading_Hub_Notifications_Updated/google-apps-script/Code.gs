/** Swami Om Trading Hub Analysis backend.
 * Deploy as Web App: Execute as Me; access Anyone.
 * Set Script Properties: SPREADSHEET_ID, DRIVE_FOLDER_ID, ADMIN_KEY.
 * Use a long random ADMIN_KEY. Do not put it in frontend files.
 */
const SHEET_NAME = 'Trades';
const HEADERS = ['id','instrument','direction','date','entryTime','entry','stopLoss','target1','target2','status','result','summary','published','imagesJson','createdAt','updatedAt'];
const LEARNING_SHEET = 'Learning';
const LEARNING_HEADERS = ['id','title','category','description','fileId','previewUrl','downloadUrl','createdAt','published'];
const NOTIFICATION_SHEET = 'Notifications';
const NOTIFICATION_HEADERS = ['id','title','body','url','type','createdAt'];
const PUSH_SHEET = 'PushSubscriptions';
const PUSH_HEADERS = ['token','createdAt','lastSeen','active'];
function setup() {
  const p=PropertiesService.getScriptProperties();
  const ssId=p.getProperty('SPREADSHEET_ID');
  if(!ssId) throw new Error('Set SPREADSHEET_ID in Script Properties first.');
  const ss=SpreadsheetApp.openById(ssId);
  let sh=ss.getSheetByName(SHEET_NAME)||ss.insertSheet(SHEET_NAME);
  if(sh.getLastRow()===0) sh.appendRow(HEADERS);
  sh.setFrozenRows(1);
  let learning=ss.getSheetByName(LEARNING_SHEET)||ss.insertSheet(LEARNING_SHEET);
  if(learning.getLastRow()===0) learning.appendRow(LEARNING_HEADERS);
  learning.setFrozenRows(1);
  let notifications=ss.getSheetByName(NOTIFICATION_SHEET)||ss.insertSheet(NOTIFICATION_SHEET);
  if(notifications.getLastRow()===0) notifications.appendRow(NOTIFICATION_HEADERS);
  notifications.setFrozenRows(1);
  let subscriptions=ss.getSheetByName(PUSH_SHEET)||ss.insertSheet(PUSH_SHEET);
  if(subscriptions.getLastRow()===0) subscriptions.appendRow(PUSH_HEADERS);
  subscriptions.setFrozenRows(1);
  return 'Setup complete';
}
function doGet(e) {
  const action=(e.parameter.action||'listPublished');
  if(action==='listPublished') return json_({ok:true,trades:listTrades_(true)});
  if(action==='listLearning') return json_({ok:true,items:listLearning_(true)});
  if(action==='listNotifications') return json_({ok:true,notifications:listNotifications_()});
  return json_({ok:false,error:'Unsupported GET action'});
}
function doPost(e) {
  try {
    const body=JSON.parse(e.postData.contents||'{}');
    if(body.action==='subscribePush'){
      subscribePush_(body.token);
      return json_({ok:true});
    }
    if(body.action==='adminLogin'){verify_(body.adminKey);return json_({ok:true});}
    verify_(body.adminKey);
    if(body.action==='listAll') return json_({ok:true,trades:listTrades_(false)});
    if(body.action==='saveTrade') return json_({ok:true,trade:saveTrade_(body.trade)});
    if(body.action==='deleteTrade') return json_({ok:true,deleted:deleteTrade_(body.id)});
    if(body.action==='listLearning') return json_({ok:true,items:listLearning_(false)});
    if(body.action==='saveLearning') return json_({ok:true,item:saveLearning_(body.item)});
    if(body.action==='deleteLearning') return json_({ok:true,deleted:deleteLearning_(body.id)});
    return json_({ok:false,error:'Unknown action'});
  } catch(err) { return json_({ok:false,error:String(err.message||err)}); }
}
function verify_(key) {
  const expected=PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if(!expected || !key || key!==expected) throw new Error('Invalid admin key.');
}
function sheet_(){const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');if(!id)throw new Error('SPREADSHEET_ID missing');const ss=SpreadsheetApp.openById(id);return ss.getSheetByName(SHEET_NAME)||ss.insertSheet(SHEET_NAME);}
function listTrades_(publishedOnly) {
  const sh=sheet_();if(sh.getLastRow()<2)return [];
  const rows=sh.getRange(2,1,sh.getLastRow()-1,HEADERS.length).getValues();
  return rows.map(r=>({id:r[0],instrument:r[1],direction:r[2],date:r[3] instanceof Date?Utilities.formatDate(r[3],Session.getScriptTimeZone(),'yyyy-MM-dd'):String(r[3]),entryTime:r[4],entry:r[5],stopLoss:r[6],target1:r[7],target2:r[8],status:r[9],result:r[10],summary:r[11],published:r[12]===true||r[12]==='TRUE',images:JSON.parse(r[13]||'{"before":[],"current":[],"after":[]}'),createdAt:r[14],updatedAt:r[15]})).filter(t=>!publishedOnly||t.published).reverse();
}
function saveTrade_(t) {
  if(!t||!t.instrument||!t.date||!t.entry)throw new Error('Instrument, date and entry are required.');
  const sh=sheet_();if(sh.getLastRow()===0)sh.appendRow(HEADERS);
  const existing=listTrades_(false).find(x=>x.id===t.id);
  const id=t.id||Utilities.getUuid();const images=existing?existing.images:{before:[],current:[],after:[]};
  ['before','current','after'].forEach(group=>{
    (t.images&&t.images[group]||[]).forEach(f=>images[group].push(uploadImage_(f,id,group)));
  });
  const now=new Date();const row=[id,t.instrument,t.direction,t.date,t.entryTime||'',t.entry,t.stopLoss||'',t.target1||'',t.target2||'',t.status||'Running',t.result||'',t.summary||'',!!t.published,JSON.stringify(images),existing?existing.createdAt:now,now];
  const vals=sh.getDataRange().getValues();let rowNum=-1;for(let i=1;i<vals.length;i++)if(vals[i][0]===id){rowNum=i+1;break;}
  if(rowNum>0)sh.getRange(rowNum,1,1,HEADERS.length).setValues([row]);else sh.appendRow(row);
  if(t.published && (!existing || !existing.published)) {
    createNotification_('New Trade Published',
      String(t.instrument)+' '+String(t.direction||'')+' analysis is now available.',
      'https://swamiomtradinghub.com/#trades','trade');
  }
  return {id:id,images:images};
}
function uploadImage_(f,tradeId,group) {
  if(!f.base64||!f.mimeType||!/^image\//.test(f.mimeType))throw new Error('Invalid image upload.');
  const folderId=PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');if(!folderId)throw new Error('DRIVE_FOLDER_ID missing');
  const bytes=Utilities.base64Decode(f.base64);if(bytes.length>8*1024*1024)throw new Error('Image exceeds 8 MB.');
  const blob=Utilities.newBlob(bytes,f.mimeType,f.name||'trade-image');
  const file=DriveApp.getFolderById(folderId).createFile(blob).setName(tradeId+'-'+group+'-'+Date.now()+'-'+(f.name||'chart'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
  return {url:'https://drive.google.com/uc?export=view&id='+file.getId(),fileId:file.getId(),time:new Date().toLocaleTimeString(),note:''};
}
function deleteTrade_(id) {const sh=sheet_();const v=sh.getDataRange().getValues();for(let i=1;i<v.length;i++)if(v[i][0]===id){sh.deleteRow(i+1);return true;}return false;}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}

// Learning PDF library. Public visitors can read published metadata; only admins can upload/delete.
function learningSheet_(){
  const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if(!id) throw new Error('SPREADSHEET_ID missing');
  const ss=SpreadsheetApp.openById(id);
  let sh=ss.getSheetByName(LEARNING_SHEET);
  if(!sh){sh=ss.insertSheet(LEARNING_SHEET);sh.appendRow(LEARNING_HEADERS);sh.setFrozenRows(1);}
  return sh;
}
function listLearning_(publishedOnly){
  const sh=learningSheet_();if(sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,LEARNING_HEADERS.length).getValues().map(r=>({
    id:String(r[0]),title:String(r[1]),category:String(r[2]),description:String(r[3]),fileId:String(r[4]),
    previewUrl:String(r[5]),downloadUrl:String(r[6]),createdAt:r[7],published:r[8]===true||r[8]==='TRUE'
  })).filter(x=>!publishedOnly||x.published).reverse();
}
function saveLearning_(item){
  if(!item||!item.title||!item.file||!item.file.base64)throw new Error('Title and PDF file are required.');
  const f=item.file;
  if(f.mimeType!=='application/pdf'&&!/\.pdf$/i.test(f.name||''))throw new Error('Please select a PDF file only.');
  const bytes=Utilities.base64Decode(f.base64);
  if(bytes.length>8*1024*1024)throw new Error('PDF exceeds 8 MB. Please compress it and try again.');
  const folderId=PropertiesService.getScriptProperties().getProperty('LEARNING_FOLDER_ID')||PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
  if(!folderId)throw new Error('Set LEARNING_FOLDER_ID or DRIVE_FOLDER_ID in Script Properties.');
  const safeName=String(f.name||'learning.pdf').replace(/[\\/:*?"<>|]/g,'_');
  const file=DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes,'application/pdf',safeName));
  file.setName('Learning-'+Date.now()+'-'+safeName);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
  const id=Utilities.getUuid(), preview='https://drive.google.com/file/d/'+file.getId()+'/preview', download='https://drive.google.com/uc?export=download&id='+file.getId();
  const sh=learningSheet_();sh.appendRow([id,String(item.title).trim(),String(item.category||'Other'),String(item.description||''),file.getId(),preview,download,new Date(),true]);
  return {id:id,title:String(item.title),category:String(item.category||'Other'),description:String(item.description||''),previewUrl:preview,downloadUrl:download,published:true};
}
function deleteLearning_(id){
  const sh=learningSheet_(),values=sh.getDataRange().getValues();
  for(let i=1;i<values.length;i++)if(String(values[i][0])===String(id)){
    const fileId=String(values[i][4]||'');if(fileId){try{DriveApp.getFileById(fileId).setTrashed(true);}catch(e){}}
    sh.deleteRow(i+1);return true;
  }
  return false;
}


// ---------------- Notifications ----------------
function notificationSheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties()
    .getProperty('SPREADSHEET_ID')).getSheetByName(NOTIFICATION_SHEET);
}
function pushSheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties()
    .getProperty('SPREADSHEET_ID')).getSheetByName(PUSH_SHEET);
}
function listNotifications_() {
  const sh=notificationSheet_();
  if(!sh || sh.getLastRow()<2) return [];
  return sh.getRange(2,1,sh.getLastRow()-1,NOTIFICATION_HEADERS.length)
    .getValues().reverse().slice(0,50).map(r=>({
      id:String(r[0]),title:String(r[1]),body:String(r[2]),
      url:String(r[3]),type:String(r[4]),createdAt:r[5]
    }));
}
function subscribePush_(token) {
  if(!token || typeof token!=='string' || token.length>4096)
    throw new Error('Invalid notification token.');
  const sh=pushSheet_();
  const values=sh.getDataRange().getValues();
  for(let i=1;i<values.length;i++) {
    if(String(values[i][0])===token) {
      sh.getRange(i+1,3,1,2).setValues([[new Date(),true]]);
      return true;
    }
  }
  sh.appendRow([token,new Date(),new Date(),true]);
  return true;
}
function createNotification_(title,body,url,type) {
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    notificationSheet_().appendRow([Utilities.getUuid(),title,body,url,type,new Date()]);
  } finally { lock.releaseLock(); }
  sendPushToAll_(title,body,url);
}
function sendPushToAll_(title,body,url) {
  const props=PropertiesService.getScriptProperties();
  const projectId=props.getProperty('FIREBASE_PROJECT_ID');
  if(!projectId) { console.log('FCM not configured; in-app notification saved.'); return; }
  const sh=pushSheet_();
  if(!sh || sh.getLastRow()<2) return;
  const rows=sh.getRange(2,1,sh.getLastRow()-1,4).getValues();
  const accessToken=ScriptApp.getOAuthToken();
  const endpoint='https://fcm.googleapis.com/v1/projects/'+projectId+'/messages:send';
  rows.forEach((r,i)=>{
    const token=String(r[0]||'');
    const active=r[3]===true || r[3]==='TRUE';
    if(!token || !active) return;
    const payload={message:{
      token:token,
      notification:{title:title,body:body},
      webpush:{fcm_options:{link:url||'https://swamiomtradinghub.com/'}}
    }};
    try {
      const response=UrlFetchApp.fetch(endpoint,{
        method:'post',contentType:'application/json',
        headers:{Authorization:'Bearer '+accessToken},
        payload:JSON.stringify(payload),muteHttpExceptions:true
      });
      const code=response.getResponseCode();
      if(code===404 || (code===400 && /registration-token-not-registered|invalid-registration-token/i.test(response.getContentText()))) {
        sh.getRange(i+2,4).setValue(false);
      } else if(code<200 || code>=300) {
        console.error('FCM send failed ('+code+'): '+response.getContentText());
      }
    } catch(err) { console.error('FCM push error: '+err.message); }
  });
}
