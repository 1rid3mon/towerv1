/* A two-gesture buffer for the relay's fixed 20 ms simulation. A gesture
 * expires quickly: a past guard must never fire after a tab resume. */
(function (root, factory) {
    'use strict';
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.RelayPilotInput=api;
})(typeof window==='undefined'?globalThis:window, function () {
    'use strict';
    const maxAge=110;
    function create(now=()=>performance.now()) {
        const pending=[];
        function dropStale(t) {
            while(pending.length && t-pending[0].at>maxAge)pending.shift();
        }
        return {
            push(action) {
                if(action!=='guard'&&action!=='break')return false;
                const at=now();dropStale(at);
                if(pending.some(entry=>entry.action===action)||pending.length>=2)return false;
                pending.push({action,at});return true;
            },
            next() {dropStale(now());return pending.shift()?.action??null;},
            clear() {pending.length=0;}
        };
    }
    return {create,maxAge};
});
