/* Original Lost Signal inventory miniatures. Pure SVG art, no game state or assets. */
(function(root,factory){
    'use strict';
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    if(root)root.StationArt=api;
})(typeof window!=='undefined'?window:globalThis,function(){
    'use strict';
    let serial=0;
    const hues={damage:'#fb6557',attackSpeed:'#ff9b50',range:'#55aaf4',critChance:'#b981ff',critMult:'#ef77d2',multishot:'#67d9ed',bounce:'#9b8aff',knockback:'#5de2c7',maxHp:'#62dc99',hpRegen:'#6df0a4',armor:'#8cc8b1',shield:'#59dcf2',lifesteal:'#e76189',thorns:'#e68c93',goldBonus:'#f4bd55',waveGold:'#ffe077',crystalChance:'#62e4ee',interest:'#e4ba67',part:'#d7a46e',crystal:'#69e4f2',credits:'#f5c561',crate:'#b6dded',ark:'#82c9ff',slow:'#91dbff',emp:'#b18bff',overload:'#ff9d5e',signal:'#f4dc8c'};
    const rare=['#a6bcc8','#66d19a','#6ab5ff','#bc8bff','#ffb765','#7ceee0','#ff8176','#ffe496'];
    const keys=Object.freeze([...Object.keys(hues),...Array.from({length:32},(_,i)=>'weapon_'+i)]);
    // Hand-drawn workshop hardware: the original Archive weapons differ by
    // silhouette before rarity tint or small detail.
    const fieldKit=Object.freeze([
        {edge:'M7 50L16 43L36 43L39 34L69 34L73 29L91 30L93 49L72 50L67 62L42 62L38 74L24 74L22 61L9 61Z',
         face:'M13 48H37L43 39H72L76 35H89V43H72L66 55H39L34 66H27L26 55H13Z',
         shadow:'M11 55H31L31 68H36L40 57H66L72 45H91L87 49H72L66 59H43L38 72H25L22 60H11Z',
         cuts:'M51 38H62V49H51ZM81 35H88V44H81Z', shine:'M17 46H34M44 37H68M76 33H87',
         accent:'M47 53H64M53 41H60', bolts:[[32,57],[69,45]]},
        {edge:'M12 56L26 44L41 45L48 32L81 14L92 23L89 37L58 55L53 72L40 83L23 76L13 68Z',
         face:'M18 57L29 49L44 51L53 36L79 20L86 23L85 32L56 49L48 68L39 77L25 71L18 65Z',
         shadow:'M26 53L38 58L43 71L38 77L26 71L18 64Z',
         cuts:'M71 31L78 27L82 32L75 36ZM40 52L56 43L58 46L43 57Z',shine:'M51 36L72 24M20 59L28 52',
         accent:'M49 44L70 31M77 22L86 22',bolts:[[34,63],[61,43]]},
        {edge:'M12 27L26 13L42 27L40 39L34 36L29 43L48 61L66 43L61 35L53 39L52 27L69 13L85 29L84 47L61 70L60 84H37L35 70L12 47Z',
         face:'M18 30L26 21L34 28L25 40L44 59L48 68L52 59L71 40L62 27L69 21L78 31L78 43L55 67L55 77H42L41 67L18 44Z',
         shadow:'M18 33L25 40L44 58L49 69V77H41V66L18 44ZM75 34L78 41L54 67L53 76H49L49 65L68 45Z',
         cuts:'M25 27L30 32L25 38L20 33ZM68 27L74 32L69 37L64 33ZM44 72H53V78H44Z',
         shine:'M20 29L26 22M69 22L77 30',accent:'M20 43L37 59M76 43L59 59',bolts:[[47,68]]},
        {edge:'M38 82L43 67L36 52L43 34L58 31L66 17L74 8L76 16L70 36L80 55L75 75L60 85L48 77L45 89Z',
         face:'M46 51L51 40L61 37L68 27L64 42L72 54L68 69L60 76L49 70L50 63Z',
         shadow:'M54 43L64 41L73 54L68 70L59 77L55 68L60 62Z',
         cuts:'M53 49L60 46L64 56L61 64L54 61Z',shine:'M49 43L56 38M64 28L72 13',
         accent:'M45 52L50 66M57 52L60 57',bolts:[[49,58],[64,69]]},
        {edge:'M10 21H86L91 34L81 50L60 54L57 63L63 70L57 86H39L33 70L39 63L35 54L14 50L5 35Z',
         face:'M15 26H81L85 33L76 44L55 47L51 57H44L39 47L20 44L11 33Z',
         shadow:'M19 43L34 43L42 57H53L62 43L77 42L78 46L61 51L54 64L58 72L54 81H43L39 72L44 64L36 52L18 47Z',
         cuts:'M20 33H36L40 39H25ZM60 33H76L72 39H56ZM44 72H53L52 78H46Z',shine:'M16 26H79',
         accent:'M44 42V50M52 42V50M45 67H52',bolts:[[17,38],[79,38],[47,61]]},
        {edge:'M15 31L30 30L34 19L74 17L89 29L87 55L72 67L56 65L49 78L22 77L11 63L7 47Z',
         face:'M16 36L36 34L40 25L71 23L82 30L81 50L68 59L52 57L45 70H25L15 61L12 48Z',
         shadow:'M12 53L26 60L41 59L52 50L65 51L81 45L81 53L67 60L51 58L44 71H25L15 62Z',
         cuts:'M27 39L39 38L39 45L27 47ZM50 31L65 29V39L50 41Z',shine:'M41 25L71 24L80 30M16 38L33 36',
         accent:'M52 47L74 43M27 53L39 50',bolts:[[21,56],[72,49]]},
        {edge:'M8 50L17 31L32 21L65 16L84 24L92 34L88 44L75 45L67 34L52 35L54 45L59 57L80 59L89 68L83 78L54 81L22 73Z',
         face:'M15 50L22 35L35 25L64 21L82 28L87 34L83 39L77 39L69 29L45 31L43 45L53 61L78 64L83 69L79 73L55 75L24 67Z',
         shadow:'M19 51L25 63L56 71L78 70L80 73L56 75L24 67Z',
         cuts:'M26 40L32 34L35 48L30 53Z',shine:'M25 34L35 26L63 20L81 27',
         accent:'M57 43L70 49L59 54M19 47L24 38',bolts:[[39,27],[56,69]]},
        {edge:'M15 75L8 61L19 48L25 47L24 30L32 18L40 13L49 27L58 11L70 21L70 33L83 27L89 40L82 55L71 58L70 74L55 85L31 83Z',
         face:'M21 71L15 61L23 53L31 52L31 32L37 23L40 21L48 36L59 20L63 24V41L79 34L83 40L77 50L65 54L64 70L52 78L32 77Z',
         shadow:'M19 59L32 64L60 61L66 56L65 70L53 78L32 77L21 71Z',
         cuts:'M36 47L45 44L49 50L47 58H39Z',shine:'M34 30L38 24M58 24L62 29M78 35L82 41',
         accent:'M35 54L43 61L55 59L61 50M33 69H53',bolts:[[27,62],[57,70]]},
        {edge:'M24 13L61 11L79 24L87 42L84 66L71 82L43 87L22 76L10 57L10 34Z M29 35L25 49L31 62L43 67L58 64L66 53L65 40L57 33L42 30Z',
         face:'M26 18L59 17L74 27L81 43L78 63L68 76L43 81L25 71L17 54L17 35Z M29 32L23 48L28 63L43 71L60 68L69 54L68 38L59 29L41 25Z',
         shadow:'M17 54L25 71L43 81L67 76L76 65L66 70L44 75L27 65L20 50Z',
         cuts:'M70 36L75 36L78 46L73 47ZM31 70L41 76L39 79L29 74Z',shine:'M19 31L27 19L51 17',
         accent:'M30 31L42 25L58 29M69 54L60 68L49 70', bolts:[[20,43],[72,59],[58,21]]},
        {edge:'M8 61L15 56L15 41L22 33L27 33V26L34 20L41 24V36H46V27L53 21L61 26V36H67V27L74 22L80 27V43L87 48L91 62L89 72L17 76L8 70Z',
         face:'M15 64L21 59V44L26 39H32V28L36 26L37 43H51V30L55 27L56 43H71V30L75 28V47L82 51L85 61L82 66L18 69Z',
         shadow:'M16 65L26 61L78 57L87 62L86 70L17 74L11 69Z',
         cuts:'M24 51L31 50L31 57L24 59ZM75 49L79 49L82 55L75 56Z',shine:'M22 43L26 40M36 27V39M54 28V39M75 29V43',
         accent:'M31 48L41 47M50 46L60 45M68 44L76 44M27 64L43 63M58 61L73 60',bolts:[[20,66],[80,63]]},
        {edge:'M46 8L58 13L62 26L76 20L89 29L87 41L75 48L87 58L85 72L73 78L59 69L54 86L42 89L34 82L33 68L21 73L9 65L8 52L21 44L10 34L16 20L29 19L39 27L39 15Z',
         face:'M45 17L53 18L55 31L69 31L77 27L82 32L80 38L66 44L68 55L80 61L79 68L73 71L61 62L53 64L48 81L42 82L39 76L40 62L30 60L22 66L15 63V56L31 49L30 42L18 33L22 26L28 26L38 35L45 30Z',
         shadow:'M24 64L36 53L46 57L47 68L42 81L39 76L40 62L30 60ZM59 49L68 52L79 64L79 68L74 71L60 63Z',
         cuts:'M39 41L47 36L57 40L60 51L53 59L42 58L36 50Z',shine:'M20 31L25 27M45 20L47 16M77 29L82 32',
         accent:'M42 47L48 43L55 47L52 53L45 53Z',bolts:[[36,41],[62,56],[49,34]]},
        {edge:'M56 8L73 20L74 12L83 17L85 31L79 46L71 42L65 62L55 63L44 80L25 88L14 84L22 75L13 71L19 57L31 51L31 39L44 31Z',
         face:'M56 15L68 24L68 39L62 54L52 57L39 76L26 82L22 80L30 71L22 68L26 59L38 54L38 43L49 36Z',
         shadow:'M26 69L38 62L56 43L66 28L68 39L62 53L52 57L40 75L26 81L22 80L30 71Z',
         cuts:'M78 21L81 23L81 33L77 39L74 35Z',shine:'M58 17L64 23M40 43L52 35',
         accent:'M31 70L49 51L60 32M72 34L79 28',bolts:[[37,56],[62,48]]},
        {edge:'M12 37L24 24L47 23L62 12L79 12L87 20L87 37L79 47L69 42L68 31L49 43L39 56L45 67L64 70L76 62L88 65L89 76L77 86L42 87L26 80L19 65L13 63Z',
         face:'M19 39L28 31L50 30L64 19L77 18L81 22L81 34L77 40L73 37V25L62 27L45 39L32 55L38 72L42 78L75 79L83 73V69L78 69L67 75L43 74L38 69L34 57L26 60L24 56L20 57Z',
         shadow:'M19 53L29 49L29 61L35 77L44 83L76 82L86 75L77 85L43 85L27 79L20 64L14 62Z',
         cuts:'M32 34H42L35 42H27ZM50 72H59V78H50Z',shine:'M22 38L29 32L41 32M64 20L75 19',
         accent:'M44 41L59 30M45 79H67',bolts:[[23,43],[39,76],[77,32]]},
        {edge:'M35 77L24 67L23 54L8 46L9 33L22 26L26 16L39 12L51 18L66 10L78 14L86 25L81 43L91 52L86 61L72 59L63 68L65 79L56 88L41 89Z M39 38L36 49L49 56L61 50L66 38L59 29L49 29Z',
         face:'M35 69L29 61L29 51L15 43L15 37L27 34L32 22L39 18L51 25L67 17L76 20L79 27L73 45L84 53L83 55L70 51L57 63L59 77L54 82L44 82Z M35 35L31 49L46 61L64 54L72 37L62 24L48 23Z',
         shadow:'M29 53L33 59L37 72L45 78L54 78L59 73L58 79L54 82L44 82L35 70L29 62Z',
         cuts:'M16 38L22 35L28 39L24 43Z',shine:'M32 23L39 19L49 24M64 18L74 19',
         accent:'M32 36L39 29M62 27L69 37L63 51M32 55L41 63',bolts:[[35,66],[73,28]]},
        {edge:'M43 8L55 15L58 34L75 34L87 42L91 61L78 75L61 79L48 89L35 86L25 77L13 74L7 62L10 46L24 36L36 38L38 17Z',
         face:'M43 16L49 19L52 43L70 40L80 46L85 59L74 69L59 72L47 83L38 80L29 70L17 68L13 61L15 50L26 43L41 46Z',
         shadow:'M13 59L19 62L30 64L42 77L54 75L61 67L75 65L84 57L85 59L74 69L59 72L48 81L38 79L29 70L17 68Z',
         cuts:'M38 52L50 47L60 53L61 62L48 69L37 63ZM68 48L77 48L79 54L70 57Z',shine:'M44 19L47 22M18 50L26 45M69 42L78 45',
         accent:'M46 54L41 59L45 63L53 58L57 58M46 25L49 39',bolts:[[29,52],[70,62]]},
        {edge:'M13 65L23 52L14 42L16 29L30 20L46 23L54 15L70 11L84 21L86 37L76 46L89 52L89 68L71 78L54 75L38 87L22 82Z',
         face:'M21 66L31 52L21 40L22 33L32 26L48 30L59 20L69 17L78 23L80 34L67 48L82 55L83 64L71 71L53 67L37 80L26 77Z',
         shadow:'M22 61L34 62L44 54L53 56L68 63L82 57L83 64L71 71L53 67L37 80L26 77L21 67Z',
         cuts:'M28 36L36 31L44 35L45 42L37 48L31 43ZM59 27L65 23L73 26L74 33L68 39L60 37Z',
         shine:'M23 34L32 28L44 31M60 19L69 17L77 23',
         accent:'M30 67L40 61L48 55L53 47M56 40L66 33M57 56L68 60L77 57',bolts:[[30,71],[52,36],[71,66]]}
    ]);
    function svg(key,options={}){
        const weapon=/^weapon_(\d+)$/.exec(String(key));
        const requested=weapon ? Number(weapon[1]) : 0;
        const isFitting=weapon&&requested>=16&&requested<=31&&key==='weapon_'+requested;
        const number=weapon?Math.min(15,Math.max(0,requested)):0;
        const color=/^#[\da-f]{6}$/i.test(options?.color)?options.color:(weapon?rare[Math.floor((isFitting?requested-16:number)/2)]:(Object.prototype.hasOwnProperty.call(hues,key)?hues[key]:hues.crate));
        const id='lsa'+(++serial),m=`url(#${id}m)`,dark=`url(#${id}d)`,glow=`url(#${id}g)`,light=`url(#${id}l)`;
        const p=(d,fill=m,stroke='#111c2a',width=1.4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
        const rect=(x,y,w,h,fill=m,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="#162434" stroke-width="1.2"/>`;
        const circle=(x,y,r,fill=glow,stroke='#c0dce7',width=1.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
        const line=(d,stroke='#b7ced9',width=1.4)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
        const bolts=(points)=>points.map(([x,y])=>circle(x,y,1.5,'#c9d8dd','#324858',.7)).join('');
        const vents=(x,y,count=4)=>Array.from({length:count},(_,i)=>rect(x+i*5,y,2.5,9,'#0b1827',.6)).join('');
        const pad=()=>p('M26 70L48 60L72 71L67 80L45 87L23 78Z',dark)+p('M26 70L48 60L72 71L46 81L23 74Z',m)+line('M26 75L45 82L67 75',color,2);
        let art='';
        const isFieldKit=weapon&&requested===number&&number<fieldKit.length;
        function salvagedFitting(index){
            const h=fieldKit[index];
            const finish=['#b58563','#a89b80','#96a99d','#af9f83','#bec2ad','#a19486','#b7a082','#a9a69a',
                '#9eaeab','#b57c69','#c2b58e','#a8b1ac','#bcb098','#a6a096','#b5b0a1','#aeb09f'][index];
            return p(h.edge,'#263035','#11181b',3.6)+p(h.face,finish,'#493b33',1.7)+
                p(h.shadow,'#384143','#252b2d',1.1)+p(h.cuts,'#172122','#271e1a',1.2)+
                line(h.shine,'#e2d7b9',1.7)+line(h.accent,color,2.9)+bolts(h.bolts);
        }
        function cannon(index){
            const family=Math.floor(index/2),odd=index%2;
            const body=p(odd?'M16 55L26 37L51 32L70 47L64 66L40 78L19 68Z':'M18 52L29 39L56 36L72 50L61 70L36 77L18 66Z',m)+p('M19 61L38 68L62 58L61 70L36 77L19 68Z',dark)+rect(27,49,17,13,glow,3)+bolts([[24,57],[52,43],[56,66]]);
            let barrel='';
            if(family===0)barrel=p(odd?'M43 43L63 17L73 20L78 31L57 55Z':'M43 44L66 16L77 20L82 29L58 56Z',m)+p('M59 29L67 19L76 23L69 33Z',dark)+p('M47 44L63 25L67 29L52 49Z',color)+line('M63 18L76 22L81 29','#e2e7df',2)+rect(25,66,7,14,dark);
            if(family===1)barrel=p('M38 45L52 15L60 14L60 34L72 14L81 17L66 52Z',dark)+p('M43 42L55 18L58 19L52 41L75 20L78 22L61 49Z',light)+line('M54 22L58 32L67 25L71 33',color,3)+circle(52,48,6,glow);
            if(family===2)barrel=p('M40 46L63 18L76 20L83 30L62 58Z',dark)+p('M47 44L66 22L75 25L77 30L58 52Z',m)+[0,1,2].map(i=>line(`M${49+i*6} ${43-i*7}L${60+i*6} ${48-i*7}`,color,3)).join('')+p(odd?'M26 37L23 22L39 30L43 40Z':'M24 40L16 29L34 31L41 40Z',m);
            if(family===3)barrel=p('M39 46Q28 20 47 13L56 17Q40 27 49 40L64 43Q79 30 69 19L77 15Q96 33 68 57Z',m)+line('M43 18Q33 33 45 45M76 21Q85 37 66 50',color,3)+p('M45 46L64 23L69 28L58 52Z',light)+circle(54,48,6,glow);
            if(family===4)barrel=p('M37 45L50 23L73 16L84 29L77 46L59 60Z',dark)+p('M45 42L55 28L71 24L77 32L69 45L55 52Z',m)+circle(61,37,10,dark)+circle(61,37,6,glow)+[0,1,2].map(i=>line(`M${36+i*5} ${51+i*4}L${46+i*5} ${39+i*4}`,color,2.5)).join('');
            if(family===5)barrel=p('M36 49L37 25L48 29L52 12L62 24L76 15L75 31L87 33L73 48L60 61Z',m)+p('M44 43L54 23L61 31L73 26L69 40L77 37L59 53Z',light)+circle(57,42,8,glow)+line('M42 28L45 39M76 20L70 32',color,2);
            if(family===6)barrel=p('M38 47L52 17L72 12L83 22L81 38L68 46L70 31L64 25L56 36L57 55Z',m)+p('M53 20L71 16L78 23L76 32L68 29L64 22L59 31Z',color)+circle(49,48,9,dark)+circle(49,48,5,glow)+line('M29 58L39 54L44 60L54 56',color,2);
            if(family===7)barrel=p('M32 42L38 25L47 29L57 10L67 23L80 20L85 36L68 59L48 63Z',dark)+p('M42 41L48 30L57 17L62 30L75 26L78 35L62 51Z',m)+p('M53 30L58 20L62 34L74 31L63 42L63 51L55 45L46 46Z',light)+line('M37 43L43 49L37 57M71 45L66 53L71 58',color,3)+circle(58,38,4,'#faffff');
            const detail=odd?line('M22 62L29 65M23 67L28 69',color,2)+p('M35 74L38 85L47 82L46 72Z',dark):rect(19,53,7,8,dark);
            return body+barrel+detail;
        }
        // Calibrated fittings use large silhouettes first, then machinery and one status accent.
        function fitting(index) {
            const alloy='#93a9b4', ink='#0b1724', edge='#d9e9ec';
            const stud=(x,y)=>circle(x,y,2.3,alloy,ink,1.4);
            const bright=(d)=>line(d,edge,1.6);
            const power=(d,width=3)=>line(d,color,width);
            const slot=(x,y,w,h)=>rect(x,y,w,h,glow,2);
            switch(index) {
                case 16: // Folding survey dish: thin raised lip, open scoop, offset leg.
                    return p('M18 76L37 70L68 74L73 83L48 89L18 83Z',m)+p('M36 72L40 46L54 47L59 76Z',dark)+
                        p('M14 27C21 11 51 14 74 31L79 44C64 67 35 61 14 27Z',m)+
                        p('M14 27C31 11 64 18 74 31C67 48 35 46 14 27Z',dark)+
                        power('M19 27Q39 41 65 32',2)+p('M46 35L60 14L66 17L52 38Z',light)+circle(63,16,3.8,glow)+
                        bright('M15 26Q38 13 66 25')+stud(27,80)+stud(65,79);
                case 17: // Salvaged hull slab: shield profile and heavy side flange.
                    return p('M22 16L62 11L77 23L78 54L54 83L36 88L19 75L14 47Z',dark)+
                        p('M24 19L62 14L71 27L70 50L48 76L35 80L20 70L18 45Z',m)+
                        p('M29 25L58 22L63 30L62 49L46 69L36 72L27 64L24 45Z',alloy)+
                        p('M29 37L56 31L55 47L42 62L31 57Z',dark)+power('M31 40L56 34',3)+
                        bright('M25 20L61 16M20 45L24 22')+stud(29,31)+stud(65,31)+stud(34,68)+stud(56,61);
                case 18: // Open bearing flywheel: off-axis rim and spoke gaps.
                    return p('M24 63L43 54L69 61L77 74L48 86L23 78Z',dark)+
                        p('M22 62L30 31L52 17L72 25L79 51L65 69L44 76Z',m)+
                        circle(49,47,23,dark,alloy,2)+
                        [0,120,240].map(angle=>`<g transform="rotate(${angle} 49 47)">${p('M47 44L53 26L62 29L58 40L52 49Z',light)}${power('M54 31L51 40',2)}</g>`).join('')+
                        circle(49,47,8,m,edge,1.5)+circle(49,47,4,glow)+bright('M31 31L47 21L58 22')+stud(28,59)+stud(68,60);
                case 19: // Flat compaction head: one wide comb, raised eccentric shaft.
                    return p('M39 21L54 13L66 20L65 46L45 57L32 45Z',dark)+
                        p('M39 21L54 13L62 20L47 30Z',m)+rect(44,28,12,23,m,2)+
                        p('M13 52L34 37L66 40L84 54L81 71L58 84L19 77Z',m)+
                        p('M16 62L47 68L81 56L80 72L57 84L19 77Z',dark)+
                        [0,1,2,3].map(i=>p(`M${21+i*9} ${65+i}l5 1v13l-5 -1z`,alloy)).join('')+
                        slot(36,48,22,7)+bright('M15 52L33 40L65 42')+stud(23,55)+stud(74,57);
                case 20: // Stepped bulkhead: double-sided braces and one large horizontal truss.
                    return p('M16 31L29 18L66 18L82 30L81 69L67 81L27 81L14 69Z',dark)+
                        p('M23 32L31 23L63 23L74 33L73 66L65 74L31 74L23 64Z',m)+
                        p('M30 35L63 35L67 39L65 61L60 66L33 66L28 61Z',ink)+
                        p('M29 40L63 58L61 65L29 48ZM63 41L64 49L33 65L30 60Z',alloy)+
                        power('M32 32H62',3)+p('M17 43L24 47V62L16 57ZM74 44L81 40V56L74 61Z',m)+
                        stud(24,35)+stud(73,35)+stud(26,69)+stud(70,69);
                case 21: // Twin periscope: forked telescopic eyepieces and narrow vertical mast.
                    return p('M27 76L44 68L64 70L72 79L51 87L30 84Z',dark)+
                        p('M43 42L55 41L58 74L44 80L39 70Z',m)+
                        p('M15 42L24 21L33 18L47 25L42 51L32 55Z',m)+
                        p('M49 33L57 13L66 11L81 18L76 48L65 52Z',m)+
                        p('M24 22L39 29L44 26L34 18Z',alloy)+p('M57 13L73 21L79 18L66 11Z',alloy)+
                        circle(33,40,8,dark)+circle(33,40,4.8,glow)+circle(66,34,8,dark)+circle(66,34,4.8,glow)+
                        power('M45 57L53 54M45 64L54 61',2)+stud(34,78)+stud(64,77);
                case 22: // Tri-prong pulse node: exposed core in a three-arm fork.
                    return p('M42 70L56 68L63 78L53 86L38 84L30 78Z',dark)+
                        p('M45 59L29 62L12 48L14 31L23 25L23 43L36 51L42 46L40 22L48 12L58 16L53 32L56 45L63 47L74 38L76 22L84 30L84 47L70 63L54 66Z',m)+
                        p('M37 57L41 45L52 41L63 49L60 62L50 70L39 66Z',dark)+
                        p('M41 55L49 47L57 52L56 60L50 65L43 62Z',glow)+
                        power('M22 34L21 43L33 52M76 34L75 42L65 51M47 23L48 38',2.5)+
                        bright('M15 32L20 28M42 23L48 13M77 23L83 29');
                case 23: // Paired drive pistons: two contrasting diagonals and a bridge between.
                    return p('M21 55L47 53L74 42L84 54L62 79L42 83L17 72Z',dark)+
                        p('M20 49L35 20L47 22L51 32L36 64L25 69L16 62Z',m)+
                        p('M52 32L62 14L75 16L81 25L68 53L57 60L47 53Z',m)+
                        p('M24 47L36 25L43 26L31 50Z',light)+p('M56 32L64 19L73 20L65 37Z',light)+
                        p('M29 56L44 50L52 53L56 64L41 74L29 69Z',m)+
                        power('M42 58L47 55M45 63L50 60M22 53L29 56M52 40L63 43',2.3)+
                        stud(24,62)+stud(63,47)+stud(42,68);
                case 24: // Interference ring: deliberately empty center and a small off-axis probe.
                    return p('M31 78L46 66L67 70L75 82L50 88L29 85Z',dark)+
                        p('M41 66L40 51L56 48L61 72L48 77Z',m)+
                        p('M16 32C18 17 36 11 58 14C77 16 86 30 81 46C77 62 55 67 35 62C22 57 13 47 16 32Z M28 34C25 43 32 50 43 53C57 56 67 49 70 41C74 31 63 24 51 24C40 23 31 26 28 34Z',m)+
                        bright('M19 28Q31 12 57 16Q72 18 79 27')+
                        power('M25 35Q23 48 42 54M48 54Q63 54 70 44',3)+
                        p('M51 40L68 27L75 31L57 44Z',light)+circle(53,43,4.8,glow)+stud(31,22)+stud(74,49);
                case 25: // Corner shield frame: broad guarded cavity and load-bearing diagonal legs.
                    return p('M22 20L67 17L80 26L83 63L68 77L26 79L12 65L13 34Z',dark)+
                        p('M20 30L33 20L31 34L24 41L24 58L35 69L19 69L14 60L15 39Z',m)+
                        p('M65 20L77 27L81 36L79 62L68 75L56 73L67 62L69 35L59 26Z',m)+
                        p('M26 43L36 33L58 33L68 43L63 58L46 69L30 59Z',alloy)+
                        p('M36 42L56 42L61 47L57 55L46 61L35 55L32 47Z',glow)+
                        power('M46 44V59M38 51H54',2.7)+bright('M18 31L31 22M69 20L77 27')+
                        stud(21,39)+stud(72,32)+stud(24,66)+stud(72,62);
                case 26: // Axial turbine: recognizable asymmetric intake, exhaust fins and copper cage.
                    return p('M32 63L61 56L75 64L78 77L48 88L21 76Z',dark)+
                        p('M23 37L37 25L68 24L81 37L81 53L64 69L31 69L20 57Z',m)+
                        p('M56 35L71 22L80 22L77 32L70 39ZM62 49L80 37L87 37L84 50L73 58ZM53 63L73 56L81 56L75 68L60 73Z',alloy)+
                        circle(39,49,20,dark,edge,1.1)+
                        [0,90,180,270].map(angle=>`<g transform="rotate(${angle} 39 49)">${p('M38 48Q46 37 52 43L49 49L42 53Z',light)}</g>`).join('')+
                        circle(39,49,5,m,edge,1.2)+power('M60 44L70 39M63 55L76 49',2.5)+stud(26,64)+stud(60,64);
                case 27: // Copper coil wedge: a tall broken-outline housing with alternating arcs.
                    return p('M14 59L36 46L74 46L84 59L70 77L28 84L15 75Z',dark)+
                        p('M17 59L40 22L71 15L83 34L73 59L41 77L16 72Z',m)+
                        p('M23 56L43 28L68 22L77 36L68 55L40 70L23 68Z',ink)+
                        p('M31 57L50 34L61 30L72 37L67 47L42 63Z',glow)+
                        power('M32 55L38 60M39 47L45 54M46 39L54 47M56 34L64 42',3.1)+
                        bright('M17 59L41 23L69 17')+stud(23,67)+stud(69,53)+stud(74,38);
                case 28: // Horizon spire: antenna teeth, sharp cant, narrow pyramid pedestal.
                    return p('M25 80L45 67L68 75L75 84L52 90L28 87Z',dark)+
                        p('M44 70L37 42L50 28L61 37L57 54L64 75L52 83Z',m)+
                        p('M37 45L50 15L61 10L74 18L58 48L53 49L58 33L54 29L44 48Z',alloy)+
                        p('M23 26L31 20L45 21L39 28L28 32Z',dark)+p('M59 43L70 37L82 38L76 45L63 49Z',dark)+
                        power('M25 28L39 24M66 44L77 40M49 58L55 57M50 66L57 64',2.3)+
                        circle(64,19,4,glow)+bright('M50 16L61 11L71 18')+stud(35,82)+stud(66,81);
                case 29: // Containment vault: heavy cubic face with two exterior clasp arms.
                    return p('M18 31L47 17L76 27L83 43L81 72L52 85L22 75L14 62Z',dark)+
                        p('M18 31L48 19L75 30L49 44Z',m)+p('M18 35L48 46L48 79L22 71L16 60Z',m)+
                        p('M51 46L78 33L80 65L51 79Z',m)+p('M26 49L43 55L43 70L26 64Z',ink)+
                        p('M56 49L72 41L73 62L56 70Z',ink)+p('M59 51L68 46L69 59L59 65Z',glow)+
                        p('M24 33L27 28L31 29L32 42L28 48L23 46Z',alloy)+p('M66 33L71 28L75 30L75 44L70 50L66 48Z',alloy)+
                        power('M29 55L40 59M29 61L40 65',2.2)+bright('M19 31L48 20L75 30')+stud(53,74)+stud(76,64);
                case 30: // Paired sweep vanes: distinctly horizontal tips, swept proportions and small hub.
                    return p('M36 73L47 65L67 68L73 77L57 87L42 85Z',dark)+
                        p('M12 46L17 34L41 38L51 45L69 26L88 17L85 34L70 52L60 61L54 70L38 69L30 58Z',m)+
                        p('M17 36L41 40L50 47L39 50L19 44Z',alloy)+
                        p('M57 47L70 29L86 20L82 33L67 49Z',light)+
                        p('M33 55L49 45L64 48L65 59L55 70L40 67Z',dark)+
                        power('M23 43L38 47M71 35L80 28M59 53L55 60',3)+
                        circle(48,57,7,glow)+stud(38,60)+stud(61,54);
                case 31: // Bright core: upright central faceted prism caged by two articulated jaws.
                    return p('M17 67L42 56L70 61L83 74L69 84L44 87L15 78Z',dark)+
                        p('M40 64L36 37L49 14L63 23L68 41L57 64L47 73Z',light)+
                        p('M49 14L54 40L63 23L68 41L57 64L54 40L47 73L40 64L36 37Z',glow)+
                        p('M15 56L18 35L29 24L35 31L29 47L32 61L43 71L36 80L23 74Z',m)+
                        p('M60 75L68 62L72 49L67 35L72 27L82 35L86 51L82 68L71 81Z',m)+
                        power('M23 40L21 53L27 65M77 37L82 50L78 63',3.6)+
                        bright('M48 16L52 38L64 42M53 40L48 66')+stud(30,70)+stud(73,71)+stud(28,31);
                default: return '';
            }
        }
        if(weapon)art=isFieldKit?salvagedFitting(number):isFitting?fitting(requested):cannon(number);
        else switch(key){
            case 'damage':art=cannon(4);break;
            case 'attackSpeed':art=p('M21 57L33 41L64 39L76 55L63 74L35 79L19 69Z',m)+p('M31 48L47 15L58 18L43 55Z',m)+p('M48 52L66 18L77 23L60 61Z',m)+p('M47 15L58 18L55 26L44 22Z',dark)+p('M66 18L77 23L73 30L63 25Z',dark)+line('M36 44L43 29M54 49L62 34',color,4)+vents(32,61,5)+line('M19 43L25 35M15 36L21 28',color,2);break;
            case 'range':case 'signal':art=pad()+p('M43 70L44 48L53 44L56 70Z',m)+p('M23 25Q16 54 52 60Q80 48 74 22L49 43Z',m)+p('M23 25Q41 60 74 22Q53 15 23 25Z',dark)+line('M25 27Q48 47 71 24M30 26L50 39L65 24','#7595a6',1.5)+p('M47 41L51 14L56 17L53 43Z',light)+circle(53,16,3,light)+line('M64 9Q82 15 84 34M65 16Q76 20 77 32',color,2);break;
            case 'critChance':art=p('M24 28L56 20L78 41L71 70L40 82L19 58Z',m)+p('M24 43L41 30L66 36L72 54L59 72L37 74L24 59Z',dark)+circle(48,51,20,'#142232','#96abc0',2)+circle(48,51,15,glow)+circle(48,51,7,'#231f3a',color,2)+line('M48 30V39M48 63V72M27 51H36M60 51H69','#f6dfff',2)+bolts([[29,31],[68,40],[37,76]]);break;
            case 'critMult':art=p('M20 34L34 20L66 20L79 35L73 65L50 83L27 66Z',m)+p('M29 37L42 29L64 34L67 56L51 70L35 57Z',dark)+p('M50 26L40 49L50 48L43 68L65 42L54 43L62 26Z',light)+line('M24 36L29 57M72 35L69 54',color,3)+bolts([[35,24],[66,25],[50,77]]);break;
            case 'multishot':art=pad()+circle(48,55,22,m)+[[-20,0],[0,-10],[20,0]].map(([x,y])=>`<g transform="translate(${x} ${y})">${p('M42 49L42 23L54 23L56 49Z',m)}${rect(44,20,9,9,dark)}${line('M47 31V43',color,3)}</g>`).join('')+p('M32 55L48 44L64 55L61 69L48 76L35 69Z',dark)+circle(48,59,7,glow);break;
            case 'bounce':case 'ark':art=p('M22 62L37 41L64 39L76 60L62 76L36 81Z',m)+p('M32 47L30 22L40 17L44 40L57 40L61 17L72 22L68 48Z',m)+line('M38 25L47 33L53 23L62 32',color,4)+circle(48,58,11,dark)+circle(48,58,6,glow)+bolts([[27,65],[66,65]]);break;
            case 'knockback':case 'emp':art=pad()+p('M33 64L31 35L40 25L62 27L69 41L65 66Z',m)+circle(48,46,18,dark)+circle(48,46,12,glow)+circle(48,46,6,'#e1ffff')+line('M22 24Q6 45 22 65M76 24Q91 45 76 65',color,3)+line('M28 31Q17 45 28 59M70 31Q80 45 70 59',color,1.7);break;
            case 'maxHp':art=pad()+p('M31 22L62 22L73 35L73 61L61 73L34 73L22 61L22 35Z',m)+p('M32 29L61 29L66 38L66 58L58 65L37 65L29 57L29 38Z',dark)+rect(35,33,26,28,glow,5)+line('M48 39V55M40 47H56','#e6fff1',5)+p('M23 36L15 39L15 59L23 62Z',m)+p('M72 36L80 39L80 59L72 62Z',m)+bolts([[31,27],[63,27],[30,65],[64,65]])+line('M38 22H56','#f1fff7',2);break;
            case 'armor':art=p('M19 30L34 16L48 23L62 16L78 30L72 68L49 84L25 68Z',m)+p('M25 34L39 28L48 33L58 28L71 34L66 60L48 73L31 61Z',dark)+p('M30 35L40 31L48 36L56 31L66 35L60 52L48 60L36 52Z',glow)+p('M29 63L48 74L67 63L64 69L49 79L32 70Z','#465e67')+line('M23 33L27 55M73 33L69 55','#deedf0',2)+bolts([[28,29],[68,29],[49,77]]);break;
            case 'hpRegen':art=pad()+`<g transform="rotate(28 48 43)">${rect(36,21,25,43,m,5)}${rect(39,30,19,22,glow,2)}${rect(33,19,31,8,dark)}${rect(40,59,17,9,dark)}${p('M45 68L52 68L50 83L47 83Z','#c6dbe1')}${line('M44 34V48M41 41H55','#effff8',4)}${line('M38 27V53','#e2fff4',2)}</g>`+circle(69,66,9,glow)+line('M69 61V71M64 66H74','#effff7',2);break;
            case 'shield':art=pad()+p('M27 27L48 17L70 27L67 58L48 75L30 59Z',m)+p('M33 31L48 24L64 31L61 54L48 65L36 55Z',glow)+p('M48 25L48 63L36 54L33 32Z','#d1f9ff33','none')+p('M39 40L48 35L57 40L56 51L48 58L40 51Z',dark)+circle(48,46,5,light)+line('M21 28L19 48L25 65M76 29L78 49L71 65',color,2);break;
            case 'lifesteal':art=pad()+p('M35 21L61 21L69 36L65 65L48 76L31 65L27 37Z',m)+p('M38 29L58 29L62 39L58 61L48 68L38 61L34 40Z',dark)+p('M48 31C43 40 38 45 39 51C40 64 59 64 59 51C59 45 53 38 48 31Z',glow)+line('M43 48Q41 55 47 57','#ffe0e9',2)+p('M27 37L16 35L17 54L31 57Z',m)+p('M68 37L80 35L79 54L65 57Z',m);break;
            case 'thorns':art=p('M16 23L34 29L47 12L59 28L80 23L73 43L85 55L69 61L64 78L48 73L31 80L27 61L12 54L23 43Z',m)+p('M32 32L48 26L65 34L62 57L48 68L33 57Z',dark)+p('M37 38L48 33L59 39L56 54L48 59L40 53Z',glow)+line('M47 15L48 24M17 25L28 33M79 25L68 34','#e7cace',2);break;
            case 'goldBonus':case 'credits':art=[0,1,2].map(i=>`<g transform="translate(${i*9} ${-i*11})">${p('M18 57L40 48L62 57L62 68L40 78L18 68Z',dark)}${p('M18 57L40 48L62 57L40 68Z',glow)}${line('M22 58L40 65L57 58','#ffeac4',1.3)}${p('M34 56L40 53L47 56L40 59Z','#fff3bb')}</g>`).join('');break;
            case 'waveGold':art=pad()+p('M31 29L47 17L66 29L65 57L48 69L31 57Z',m)+p('M36 33L48 25L60 33L59 53L48 61L37 53Z',glow)+p('M48 30L51 39L61 40L54 46L56 56L48 51L41 56L43 46L36 40L45 39Z','#fff0b3')+p('M31 53L22 77L37 72L42 81L47 68Z',dark)+p('M64 53L73 76L58 72L55 81L49 68Z',dark);break;
            case 'crystalChance':art=pad()+p('M26 33L37 21L61 21L74 33L67 47L32 47Z',m)+p('M39 44L60 44L56 69L48 82L42 69Z',dark)+[0,1,2].map(i=>line(`M${40+i} ${48+i*7}L${58-i} ${43+i*7}`,color,4)).join('')+rect(36,26,26,10,glow)+bolts([[30,36],[68,36]])+p('M74 60L85 54L89 67L80 80L70 71Z',glow);break;
            case 'interest':art=p('M20 30L37 19L73 24L79 36L76 69L59 81L22 74Z',dark)+p('M22 30L58 35L58 80L22 74Z',m)+p('M59 35L76 27L76 68L59 80Z','#38505d')+rect(27,39,26,28,dark)+circle(40,53,9,glow)+line('M40 47V59M34 53H46','#fff0c1',2)+rect(63,40,7,18,glow)+bolts([[27,34],[52,37],[27,70],[52,74]]);break;
            case 'crystal':art=p('M45 10L70 29L78 55L52 86L26 70L19 42Z',dark)+p('M45 10L55 37L70 29Z','#e3fcff')+p('M45 10L55 37L32 44L19 42Z',light)+p('M55 37L78 55L52 86Z',glow)+p('M55 37L32 44L26 70L52 86Z',color)+p('M19 42L32 44L26 70Z','#27738f')+line('M45 13L54 37L74 54M54 37L51 81','#e9ffff',1.4);break;
            case 'part':art=p('M30 19L60 16L78 34L80 61L60 81L33 80L15 61L16 36Z',dark)+p('M30 15L60 12L78 30L79 56L60 75L33 75L15 56L16 31Z',m)+p('M31 21L58 18L71 32L72 53L57 67L35 67L22 53L23 34Z',glow)+p('M39 31L55 30L64 42L60 56L44 61L32 49L32 38Z',dark)+p('M40 35L52 34L59 43L56 53L45 56L36 47L36 40Z','#081421')+line('M19 32L31 19L59 16','#e0d3c3',2)+bolts([[28,29],[66,31],[29,59],[63,59]]);break;
            case 'slow':art=pad()+p('M34 20L62 20L68 30L61 45L68 61L61 71L35 71L28 61L36 45L28 30Z',m)+p('M37 29L59 29L50 44L59 61L37 61L46 44Z',glow)+line('M35 25H62M34 66H62','#d7f7ff',2)+line('M18 32L13 43L18 54M78 32L83 43L78 54',color,2);break;
            case 'overload':art=pad()+p('M28 29L40 18L63 22L74 36L65 67L43 76L26 59Z',m)+p('M37 32L58 28L66 39L59 59L44 65L35 54Z',dark)+p('M51 24L39 47L50 45L44 67L66 39L54 42L62 24Z',light)+vents(30,61,3)+line('M25 20L20 14M73 24L80 19M78 53L86 56',color,3);break;
            default:art=p('M18 31L47 17L78 30L78 66L49 82L18 67Z',dark)+p('M18 31L47 17L78 30L49 46Z',m)+p('M18 34L48 48L48 79L18 65Z',m)+p('M50 48L78 33L78 65L50 79Z','#385363')+p('M29 25L58 39L58 72L65 68L65 36L37 21Z',glow)+rect(29,49,11,13,dark)+line('M21 37L21 62L43 73','#809ba7',1.5)+bolts([[23,43],[42,53],[23,60],[42,69]]);break;
        }
        const footing=isFieldKit?'':`<circle cx="48" cy="48" r="45" fill="url(#${id}a)"/><ellipse cx="48" cy="82" rx="30" ry="7" fill="#030b15" opacity=".6"/>`;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false" data-station-art="${keys.includes(key)?key:'crate'}"><defs><linearGradient id="${id}m" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#a3b6c0"/><stop offset=".24" stop-color="#657d8a"/><stop offset=".55" stop-color="#354d60"/><stop offset="1" stop-color="#1b2d40"/></linearGradient><linearGradient id="${id}d" x2=".7" y2="1"><stop stop-color="#24364a"/><stop offset="1" stop-color="#091524"/></linearGradient><linearGradient id="${id}g" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f0fcff"/><stop offset=".22" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".35"/></linearGradient><linearGradient id="${id}l" x2=".6" y2="1"><stop stop-color="#fffce4"/><stop offset=".4" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".55"/></linearGradient><radialGradient id="${id}a"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>${footing}${art}</svg>`;
    }
    const sprites = Object.freeze({
        damage: 'plasma',
        maxHp: 'hull',
        range: 'radar',
        part: 'salvage'
    });

    function markup(key, options) {
        if (!Object.hasOwn(sprites, key)) return svg(key, options);
        return `<img class="station-sprite" data-station-art="${key}" src="assets/station/foundry/${sprites[key]}.webp" alt="" width="192" height="192" decoding="async" draggable="false">`;
    }

    return Object.freeze({svg, keys, markup});
});
