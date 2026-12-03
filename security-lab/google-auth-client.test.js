'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../ui.js'),'utf8');
const code=src.slice(src.indexOf('function normalizeUsernameKey('),src.indexOf('// Reserve names in Firestore'))+
 src.slice(src.indexOf('let googleSignInPending'),src.indexOf('async function submitUsernameAuth('));
const defer=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
function harness({displayName='',reserve,popup}={}){
 const logs={reserved:[],profiles:[],toasts:[],errors:[],signOut:0,popups:0};
 const user={uid:'guestTestAlpha123',displayName,email:'private@example.test',async updateProfile(p){logs.profiles.push(p.displayName);this.displayName=p.displayName;}};
 const auth={currentUser:user,async signInWithPopup(instance){logs.popups++;assert.equal(instance.params.prompt,'select_account');return popup?popup.promise:{user};},
 async signOut(){logs.signOut++;auth.currentUser=null;}};
 class Provider {setCustomParameters(p){this.params=p;}}
 const c=vm.createContext({isFirebaseReady:true,fbAuth:auth,currentUser:{uid:user.uid},firebase:{auth:{GoogleAuthProvider:Provider}},
 reserveUniqueUsername:async(uid,name)=>{logs.reserved.push(name);return reserve?reserve.promise:name;},
 releaseUsernameReservation:async()=>{},showAuthError:m=>logs.errors.push(m),showToast:m=>logs.toasts.push(m),
 updateAccountHeaderUI(){},closeAuthModal(){},refreshLeaderboard(){},console:{error(){}},localStorage:{removeItem(){}},LOCAL_CURRENT_USER_KEY:'test'});
 vm.runInContext(code,c);
 return {c,auth,logs,user};
}
test('missing or unusable Google names get a safe alias without publishing the email',async()=>{
 for(const displayName of ['', '你好', 'Yo', 'private@example.test']){
  const {c,logs}=harness({displayName});
  await c.signInWithGoogle();
  assert.match(logs.reserved[0],/^Komutan_[a-z0-9]+$/);
  assert.deepEqual(logs.profiles,logs.reserved);
  assert.ok(!logs.toasts.join(' ').includes('private'));
 }
});
test('double tap only opens one chooser',async()=>{
 const popup=defer(),{c,logs,user}=harness({popup,displayName:'Test User'});
 const ongoing=c.signInWithGoogle();await c.signInWithGoogle();
 popup.resolve({user});await ongoing;
 assert.equal(logs.popups,1);assert.equal(logs.toasts.length,1);
});
test('older Google reservation failure cannot sign a newly active account out',async()=>{
 const reserve=defer(),{c,auth,logs}=harness({reserve,displayName:'Test User'});
 const ongoing=c.signInWithGoogle();await new Promise(setImmediate);
 auth.currentUser={uid:'new-session-b'};reserve.reject(new Error('old session gone'));
 await ongoing;assert.equal(logs.signOut,0);assert.equal(logs.toasts.length,0);
});
