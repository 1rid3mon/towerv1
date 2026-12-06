/* Original Lost Signal inventory miniatures. SVG silhouettes and local painted WebPs; no game state. */
(function(root,factory){
    'use strict';
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    if(root)root.StationArt=api;
})(typeof window!=='undefined'?window:globalThis,function(){
    'use strict';
    let serial=0;
    const hues={damage:'#fb6557',attackSpeed:'#ff9b50',range:'#55aaf4',critChance:'#b981ff',critMult:'#ef77d2',multishot:'#67d9ed',bounce:'#9b8aff',knockback:'#5de2c7',maxHp:'#62dc99',hpRegen:'#6df0a4',armor:'#8cc8b1',shield:'#59dcf2',lifesteal:'#e76189',thorns:'#e68c93',goldBonus:'#f4bd55',waveGold:'#ffe077',crystalChance:'#62e4ee',interest:'#e4ba67',part:'#d7a46e',crystal:'#69e4f2',credits:'#f5c561',crate:'#b6dded',ark:'#82c9ff',slow:'#91dbff',emp:'#b18bff',overload:'#ff9d5e',signal:'#f4dc8c'};
    const keys=Object.freeze([...Object.keys(hues),...Array.from({length:60},(_,i)=>'weapon_'+i)]);
    // Each silhouette and face plate is authored for this record, not chosen
    // from a tinted template. Slots are true cut-outs at any render size.
    const forge = Object.freeze([
        // 00–07: signed ordnance from the relay service racks.
        ['cu','M7 40H22L29 33H62L66 23H86L92 30V49L85 55H59L52 65H38L34 85H23L20 60L7 58Z','M10 43H24L31 37H62L65 44H42L37 52H10ZM67 27H84L88 31V39H67Z','M46 52H58L53 59H45Z','M18 45H32M68 44H85M26 69H33'],
        ['ol','M8 69L26 54L39 35L56 22L85 19L90 31L78 48L57 50L45 73L31 84H16Z','M13 68L28 57L44 36L58 27L82 24L84 30L73 41L55 44L37 69H28L24 76L16 76Z','M59 31L70 29L67 37H57Z','M31 57L42 49M71 45L77 43M20 73H27'],
        ['st','M12 13H29L36 24L30 34L40 45H55L65 34L60 24L68 13H85V32L75 49L68 51L61 61L62 82H34L35 61L29 52L20 47L12 32Z','M16 17H25L30 25L25 35L37 48H58L70 35L66 24L71 17H81V27L70 44L58 55H37L24 44L17 28Z','M39 63H55V71H39Z','M19 23V31M77 23V31M43 76H53'],
        ['br','M41 86L39 64L26 56L26 42L42 31L48 7L58 7L57 35L70 47L69 62L56 67L54 88Z','M30 45L46 34L51 11H55L53 41L64 48V55L53 61L42 59L31 54Z','M44 45L52 42L57 50L50 55L43 52Z','M43 67L51 71M33 48L41 43M46 79H50'],
        ['st','M7 19H88L92 27L84 44L69 49L64 62L53 64V87H42V64L31 61L25 49L12 43L5 29Z','M10 23H86L87 28L80 39L66 44L61 53H35L28 44L16 39L10 30Z','M20 30H35L40 38H24ZM57 30H77L72 37H59Z','M39 56H56M45 74H51M13 27H18'],
        ['ol','M10 23L32 18L44 30L69 24L87 31L90 61L77 73H61L48 83L22 80L9 66Z','M15 28L31 22L44 35L68 29L82 35L86 46L62 48L48 56L30 52L14 57Z','M19 34H31V44H19ZM67 35L78 37V43H67Z','M25 65H42M52 64L66 54M72 65H81'],
        ['br','M8 39L24 24L52 13L75 17L91 29V43H76L63 32L46 36L41 47L48 56L72 59L90 73L81 85L45 79L26 73L11 62Z','M13 40L26 28L52 18L73 22L86 30V36H78L65 27L43 31L35 45L41 59L69 65L81 72L76 77L48 72L29 67L17 58Z','M26 40L31 37L29 52L24 56L19 50Z','M30 31L43 25M36 62L49 68M71 69L77 73'],
        ['ru','M7 25L24 16L30 24L40 17L48 28L61 22L69 32L87 30L91 46L75 66L63 70L59 84H35L30 72L15 67L7 56Z','M11 29L22 23L29 30L39 23L47 34L58 29L66 38L84 36L85 44L72 58L49 68L27 64L15 55Z','M23 42L34 36L42 42L40 52L30 55L22 50Z','M45 75H54M58 53L72 47M17 61L26 66'],
        // 08–15: forged collars, archaic contacts and terminal hardware.
        ['st','M17 16L53 8L77 20L89 41L85 69L62 87L31 82L10 65L7 37Z M27 44L27 58L39 66L56 65L67 53L64 38L53 29L39 29Z','M19 22L52 14L72 24L83 42L79 47L69 45L64 33L53 25L38 25L26 39H12Z','M30 74L43 76L40 80L32 79Z','M18 34L23 28M63 73L72 66M17 57L22 64'],
        ['cu','M10 54L17 48V24H26V18H35L40 24H46L51 18H61L68 24H78L85 31V49L91 57V71L77 83H21L8 70Z','M14 57L22 52V29H28V23H33L38 30H47L54 23H59L66 31H77L80 36V56L64 65H19Z','M27 33H34V49H27ZM41 33H47V52H41ZM54 34H61V49H54ZM68 35H74V49H68Z','M20 70H72M31 77H65'],
        ['br','M44 9L57 16L62 30L77 21L88 29L89 43L76 49L90 62L80 76L65 74L56 89H43L35 75L20 79L9 67L14 54L23 49L8 37L13 24L26 20L39 30Z','M44 17L51 21L55 36L63 39L77 28L82 31V39L68 45V57L80 65L76 70L60 62L52 68L48 82L42 74V64L33 62L20 72L16 67L21 59L34 51V43L16 34L18 28L24 26L39 39L46 35Z','M35 46L46 39L58 43L61 54L52 62L39 59Z','M23 39L32 44M62 54L75 60M47 28V36'],
        ['st','M10 77L23 56L36 50L44 31L56 30L66 11L83 8L88 16L75 37L79 47L69 60L54 60L43 77L22 88Z','M16 76L29 60L41 54L48 36L61 34L71 16L82 13L84 17L70 38L74 46L67 54L52 54L39 73L23 82Z','M52 40L64 36L59 46L50 51Z','M31 65L40 60M68 28L77 19M61 50L69 48'],
        ['ol','M23 13H51L58 26L72 19L86 22L86 44L78 52L66 43V31L58 35L44 49L44 62L58 72L77 64L89 69L88 83L66 91L39 86L24 74L17 59V44L9 37V26Z','M24 18H48L52 25L45 32L30 30L24 39V62L36 75L61 85L82 78V73L74 70L59 79L47 75L36 65L35 45L55 30L71 24L80 27V41L76 45L71 40V31H66','M27 51L34 44V61L28 61Z','M15 29L23 23M38 79L54 86M79 30V37'],
        ['ru','M44 8H53L60 22L77 30L88 45L85 64L73 76L57 72L54 87H41L36 73L23 75L10 64L7 47L19 30L36 21Z','M45 13H50L54 23L51 36L71 34L82 46L78 58L63 65L49 56L34 66L20 60L13 48L24 35L43 36Z','M38 45L48 39L57 45L58 55L47 62L38 56Z','M24 42L35 42M61 42L73 43M45 70H50'],
        ['br','M7 22L22 16L45 24L64 13L88 21L90 43L77 54L89 63L83 77L64 82L45 75L24 86L10 77L9 58L21 48L8 43Z','M12 26L22 21L44 29L65 18L84 25V37L71 46L65 48L65 58L82 64L79 72L64 76L44 68L24 79L15 73V61L30 49L30 44L13 39Z','M17 30L24 27L37 32L34 40L22 40L16 35ZM64 26L75 25L80 33L70 39L59 37Z','M18 65L31 57M61 64L70 69M44 38L51 44L41 53'],
        ['st','M16 27L30 22L36 8H60L65 24L78 27L89 45L85 66L73 77L62 76L55 90H41L34 77L21 78L8 64L9 44Z M40 43L39 55L49 62L60 55L56 41L49 37Z','M21 31L34 26L40 13H56L61 29L74 32L84 46L80 58L67 62L62 58L65 52L60 38L49 32L36 39L33 53L36 60L22 62L14 59L14 45Z','M17 53L22 45L27 49L24 55ZM73 43L79 48L77 55L70 51Z','M38 68L44 80H52L60 68M42 19H54'],
        // 16–23: field maintenance fittings; tools have working silhouettes.
        ['ol','M9 24L23 15L44 18L63 25L82 42L81 56L67 64L55 64L50 76H70L77 85H24L28 77L38 73L42 59L25 53L12 40Z','M13 28L24 20L44 22L62 29L77 42L76 52L65 59L48 56L30 49L19 38Z','M21 31L31 27L49 30L70 42L62 49L52 48L40 42L30 40Z','M45 56L48 62L43 75M58 80H68M29 23L40 24'],
        ['st','M26 11L63 9L72 17L76 33L69 62L48 92L33 79L29 61L16 41L13 23Z','M28 16L60 14L68 21L70 33L64 58L47 83L38 75L33 58L21 38L19 25Z','M37 22L56 20L62 28L57 49L46 64L37 55L33 40Z','M31 19L39 17M59 24L64 29M41 71L46 77'],
        ['br','M31 13L64 13L73 22L84 26L89 54L75 68L73 84H22L17 69L8 58L8 39L21 27Z M28 40L23 51L32 62L46 61L58 50L54 39L41 32Z','M24 30L35 17H62L69 25L80 29L84 45L67 41L57 35L41 27L27 35L17 47L13 42Z','M31 69H61L68 75H29Z','M57 55L69 48M24 66L30 70M70 65L75 59'],
        ['ru','M34 24L44 12H59L70 23L69 40L82 45L91 58L87 69L75 70L75 82H64V71H53V82H42V70H32V82H21V69L10 66L7 56L19 44L32 40Z','M39 26L46 17H56L65 25L64 43L78 50L85 57L82 62H14L15 57L23 49L39 43Z','M43 28H60V40H43ZM25 54H33V58H25ZM66 54H74V58H66Z','M17 62H81M46 47H58'],
        ['ol','M8 29H20L26 16H69L76 27H89V68H75L67 82H29L23 70H8Z M31 38L31 61L65 61L65 38Z','M12 33H25L30 21H66L72 31H85V40H70L66 34H29L24 42H12ZM15 62H23L29 67H66L71 61H84V64H73L65 76H32L26 66H15Z','M35 25H62V30H35Z','M16 47V57M79 46V56M36 71H62'],
        ['st','M13 24L24 14H43L52 26L58 12H79L89 22V44L80 53H64L58 61V78L65 80V88H28V78L38 75V60L28 53H18L10 42Z','M15 27L26 19H41L47 27V42L41 48H23L16 42ZM57 26L62 17H77L84 24V40L78 47H63L56 42Z','M24 30A8 8 0 1 0 40 30A8 8 0 1 0 24 30ZM64 29A7 7 0 1 0 78 29A7 7 0 1 0 64 29Z','M44 53H53M43 65H54M35 81H58'],
        ['cu','M10 45L10 28L22 17L27 20L27 39L39 44L43 37V11L52 6L61 15L60 39L65 43L76 36V19L86 24L91 39L82 54L66 63L61 74L72 83L63 89H35L26 83L39 74L37 63L21 57Z','M15 31L22 24V42L40 51L49 41V15L52 12L56 16V41L64 49L80 40V26L85 30L86 38L78 50L63 58L50 70L38 57L24 53L16 44Z','M42 52L50 46L57 52L53 61L46 61Z','M36 81H63M22 46L37 52M68 50L81 43'],
        ['br','M10 50L20 29L25 13L37 10L49 20L45 38L55 42L63 19L74 16L89 25L86 41L75 63L62 71L54 87H34L27 69L14 68Z','M16 49L25 32L29 17L36 15L43 21L39 38L31 54L26 63L17 63ZM56 50L67 24L74 21L83 27L81 39L69 60L60 63Z','M29 43L34 31L36 36L33 47ZM66 44L73 29L76 32L72 47Z','M34 59L49 54L58 66M39 77H50'],
        // 24–31: late-sector salvage, including opaque ceramic and copper.
        ['st','M11 30L29 14L61 10L80 23L89 46L82 63L62 72L58 85H30V77L40 67L16 62L8 50Z M27 35L27 48L39 55L61 54L73 44L67 29L54 24L37 26Z','M15 32L31 19L59 16L75 27L81 43L77 47L71 32L57 20L35 22L23 33L20 48L13 51Z','M42 72H55V79H37Z','M66 61L77 54M16 54L26 59M35 19L49 17'],
        ['ol','M9 21H37V14H64L77 25H88V40L75 49V62L62 74H48L37 88H18V73L31 60L32 46L21 37H9Z M47 29L36 34L44 46L43 60L55 61L65 54L65 43L74 35L64 26Z','M13 25H38L42 20H60L73 29L82 29V35L72 41L65 33L62 24L46 25L33 34L42 47L39 63L25 76L22 82H29L43 70H59L71 60V65L60 70H45L34 82H22L23 74L36 61L37 47L23 33H13Z','M13 29H23V32H13ZM49 64H59L55 68H48Z','M25 78L33 70M66 66L72 60M51 19H60'],
        ['st','M10 51L23 44L25 31L36 26L37 17L50 15L54 23L69 18L84 24L91 36L86 47L79 50L72 71L59 82L38 84L26 74L23 64L10 63Z M38 57L40 68L53 74L62 67L66 54L59 44L46 44Z','M15 53L28 47L30 34L40 30L42 21L48 20L53 29L68 23L81 29L86 37L81 42L67 43L62 40L46 38L35 46L32 59L39 73L49 78L38 78L31 70L28 60H15Z','M52 51L64 46L64 53L56 61L45 62L43 57Z','M36 34L46 31M72 30L79 35M31 60L36 68'],
        ['cu','M13 70L26 59L24 43L13 38L12 22L26 18L43 26L48 39L63 40L70 33L68 23L78 14L89 26L87 45L76 55L59 56L52 66L44 79L28 85L15 82Z','M17 24L25 22L39 29L44 42L61 45L74 38L74 28L79 22L84 28L82 42L73 49L56 52L46 63L39 74L25 80L18 77L32 64L30 40L18 34Z','M27 27L34 30L34 37L25 35Z','M39 46L48 48M35 69L44 64M64 48L72 44'],
        ['br','M20 79L37 69L42 46L36 33L46 15L62 7L72 13L71 27L60 47L67 53L86 46L89 59L76 70L62 69L61 82L47 89L25 87Z','M25 80L41 73L46 44L41 33L50 19L63 12L68 15L65 26L54 46L55 56L65 59L84 51V56L74 64H62L56 81L46 84Z','M51 24L60 19L58 29L49 34Z','M45 59L55 57M43 70L51 68M71 60L80 55'],
        ['ol','M10 53L42 39V25L55 18L69 25V39L78 44L88 61L84 74L63 86L36 81L18 75L8 64Z','M13 54L49 42L49 29L55 24L63 30V43L75 49L83 62L78 66L63 73L39 71L20 68L13 62Z','M24 55L40 49L44 57L29 62ZM62 49L72 53L76 59L67 63L60 59Z','M18 66L38 74L59 78M53 30V40M72 71L82 64'],
        ['st','M6 55L12 41L26 42L32 22L46 12L58 16L53 33L71 24L86 26L91 43L76 58L67 57L60 72L53 85L42 84L37 70L20 71Z','M12 54L16 46L30 48L36 26L46 18L52 20L48 38L66 33L74 28L83 30L86 40L73 51L63 51L55 68L49 80L45 79L42 65L22 66Z','M33 53L43 44L56 44L58 52L50 57L38 59Z','M22 56L31 55M60 40L73 36M47 65L51 62'],
        ['ru','M21 78L22 63L13 54L9 37L20 22L34 27L42 17L48 7L62 17L66 30L76 22L87 34L87 53L75 65L74 78L59 88H34Z','M25 76L27 61L17 52L14 38L21 28L30 32L36 39L44 25L49 14L58 20L62 35L67 41L76 29L82 36V50L70 61L70 74L56 83H36Z','M42 42L49 31L57 37L63 50L54 67L43 64L36 51Z','M25 39L28 49M73 42L71 53M40 77H58'],
        // 32–39: Saha Mili → Bürgü Tamburu. Each tool has a readable cut on the icon grid.
        ['st','M8 53L18 43H27L34 36L46 39L58 31L66 33L77 24L88 27L92 39L84 49L73 49L65 58L56 56L45 66L32 63L20 72L9 67Z','M13 54L21 47H29L35 41L47 44L59 36L67 39L78 29L86 31L88 37L81 43H71L62 52L53 50L43 59L31 56L20 66L14 63Z','M25 50L31 51L26 56L21 55ZM67 42L72 39L76 40L71 47Z','M33 53L43 49M45 55L52 51M78 38L85 34'],
        ['ol','M16 17L27 14L35 22L48 25L55 18L55 7L65 9L74 23L75 44L69 55L67 75L56 91L39 82L37 71L24 72L16 54L18 39L11 32Z','M21 22L27 19L33 27L47 31L60 22V13L64 14L70 25L70 44L64 54L62 71L54 84L45 77L42 65L27 67L21 54L23 38L16 32Z','M29 37L50 34L61 31L63 42L57 54L55 69L49 71L43 57L33 59L28 51Z','M23 31L29 26M30 62L40 61M67 21L68 28'],
        ['br','M23 16L41 10L60 14L74 28L77 47L65 64L54 66L54 77L72 80L78 88H18L22 80L40 77L42 67L27 63L14 52L11 34Z M26 40L30 51L43 57L55 53L63 44L60 30L49 23L35 25Z','M26 20L40 15L58 18L69 29L70 42L63 43L62 33L54 24L42 20L32 23L21 35L20 45L16 47L15 34Z','M44 70H50V79H44Z','M24 82H36M59 61L69 52M61 81H70'],
        ['cu','M10 21L29 12L48 19L45 34L35 39L27 34L22 42L31 57L57 66L69 59L62 51L66 41L84 42L89 55L84 76L68 87L34 80L15 66L8 46Z','M15 24L30 18L43 22L40 31L34 34L25 29L17 41L26 61L57 72L73 66L75 57L67 50L70 46H80L84 55L79 73L68 80L36 74L19 63L13 44Z','M26 62L37 65L41 72L34 70Z','M18 27L26 23M70 73L77 66M48 72L56 75'],
        ['ol','M10 44L27 27L34 30L51 17L67 19L73 29L87 32L91 47L78 62L66 61L59 72L35 77L23 69L13 70L7 58Z','M15 44L28 33L37 35L53 23L63 23L70 34L83 37L85 45L75 53L63 53L55 65L36 70L26 63L17 63L12 56Z','M42 40L54 32L64 38L62 46L50 51L42 48Z','M21 52L30 46M38 61L46 58M68 43L76 40'],
        ['br','M9 45L17 20L25 17L34 23L61 21L69 16L78 20L88 21L93 32L88 47L79 49L72 67L63 80L17 77L11 67L8 61Z','M13 46L20 24L26 23L33 28L63 26L69 21L83 26L88 32L84 41L75 43L68 65L60 74L21 72L14 65Z','M26 35L64 32L71 37L66 53L57 63L22 62L19 55Z','M16 48L19 42M26 67L52 70M69 31L79 28'],
        ['st','M8 38L21 18L46 9L69 14L79 23L68 35L50 30L37 36L31 51L42 63L60 67L79 56L88 64L87 77L69 88L44 89L21 79L8 61Z','M12 40L23 23L46 14L67 19L73 24L68 29L49 25L32 33L26 52L38 66L60 72L82 62L84 65V73L68 82L45 84L23 74L13 59Z','M19 49L23 44L24 55L30 63L26 67L20 62Z','M27 24L42 18M51 78L66 77M13 52L15 58'],
        ['cu','M16 51L17 31L30 16H37L43 8L60 9L63 19L74 24L80 22L88 33L84 43L80 51L79 68L72 76H63L59 88H38L36 79H26L18 68Z','M21 34L32 21H40L46 14H57L59 24L73 30L80 28L82 34L77 44L69 43L61 49L41 53L26 49L21 45Z M23 54L39 57L62 54L75 49L74 64L69 70L61 70L55 82H42L40 74L29 73L23 66Z','M28 33L36 26H43L37 39L29 42ZM47 24H52L58 27L49 43L41 45ZM62 32L69 34L66 43L56 46Z','M28 64L41 68L60 66M45 76H54'],
        // 40–47: Kilit Kaması → Burç Anahtarı.
        ['br','M10 71L21 61L28 50L45 44L53 28L72 9L88 16L90 28L78 52L62 72L43 86L23 85L10 80Z','M15 72L28 64L32 53L48 49L58 30L73 15L84 20L86 27L74 48L61 60L47 70L33 75Z','M65 31L74 23L78 24L69 37L62 40Z','M19 76L31 78L41 74M52 60L63 50'],
        ['ol','M10 22L23 14H47L55 24V37L48 43H65L77 52L77 62L87 66V81H56L40 73L31 58L31 42H10Z','M14 25L24 19H45L51 25V34L43 42L36 44V55L46 68L58 75H82V70L71 67V54L64 48H45L41 42L42 35H14Z','M20 26H36V32H20ZM58 62L65 57V68H60Z','M39 48L43 61M57 71H72M18 36H32'],
        ['st','M7 65L26 48L38 20L51 13L58 8L67 18L89 52V64L70 82L46 86L13 80Z','M12 67L30 50L43 24L58 14L64 21L84 53L83 57L65 72L46 78L17 74Z','M49 31L56 22L61 29L72 49L60 60L43 56Z','M21 65L38 54M50 74L64 69M73 53L79 50'],
        ['ru','M8 24L26 18L77 20L89 27V45L81 48L77 65L87 72L81 86L63 83L52 74H24L13 64L9 50Z','M13 28L27 23L75 25L84 30V41L75 45L71 66L81 73L77 81L65 77L54 68H27L18 61L14 47Z','M22 37L72 36L67 48H22Z','M22 51H65M26 57H64M30 63H58M18 31H25'],
        ['ol','M8 51L19 38L24 23L48 13L70 19L86 31L91 49L83 63L65 72L51 83L28 79L13 65Z M28 49L35 59L49 62L65 50L66 41L59 37L46 38L37 42Z','M13 52L23 41L29 26L47 18L68 24L82 34L86 47L77 53L73 44L70 36L62 31L43 33L32 39L21 49L21 57L15 63Z','M36 71L49 74L56 68L61 69L50 78H43Z','M25 35L35 29M65 27L72 30M75 59L80 56'],
        ['st','M8 38L21 31L24 20H38V29H55L60 16H74L79 28L88 35L89 52L82 59L80 76L66 82L50 76L47 64H35L29 76H15L9 68Z M35 47H65L70 43L67 39H30L26 44Z','M13 41L26 34L28 25H34V34H59L63 21H71L74 31L83 38V48L74 53H23L18 58L13 55Z','M23 62H31L25 70H20ZM65 61H74L72 72L65 75Z','M39 55H65M28 36H39M68 35L78 38'],
        ['br','M16 19L28 19L37 8H55L64 15L82 17L86 31L78 39L86 48L86 64L75 77L60 77L55 85H39L32 77H23L10 64V46L17 38L10 31Z M35 38L33 57L47 66L62 58L65 43L54 31Z','M20 23H30L39 13H53L62 20L78 22L81 29L71 38L59 28L52 26L32 34L27 44L14 50V47L23 39L15 30Z','M37 72L45 74L51 72L53 78H40Z','M20 54L21 63L30 70M67 64L75 58M46 18H53'],
        ['cu','M12 28L19 13L30 11L38 20L33 31L42 36L52 34L60 26L67 28L69 38L75 39L85 29L93 37L88 55L72 62L56 59L44 72L32 87H19L13 74L18 62L31 51L22 45Z','M17 28L22 18L28 16L32 21L27 30L37 41L53 39L61 33L64 39L59 46L46 48L36 59L24 69L21 79L17 73L22 64L36 51L26 43Z','M76 45L85 38L87 40L82 50L74 54Z','M26 75L40 62M52 53L65 54M27 26L31 23'],
        // 48–55: Ray Yatağı → Kum Saati Valfi. Material color is not a rarity outline.
        ['st','M8 19L25 27L39 27L56 16L88 21L90 35L79 47L79 65L66 78L44 87L33 80L18 83L6 72L15 54L12 42Z','M12 25L24 33H41L56 21L84 25L85 32L74 43L73 61L63 71L44 81L33 74L19 77L11 71L20 54L16 40Z','M27 37H40L36 53H25ZM54 36L66 28L74 29L65 43L51 47Z','M23 66L43 55L62 50M42 75L61 66M78 33L82 29'],
        ['ru','M10 35L16 15L29 9L40 13L39 28L30 36L29 44L43 53L56 49L63 35L76 28L85 32L90 46L81 62L68 73L61 86H47L38 75L18 65L10 53Z','M16 35L20 19L29 14L35 16L34 26L25 33L24 45L41 58L57 55L72 47L76 39L83 39L85 46L77 58L63 69L57 80L50 80L43 70L21 60L15 49Z','M48 66L58 62L57 71L52 74Z','M20 42L21 53L35 62M66 62L75 55M25 21L31 18'],
        ['ol','M11 43L19 30L37 24L41 15H59L62 24L83 32L89 44L81 61L65 71L59 84H38L34 73L17 65L8 55Z M28 50L34 60L49 66L65 58L72 48L65 38L51 35L36 39Z','M15 45L24 34L40 30L45 20H55L58 28L80 36L84 44L79 51L75 47L68 33L51 29L33 34L24 45L23 54L16 57L12 52Z','M38 71L48 74L57 71L54 79H42Z','M22 62L34 69M65 65L76 57M49 22H55'],
        ['br','M24 17L47 8L70 15L76 28L72 41L76 51L72 65L63 72L62 84L46 88L33 85L32 74L21 64L17 51L22 40L17 29Z','M22 28L28 21L47 13L67 19L71 28L67 38L56 43L35 42L26 37ZM22 52L29 46L44 50H57L69 45L72 52L67 61L54 67H37L26 61Z','M36 25L45 19L57 21L61 29L51 35L40 32Z','M32 56L47 60L64 54M37 75L49 79L58 74'],
        ['st','M7 50L11 36L28 36L35 29H50L56 22L83 13L89 15L90 29L85 44L70 49L66 63L59 66L52 82L24 83L19 71L8 65Z','M12 50L16 41H30L37 34H51L59 28L85 18V29L81 40L67 45L62 59L56 62L48 77L27 78L22 66L13 62Z','M35 43L42 39L64 33L66 36L53 43ZM26 52L33 47L52 46L49 52ZM22 62L29 56L49 56L45 61Z','M25 69L42 68M67 42L79 37M75 27L83 23'],
        ['br','M9 46L22 42L30 24L48 10L67 10L78 22L79 43L87 54L85 66L73 68L60 59L50 71L32 86L20 82L20 71L27 59L14 58Z','M14 48L27 46L34 27L49 15H64L74 24L73 44L80 54L80 61L74 63L60 53L47 67L31 80L25 77L32 61L30 55L17 53Z','M46 24L53 20L62 21L67 29L65 40L58 46L47 43L42 35Z','M31 43L37 32M46 61L55 54M71 49L77 56'],
        ['st','M8 23L24 17L69 17L86 10L92 20L89 31L71 45L62 43L59 63L72 71L72 84H24L23 72L34 65L35 49L15 45L8 36Z','M13 26L26 22H70L85 15L88 20L85 27L69 38L51 37L43 47L40 68L31 75L66 76V73L55 66L55 50L58 43L42 39L18 40L13 35Z','M22 29H46L40 33H21Z','M46 50V63L48 69M60 30L77 25M31 79H58'],
        ['cu','M18 12H78V28L69 35L60 49L62 61L78 71V86H19V71L35 61V49L28 36L18 28Z M31 31L37 40L48 48L59 39L65 31Z M33 68L63 68L55 61L48 53L41 61Z','M23 17H73V24L64 31H30L24 25ZM24 74L33 69H65L74 74V81H24Z','M42 19H54V22H42Z','M37 43L46 51L40 60M59 43L51 51L57 61M35 77H61'],
        // 56–59: Halka Dengeci → Ufuk Rölesi.
        ['ol','M20 14L46 8L73 15L85 29L88 48L78 64L68 71L69 82L59 89H37L27 85L29 73L15 61L9 47L9 30Z M26 34L24 47L33 60L49 65L65 58L73 44L70 32L57 24L41 23Z','M14 33L23 19L45 13L71 20L80 31L83 47L76 55L77 44L74 31L59 20L39 19L22 31L19 41L14 45ZM34 72L46 75L64 71L63 81L58 85H39L33 82Z','M45 77H55V82H45Z','M21 54L31 65M65 66L75 59M57 16L68 20'],
        ['br','M14 22L31 13L64 14L80 26L88 44L85 68L70 83L46 87L22 78L9 64L8 43Z M21 47L29 55L67 48L75 39L65 32L28 39Z','M13 43L19 25L32 18L62 19L75 29L79 35L75 36L67 28L28 35L19 42ZM13 55L24 60L72 53L82 46L81 65L67 77L47 82L25 73L14 62Z','M34 67L64 61L65 67L49 73L37 72Z','M28 24L46 21M24 67L33 72M73 60L78 55'],
        ['st','M7 71L19 59V36L31 22L39 22L46 13H58L64 19H75L87 27L86 66L74 81L48 88L23 83Z M30 44L29 61L38 65L42 59L43 38L37 38Z M54 35L50 59L56 65L64 61L66 36Z','M14 71L23 61V39L34 26L42 26L48 18H56L63 24H74L82 29L81 38H69L68 32L51 31L47 36L38 33L26 43L25 63L22 68Z','M32 73L48 76L72 70L69 76L48 83L37 79Z','M29 71L37 75M69 44V61M74 32H79'],
        ['cu','M8 53L12 35L31 28L35 16L51 8L65 11L71 23L87 23L92 38L82 53L68 58L67 77L53 90L31 86L28 67L15 66Z','M14 52L17 39L35 33L40 20L52 13L62 15L68 28L83 28L87 36L79 47L64 52L62 73L53 83L36 81L33 61L17 61Z','M41 31L49 21L59 22L63 32L55 42L43 40ZM38 58L47 51L58 54L58 63L50 73L41 72Z','M18 46L28 42M71 40L82 34M46 79L53 75'],
    ]);
    // Weathered, pigment-only finish: base field, painted facet, scratched edge.
    const forgePaint = Object.freeze({
        cu:['#95745b','#c8996e','#ecd7b6'],
        ol:['#7d8271','#aeb39b','#e1dfca'],
        st:['#808a8c','#a6b1ae','#e4e2d6'],
        br:['#9f8e6d','#c8b796','#e9dec1'],
        ru:['#8d675a','#b48976','#e6cdbc']
    });
    // Two early tools read as whole objects at collection size: porcelain
    // insulators against copper on the relay, and cool glass on the finder.
    const starterPaint = Object.freeze({
        weapon_0: `<g stroke="#322a25" stroke-width="3.4" stroke-linejoin="round">
           <path fill="#604837" d="M21 63 66 58l17 9-5 13-57 1-10-8z"/>
           <path fill="#a96f45" d="M10 46 26 27l49-4 12 11 1 24-13 12-47 3-17-11z"/>
           <path fill="#d29b60" d="M11 46 26 28l47-4 12 10-11 10-47 5z"/>
           <path fill="#78513b" d="m15 53 12 7 46-4 12-12 1 14-12 10-46 4-14-10z"/>
           <path fill="#434b45" d="M28 43 36 33l33-2 7 8-6 12-33 3z"/>
           <path fill="#e4cfab" d="m37 42 4-10 6-1-3 18-7 3zm14-2 4-10 6-1-3 18-7 3z"/>
           <path fill="#8caaa4" d="m64 38 4-6 7 7-6 10-6 1z"/>
           <path fill="#b57f52" d="M34 60h12l-2 5H33z"/>
          </g><path fill="#ecd2a2" d="m17 46 8-9 5-1-4 7zm48-19 7-1 7 6-8-3z"/>`,
        weapon_34: `<g stroke="#2c2927" stroke-width="3.4" stroke-linejoin="round">
           <path fill="#705747" d="M20 70 63 63l13 12-4 8-51 1-7-7z"/>
           <path fill="#ba8d59" d="m34 64 8-17 12 3 7 19-13 6z"/>
           <path fill="#be9763" d="M21 28 32 15l18-4 19 5 11 12-1 24-13 12-26 2-15-10-7-16z"/>
           <path fill="#715447" d="M77 31 78 51 66 63l-26 2-12-11 18 3 16-2z"/>
           <path fill="#668985" d="m30 32 9-10 14-2 14 7 4 13-8 12-16 6-16-7-5-9z"/>
           <path fill="#a7c1a7" d="m31 33 9-9 13-2 8 4-5 4-12 3-10 10-5-1z" stroke="none"/>
           <path fill="#dcbf88" d="m35 20 6-4 10-2 4 3-10 1-8 5z" stroke="none"/>
           <path fill="#465d5e" d="m48 54 12-6 7-11 2 5-8 10z" stroke="none"/>
           <circle cx="23" cy="43" r="2" fill="#debe83" stroke-width="1.4"/>
           <circle cx="73" cy="27" r="2" fill="#debe83" stroke-width="1.4"/>
          </g>`
    });
    function svg(key,options={}){
        if (Object.hasOwn(starterPaint,key)) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false" data-station-art="${key}"><ellipse cx="48" cy="85" rx="33" ry="4" fill="#32251b" opacity=".34"/>${starterPaint[key]}</svg>`;
        const weapon=/^weapon_(\d+)$/.exec(String(key));
        const requested=weapon ? Number(weapon[1]) : 0;
        const forgeModel=weapon&&key==='weapon_'+requested?forge[requested]:null;
        const accent=/^#[\da-f]{6}$/i.test(options?.color)?options.color:null;
        const color=accent||(Object.prototype.hasOwnProperty.call(hues,key)?hues[key]:hues.crate);
        const id='lsa'+(++serial),m=`url(#${id}m)`,dark=`url(#${id}d)`,glow=`url(#${id}g)`,light=`url(#${id}l)`;
        const p=(d,fill=m,stroke='#111c2a',width=1.4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
        const rect=(x,y,w,h,fill=m,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="#162434" stroke-width="1.2"/>`;
        const circle=(x,y,r,fill=glow,stroke='#c0dce7',width=1.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
        const line=(d,stroke='#b7ced9',width=1.4)=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
        const bolts=(points)=>points.map(([x,y])=>circle(x,y,1.5,'#c9d8dd','#324858',.7)).join('');
        const vents=(x,y,count=4)=>Array.from({length:count},(_,i)=>rect(x+i*5,y,2.5,9,'#0b1827',.6)).join('');
        const pad=()=>p('M26 70L48 60L72 71L67 80L45 87L23 78Z',dark)+p('M26 70L48 60L72 71L46 81L23 74Z',m)+line('M26 75L45 82L67 75',color,2);
        let art='';
        if (forgeModel) {
            const [finish, hull, face, ports, seams] = forgeModel;
            const [base, enamel, edge] = forgePaint[finish];
            // Tint only a small enamel-inset mark. Mix user-provided rarity
            // colors into the warm face (70% material), never into the edging.
            const mix=(from,to)=>'#'+[1,3,5].map(i=>Math.round(parseInt(from.slice(i,i+2),16)*.7+parseInt(to.slice(i,i+2),16)*.3).toString(16).padStart(2,'0')).join('');
            const tag=accent?mix(enamel,accent):enamel;
            const support = `<path d="${hull}" fill="url(#${id}f)" fill-rule="evenodd" stroke="#2b2520" stroke-width="2.2" stroke-linejoin="round"/>`;
            const lit=mix(enamel,'#ece4d0'),shade=mix(enamel,'#3e3d34');
            const bottom = `<path d="${hull}" fill-rule="evenodd" transform="translate(1.2 2.4)" fill="#54493a" stroke="#2b2520" stroke-width="1.1"/>`;
            const plate = p(face,`url(#${id}p)`,'#51493e',1.3);
            const wear = p(face,`url(#${id}w)`,'none',0);
            const cavities = p(ports,'#383a35','#655d50',1.1);
            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false" data-station-art="${key}"><defs><linearGradient id="${id}f" x2=".34" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="#655e51"/></linearGradient><linearGradient id="${id}p" x2=".76" y2="1"><stop stop-color="${lit}"/><stop offset=".44" stop-color="${enamel}"/><stop offset="1" stop-color="${shade}"/></linearGradient><pattern id="${id}w" width="23" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(${requested%9*11})"><path opacity=".24" stroke="#302a21" stroke-width=".65" d="M2 3h2.7M12 13h1.8M20 9h2.3M7 7h.8M1 13h.5"/><path opacity=".32" stroke="#f8efd9" stroke-width=".55" d="M3 3.9h1.8M13 13.6h1.4M20 10h1.6"/></pattern></defs><ellipse cx="49" cy="88" rx="30" ry="3" fill="#24231e" opacity=".26"/>${bottom}${support}${plate}${wear}${cavities}${line(seams,'#3a352c',2.6)}${line(seams,edge,1.5)}${line(seams,tag,.65)}</svg>`;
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
        switch(key){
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
        const footing=`<circle cx="48" cy="48" r="45" fill="url(#${id}a)"/><ellipse cx="48" cy="82" rx="30" ry="7" fill="#030b15" opacity=".6"/>`;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false" data-station-art="${keys.includes(key)?key:'crate'}"><defs><linearGradient id="${id}m" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#a3b6c0"/><stop offset=".24" stop-color="#657d8a"/><stop offset=".55" stop-color="#354d60"/><stop offset="1" stop-color="#1b2d40"/></linearGradient><linearGradient id="${id}d" x2=".7" y2="1"><stop stop-color="#24364a"/><stop offset="1" stop-color="#091524"/></linearGradient><linearGradient id="${id}g" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f0fcff"/><stop offset=".22" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".35"/></linearGradient><linearGradient id="${id}l" x2=".6" y2="1"><stop stop-color="#fffce4"/><stop offset=".4" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".55"/></linearGradient><radialGradient id="${id}a"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>${footing}${art}</svg>`;
    }
    const sprites = Object.freeze({
        damage: 'plasma',
        maxHp: 'hull',
        range: 'radar',
        part: 'salvage',
        weapon_0: 'copper-echo-paint',
        weapon_1: 'dust-caster-paint',
        weapon_2: 'current-fork-paint',
        weapon_3: 'relay-probe-paint',
        weapon_4: 'balance-barrel-paint',
        weapon_16: 'folding-scope-paint',
        weapon_17: 'riveted-hull-paint',
        weapon_18: 'relay-wheel-paint',
        weapon_19: 'sand-mallet-paint',
        weapon_20: 'hull-collar-paint',
        weapon_33: 'tin-shield',
        weapon_38: 'crescent-visor',
        weapon_50: 'leadglass-sight',
        weapon_54: 'steel-anvil',
        weapon_56: 'ring-balancer',
        weapon_22: 'triple-impact-paint',
        weapon_27: 'copper-lash-paint',
        weapon_31: 'ember-core-paint',
        weapon_47: 'turret-spanner-paint',
        weapon_49: 'inverse-grip-paint',
        weapon_35: 'sheet-clamp-paint',
        weapon_40: 'lock-wedge-paint',
        weapon_44: 'rubber-base-paint',
        weapon_51: 'porcelain-stopper-paint',
        weapon_58: 'iron-rib-paint',
        weapon_6: 'resonance-arch-paint',
        weapon_12: 'anomaly-hook-paint',
        weapon_14: 'lost-mark-paint',
        weapon_21: 'twin-lens-paint',
        weapon_24: 'interference-loop-paint',
        weapon_7: 'copper-trident',
        weapon_9: 'tread-buffer',
        weapon_15: 'ceramic-crook',
        weapon_25: 'slate-elbow',
        weapon_29: 'lead-seal',
        weapon_37: 'chalk-cowl',
        weapon_23: 'twin-pistons',
        weapon_26: 'axial-turbine',
        weapon_30: 'survey-wing',
        weapon_36: 'short-shuttle',
        weapon_46: 'thrust-hub',
        weapon_55: 'hourglass-valve',
        weapon_28: 'horizon-piton',
        weapon_10: 'nova-porcelain',
        weapon_34: 'lantern-lens',
        weapon_41: 'foundry-elbow',
        weapon_42: 'threshold-prism',
        weapon_45: 'seam-bridge',
        weapon_48: 'rail-roller',
        weapon_53: 'polar-mirror',
        weapon_57: 'slit-lens',
        weapon_39: 'helix-drum',
        weapon_59: 'horizon-relay',
        weapon_43: 'bellows-casing',
        weapon_5: 'muted-muffler',
        weapon_8: 'ridged-cradle',
        weapon_11: 'star-shard',
        weapon_13: 'timing-cam',
        weapon_32: 'collar-axle',
        weapon_52: 'hook-filter'
    });

    const spriteUrl = key => Object.hasOwn(sprites, key) ? `assets/station/foundry/${sprites[key]}.webp` : null;
    function markup(key, options) {
        const src = spriteUrl(key);
        if (!src) return svg(key, options);
        return `<img class="station-sprite" data-station-art="${key}" src="${src}" alt="" width="192" height="192" decoding="async" draggable="false">`;
    }

    return Object.freeze({svg, keys, markup, spriteUrl});
});
