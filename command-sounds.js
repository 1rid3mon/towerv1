/* LOST SIGNAL sound cues and local recorded foley. No network, autoplay or gameplay RNG. */
(function(root,factory){
 'use strict';
 const audio=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=audio;
 else root.TowerCommandSounds=audio;
})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 // Each lane has its own opt-in/mute but shares the same capped audio mixer.
 const cues={
  tap:{gap:130,foley:'ui'},
  collect:{gap:360,battle:true,foley:'collect'},
  crystal:{gap:420,battle:true,foley:'crystal'},
  confirm:{gap:170,priority:1,foley:'consoleConfirm'},
  warning:{gap:520,priority:2,foley:'consoleWarning'},
  boss:{gap:780,battle:true,priority:3,foley:'boss'},
  discover:{gap:600,priority:2,foley:'radioDiscover'},
  crate:{gap:560,battle:true,priority:3,foley:'crate'},
  forge:{gap:330,priority:2,foley:'forge'}
 };
 const radioCues={tap:'radioTap',discover:'radioDiscover',boss:'radioBoss',clear:'radioClear'};

 // Mono excerpts from field recordings. See AUDIO_PROVENANCE.md.
 const sourceRate=16000;
 const recordedBase64=Object.freeze({
  snap:'gH9/fXt8e3t7gIOHkJSXnaKmq6+ztrq8u7m2raGSaVVKQTw3MzAuLi4uMDM1ODxCRk9YY3eQoay1vMLGy8/R09XV1NPSz8zKxL22rJh8ZlVRUk5OUlVXX2ZfY1lbVklBOjozLTAxMzQ/QVePnrfCyM3S09TU1dHPzMe5q5BPQzgyLSkmJiQkJyozP0+GuMXL0cvAqmlkqsbV3d3a0cGbRzIoJys6jM3e6Ozs6eDSpzQbDwcDAQMJFjvM5e/y8OnbwFE0LzJJqcnY4eTk4dnLmjclICAhIiYsPIjF0c7Aj1NXn8XV2tjNqkYuJSYySKXFzMOmVENEQ0VersfNwWQ0LTJRxNvg28+eNSEZGyU5aaSTWUxUp9Lk6ubYxoVFPzo3MCciIB8mP73i8PTz6tVOHxINDRMfQsXY393az8K9xsnBe1FEPDwyMT1IT360ycvFrk45NzVDkr7W3+Hg1shcKRkSFCAyULDO1trb1tPCoGthOSchIi0/oNHc397UxKxkRD02LCQdGyRX1Ony8u3hv08jFxMUGSEpOajL0tzm7Ozv5KsxGBESFyxnucbGoVNvlMfW19XPt0ctJCMiK0ynuruohqqzxdvb1rxhT0JOSjo4ODA2g8ra2c2pV0tSkmhHQDUyOzY1PkGVy9zm6ubWXCIWFB0+xtrh4NjNq041KCYoL0BIa7PK09HBRCocGCU0yenx7+K6NikgISxDudvp59NhLSIkNUq5z8nDrVRGT2uOg008LiIiJjik0d7i3tTGXTo6Q1RmY09MU425ztTT1si2WjMnIig8tNPY1cBfOygiLVnC1trKci8iHh8uVszf5uTd0ag/KiUlMFa6093h497MRCAVDhAZL8rq9PLjqS8fHi1du8/Kt087LisyMUqbvdfa2dLBurV8X1E+OiwpOWLH2dvRli8iISUsN1zA1dva1ceRSjtFcp6kn6y1w8vDq0MnIy1Tw8/OwWYzKCYymtHf49/OjzEeFxceOr/a5OXg1H0xJx8jMmDL2tzZxlo3LzdcnLGzoJNsYltbXmB5haisjJqOjqS6ydHOuFQyKyw0RXi4vb63lHlcTlhbSDw3OFF7r8TK0tPHqkYtJy08fsbT1tC+jk8/O0VMeLG+yL+bSjg3RHa3vbWUXFJXX3+UhIpnW1hjk7K7u7arpaV9V05CP0hVZoiCm66zvbimbks9P0hpucXGwa+JWUg+Oj5Lcau6wMG4nVpGRFF2p66ng1dLTGeir7Ksoo97gIiCbVpfcY6cnpeBaFlZaJGkpKGagmlbU1JVXGubsLm8tqVqVU9NVGGBoaqlmYJsYmJpbnF9ioiLhYCKkJSUkoVtYF9of5WcmpJ5Z15ha4ido6OahnVucHh4d3Z2fIqSlJKIeHBxd3d2c3N6jpufnZaIcmhkY2dueYiPkpOQi4B4dXZ6fX+DhYWEgX17e3x+fn9/gIA=',
  hit:'gHx3dW5obG5sbmxhW15kbGtxb2NbWG2GdWNoamllYGiZon1hfaKVdHaRfJGRjKyUWHm0pImhkl+kwrdnaayrpqWmr5/EaZHEUjJK3NdDPZlJoo5E2uNKHS280oiLxMbEXUGn2dfGmU+l1tJaPLPJnDlI1ujGKCRDyM3Gx68sIS1my9fDREApNMHetSswLC4xVs3OUDzCxV6w3Mk4KD1WMbfUNy5FMy6kUkBZMRwasqsoJrvGLyA009FZIiyWv6CnTydapz2NydDe0qpwXkSbzdvSaDNSvcfH2+A5VtO5y+LZpJdjnc7b4djb3zQ75e3DNDRNUEFRsspcJitPN3O/MhYVIBofOlMiFx0pIzEvHRUYIyIgK0xLLTIfneLPQczmyMLy2xXY/egxz/n/5jrG7es0Lun841Jlz+rKMzfo6saVo1QklMM5GhcoR1k6RicYJSEfJDkuJxcdLCeZQi0iJCVjWz+7w82d0+Tr2cjdydzd6ejv99AtxO7KG1XNKxQx28saECm2WRwjm+LaiT5aqWLS1G3G09upODpTNyEgIrTBJRM0tU4eKjlUwi95xsSa0sYxKSg7ruDpdBQLG9uanuPEUozOw1y88vXW2urt5du1pd7pzUAvNygUJUcqQysVEzA3NUnO1lHQOWXq4VwZZ3sxECTSvTkWISu8MxdK4/TknjBN2+bSZ9fH4d65bjpjTCweuuneLxpBPygdX9Ho3cGOs+fjmScxWy0eGRUNFSErGBgxocPQ1+Tn6ejo3tLM3OLo5c2nS7nV38rU79/Y4t7aREOwYhYHDQ8EAgYFBAYJEB42OWjf59/b5OTZ4NbD4OLmykJkMz9hrlYpK1PY0sC86/fx5+Xv8O3f3Oro2ro9MCcXEQ8REgsEChYbIxgSGDjTx1M1NKve4MzM5OjTucne59qFdcy2Q0K2t0UpIDBlTjBSnrTRxKZWqePq4NPIztbY3trNZkRCLiIaFhgjHBEICyM6V6PD08jD0OHg3ebo7+vm39jGsFM5LiMmIiAgHhoVGylCTW1ul45BPGXAz9zf29/h29bRxZVPNCcwfHQyJh8kM1lZhau+0M7T19rX1M3Kxsm5p6tqUi8nJCQsLjEyNFany8emo8PP0s26nLPGxMm0dI5uTVtuQCIREhwwMTA5b5Zludvd3t/c2d/bzdHKwj4pJCQpJB0bISY4WmFcXcPRys7d293l4+DY3NTAtLujPiwuNzUrKS0wN3eqmLW2sKalflZsTzItPDclJTFAaUY8T5vEzsrCv8XQy76+oo27pUM/SlVFWY+xsrPO18nMzsK0lF5uZVZAMzs6Ny8uPnRbPDI5PElfa5+4x8nOx8XCpJyyvKVXcIBXbqGzsLavvL7N2cmrcEExN01HOTcxNkZhVUtmbFpstr23x87ErY1oZoE8LSglHyIuNS8lKly5wMrS2t/g4+ro3Nnm6OLQups+KiIpLS0nIB8gJiw7lreovs/T083KzMZsR0w3LSgmKi4sKTFDUEk7S6vExbXJ2dbT2dza29XY2MinmnVRQUNKOTVAW1M+QlNVWGdfQTlPXFqcr32Rr6OpwcO1oWdfVVJIS1RZTT87QlBffWtJR1NroYyjvcDI1NTU1c27vb+qYD81NjEwNzcyLzA7QjxFcZCWuMzSzM/Z397Yy76+uZ1FOj1IOjdBQzo6REpah22HoqCOdo6hraigqq1lTlZPRT5GQ0lOU05VprGzt7S/w6d+gKW3s6KqnVdghpWQbpuZcJ+Xi1RYd1lXVlRLQUNXW0hCW5xqWHK2xL64wMnKxb61p6J7WlhTST5CSEFKUWpsY6GacXOjpqeuoZKQf21zWVp7ZF5XWFxbVmdsjo2ZtL7Ewryvt8K+tZNQR0dEPTg6PkJRWYWysq6vu8S8tb/Hv62hqaqVcGNbSEVKR0FQc3mJh5i2wb23qqaTWltaZ2ZWSlBVR05jdmFZeHhhZpKDYV1saF5kU05JQ0RJUFlfYmSIrLizs7/CuLW6tbi1q5+ap6iip6CDm56lpKmpnJB6obKspqSkk2dnXU8/PUA9Pz5CRkM8REhGTFpqWWl0jKi1tK6lpK6zr4xpjqmwrKurtbWlqbO0saShqa+to3trb3JaUWB1h11RU1VpbYuClI1sfZKZX1NiYVRSW2VlYWx0fp6ckoqboaOfop2ShYBwYVdcXWdla3+FhpefnZ+ZmpyiqaadlZJ9bl1YXVxXU1dZWFtkgpSRi5uoqKimpqmsr6mdlHpxcWVfXV9eWlpYVFdjb3hxa4WTkZacoKGhn5iIe3d5cG1zcWlpbm5qZmlvbHBwbnN1d4SQj4GCj5icmo+Hi5WPipCPjpGUj4+Mf3t9gYF/fnd6e3h1dnx/g4KDipCUkIuHh4mHhIKAgnpzc3NycG5vc3R1dnd9f4GEhISEg4WFhIKCgoKBgICAgICA',
  plate:'gHt2cWtqaGdlY2BjZV5cXlxcXmBfXVxcY2pWWHF2a2hwanNxcZVznadYYLS5mou4rqigvcvDtsnIq8zOyMzKztPU0tTWzszO19rP0NvcwrrZ1cXHz9LMrXu9wbWUfaddT1ZQPjcxOzopLTkxKCUiIyEgHh4fGxobGxkYIBwXGBgWGBocHRcYGR4kJSQmKy84U4VtpsrU1Nfh6Ojp7fHz9PPw8/b29fPw8vLv7Ofm5+be2dHG0NDAtKRTQWqoSUREQTErMDkzJSkrIx0aISQaGhUPFBsiIBcWGyAiKSshJ1NXR0JPub91rNXezs7d5ODj4dzb3tG9rsXDsm9BNDxDKSYqJigtPzIwSGmVpcLR29LS3OHk4Nrf3uHj2Mu/2+bNRkzEUCIjQzkiGiMqFxcmMyInLS03g8DM29O/2OfRw97VxFNZ3NdYIVuYNC6ezC8XKYgjGSqnyj42saxbhLvIvL/d4dRoYcLf28HEqrpTNDCu13U7LE1JUkgsJi00KyYcITUsHRsmNCwoPSIxcTEwm04eMUplzrdWsdKrL1fGztfk7uHJ6fTs4efq7eDe5NY3Lb2ERHGdflxFpsfgx8be5efYydTv6dff1sTR6NpUYLnRq0UkHhsRBwoKCQ4DCBERERMjUqKiy9Dg7vfx6Ovl4NbLpjklJCEVERAPCAkNCA8XGRwkKoLM1+rz+vn6+fv//OnZ5tHKykEaFyAZDgYOFw8NEBwpP1bY483Z6N7c7Ozt7Ovu6eXPusjLs0shIyshHiUjJECuxMK8z76/z8/Fy5ldqpk9PC0nRkZEOSo9Y6zF0c3a3dK6r77LmExBOi8nKjQ3L0I7UMO7ya2AYlB+sIIuKjRAREMyLSouLiolICc4PTAzNDRGVHOvv73S4N/g2eHs7urm5OLf08LFqU9ALyAcHRsgISE0TEZPs9vk5ejn5ujn5+HSzc6gPENOOSYhJCggHiElKSouOUNMiIt8s8W5ubvGxrmtl5+YU0RLOSwxMiwrNzs9QkRASWWxs7q/x8nR2t3d3uDe3N7a0srHt4dKQj8vMTgwLzdCS0M9S1RcmFBKS1NcU1FNYZajoIq0x8vGwsrOzsnLupZiTE5NQCwoKi4vNTg3Uo6yw8PDw8bN1NDN0tLTzcjFuL29q2xaTzcvKyQkIR0bHSEiISYxN1Gbvc/a3+Hj5OXi4dvVyLqkUjgvMSchHhwfHR4jLj5Tk73N1NfZ2t3e3tbSzsbCrbWxn1U7NC8uKyciIycpJikuMjtYpr7E0Nfb4ePi4eDZ0tTQzK5cTVZURT85OjxDPz9LV2h2gay/wrW3vbieeF9JQjs6Nzg4NzYwMDE9QDpCYn+JtcfLy8vQ1NbPzMzFvbCbcmNXQjUxMTIwLi8yPkpXi7O7wM3S1tTRzc3OxaJsTkxJPTQ0Mi4vLjRCWKS1t8fQz8/RzszKwsK5oF9TSEZGPDs3MjI1MS4vLjZIV2eVsL3EzM7PzsrOybu3jGOXZENCSUlBQEFQT0hZg213mLDBvb7DvK2nr6OrtbKdj2RWX2lBODxAQUNGR1lMWp+wt7vAxce5sa+Oe5GmpnZ8fnJjcl5fVXGulXJrdJGcppunfXCWWldgVllvanFoUlVYWWVraZamo6mdn6mjiICdrqaMZVZYVEk/RkVDQTpDQkJHUmlkk6y7vsLEx8PFycS8mY6dn2RJTEdHQEBHQ0hTVWmdn62yvMXJzMjLycW+uLGkmWlVT0k/Pjo4Oz49PUZJS1FUeKmok5qvt7CsrbK3t7u6tbCqnnt9fHFpYF5hYl1TTVZXUUhES09NSlBgamtdfaSen6inn660ubq6uLG1saevtK2loKGglGttdImil35vcHtvWFpsXVJSS1FccHFlcY56YV9tboiVjIqIgnJ4Z2JdYFpPWVRNUFFagIuXoaizuLm5tqeqrqynnqKgmp+VaVZSW11XWVhdY1lXWnqAcnZ1fHiFkJ6eqaupsK+rrqmopY5maZqVbVxWUlZeXmJYVGBxcoWSkJWfqKirsrCtppuVko9xamdgVU9MSUZERUpRTk1Wan+SjIueq62ztbK0ubqrqbGtnJWNbmFbVldST1JOSFBaWldaZoyHcYmZpKafpaajpaWckZiUjXF1dmZeWFJUX2Bnc2hwfn2Wnaaqp6WwtKSXnaCWi4x9a2RqcFhRV2FhWVhZY2xtjZ2inZydnq22s6uin6eorquloJmJcmNYVlNiZ15VV2NscW1ubmlsiZ6Ybml/lph+e36KnKWhmZukop6kpqGRdYKIf2tcY2xjW1NbaGdnZW+HlZCMmqKkqqyrqquhk5Kgmmtjb15RUVpQTFJYVVFcY2dnaoiYlJympJ+Vm6Oln5qdmZWVioiNcmldVVhYWVJTV1VUU1RVXmx2foeToairr7Ctra+qoZF7cmdbVFFRUExFRUxPSUhNWlxWV2mLiY+an52fqKWbmJmXl4+Db2VjXV9eXF1qeXduZGVtkJ2jpqmtr7O6uLa3t7Ozs7e4saOcqqqYlaOji216o52Ml5NseZOWoZJ8hX6GjI+VoaSZnKuxsK+spJ2lqJ2EdG1oXVlUUVRVU1dfZ2RdX2+VnZyYjp2hlZWSmJyMcGZgY1hTUEhJSkZCQUNISklKTFBQTlFXZG5ub3h0am9lYF9va1hTVFNXW1RKTmFrZWJripukpKu3uLu9uLCzubSvsbGnp66xq6evrrCsqbS4tLCztLCxsbOzsLW4tbKzsqelr7KtrbCtq6ijnpmWinZ2emdXU1BQTVBTUU5OU1RRVFRRU1RXV1hZUlJRUlRQSkxPTExPT09NS01QUVJUVlhfdHqElaCmq6+wrq61t7e2sK6vrKSflXuEjXBnb3Fqd4+PiZCQhYqVlJafpqainqapqamqpqWmoJuYk41yYl1ZWlxWUlNOT1RXWltdZG55eZCXmZiXnZ6elIl/g4qEdWplXFhXV1hVVVtZV1pVWGyIi4V2a4OXhH6CdG9pZGFaU09UW1hWVVVYW1tbYGxra4KDe4mSk5ieoZ+doJ2TkJien5ubl4yXcXWkqqOVl5ulr7CwsrW1sKiwtLOzsrGuqq2uq6ulp6iioaWkn5mYlo+Li5GHd3ZzcXBqZ2hnaWxkX2NqeG9nZ2drdW9maWtmX1lXWVlXV1VQUFZbXFxaWmBmZmRlaGlxe3ZvaW92b254e4F4cnBwdXl4gIl/fHyAeXSFj4h4eXuHjY2QkpaTkJOUjomNkpWSjYaChYR8en14foB7e3J7jHxzhpCIg4+HcHONkY5/eIiLiHV7h3t4hYt/doOIfXKCiI6HfY6NcnWYmIB+lpqHcoWViHyLi4x9dYuGc3SFjYR3e4R/dXiCgnt5fXd0d36Efnt7foF+ent/fYCBgYKBf36AgoODgX+BgoGAgYGBgYGBgICAgICAgA==',
  hull:'gHprX1dRTEpJSktOV2Z7g3+IlZN1Zoi3zdbWz8KtkXJodaa8w8C6wtHZ3d/h4d3Uxrq5vL69ubGqppphRDYuKSksMjY2OD1Jaai8x83Q0M3Cp2NORkJET2JrZGBbSzw1NkJipbOzn1Q5MDVWvtLY1tLMxK5TNislIR8gIykzQmSlsLG4x9bh6Ovr6OLZzsG2rJxlTk52vdLd4eLg2cmyrLzJzsu+oFdANTI4Qz0pGhMQERITFBYYGx8nOF2qwNDa3tzSvZRkaJu5xsWzgXSpvL2ub1NSWFxTQzQoIR8lOHm3vb7G093f2MJWNzlVsLyRMxwTERUgN5rI0c/FsJaoxtnk6+7u6d7JdkA5QnK/z8+5SSkaEQ0MDQ8RFRwsUrvO09LKvrKro2o/Kh4ZGBshJSYkIyk5ndbr9/z69Ozp7PL2+Pbv3pYxLDlmtcG9m0g8TbrY4d3DQiUbFhINBwMBAggSJmPS5Ono5ODi5ubdv0QrIyAfICQuP2e30eDp7/P08uzj2c/GtFc0JyUqMjg8PDYsIBQKBgcQJXTIwlsvKDvD5PDy7uHIg1uv1+r09/LmznQ8MC01XsXX2tfRzcnAtKyytKBROzQzKx4SCwcICxAXIzhutcPIyczU29rIRR8VGCuy3+vt6+fl5ujr7/L08efLPiEbHik7RjkqJCk+msHIx8TCwLqLNRwQDRIhS8fa3M5aKBsaI0DB2+Ph2MzAtX1BMjI9Ul1gm8TT08N/S1Wjs1kmEw0TMdXu8ui5HwoFCBdQ3/H29fDq49rQwZA/LCIcGBUWHzvJ5/L18efPSCUeIzJct8GsQCUeJlDN3+Hcz7udf5ClradsQzEkGhUXJ6Ld6Ofbv1tFW7vT2tfLvba1oUIjFRATHTNpsbKnoaq0tKuXf4CVoa28y9bc3tzPbyYTCwkNGC+VzNbX1dbZ29nRu18/PmjL4uvr4MdoSU9phWJAKx8ZFxkeKkKoydHQxHIyIR0kOqnM0MacRTtayuDm5NrKvMHN0sdeKx0aHig5cMXZ4+jr7e7t6N/LcTIhGRgcIiYmJiUjIB8kNZ3O1tCySjg+ktDj6uzp4MpqNyonKjVDRDcvNFTD2+Tj1q9DNDdCS0c5Ly00S6nFy8OUPComLD5xs7eWQisiIitf1uvz9O7hyIJPU3GUZz0qJClGxeHs7unezbmkdlRFPj9DRT4xJh8cHiIoLzdDUlVDMCQeHytd0ePm382oeaHA0dvh5eXh1LNNQFKtxcnAqWtRRTs0MjU9REA0KiQjJi9Do8za39/Ywk4qHhkaICxJuNLZ2tTHoko5OUeQx9zn7u/r4dG/t7zCwrh0OSMYExISFRcYGRofKkq91NjQtlhCRWCwxMi2TCwhICUzVr/X4OPh3t3e4eTm5+bj3dS9WTYtLjQ7Pzs2MjQ8U6O/ycvJw7aPSDEkICIqNj04LygmLU7G3eTk4dzZ2Nve2slYLCIiKzlEPzQsKCs8ptXj6OXdz7dlQC8jHBkcJTZUhYFaRz8/RlFmmrPBzNXd4uPg2cy4hVZQT0pCOjUzMzY+Toi4ytLV1NHJuG8/LicmKzM+RD83MzI0NjtGZbLL2ODl5uXf1sm8rXVBLCAbGh0kMUyguLu5t7a5vcXN1NbSxaJVRkRJTUxEPTtDXaCoj2iFtsrS082+jUc3MjAuLC02TqS9wLJxSD9DV6C9x8vLyMO8sJVVOy0kISInLjxzxNXa2M+/ppetxNLa3NnRxK57UkI4Mi8yOklnnbHAzNPW1M7Cq3JbWmJvfXBUPjEpJSUnKzE2ODg9VLDP3ubn4MxbLSEfJTRasL65pW9ZV19ve3VpaIOswtDY29vVya1XPjU0Njo+Pz8+Pj9ET2NuWkc/Q1absrWxra2vs7vDx8a/tbK7xcjFwL3AxsrJv6RbSUdOVlFCNi8sKisvO16zxcjDr2JGQk56p6uYWkAwJyMjKDI/VZa2xMvNzczMzc7OzMnAsI1dTklNYZ+zsYdGMywrMD9vusvR0MvAq3BRSlBfcm9fVlNYaYuWiW1kb5astrq+wcTDtGc+MCwtM0Jiqr7Iz9TZ29rVzb2YUD01NDg9QUA6My0oJSYsOV66z9jc3dzZ1c7EtqOGZVNGPjs7PD9CQ0A8OTtFZrHGz9PU0cm7mFZFPz9ETmF6dFpJQD4/QUJBQUROdLPH0dTU0Mi7tLzIzsy7WzMlHyAmM0p+p66rm21ZVFyCq7q8t6+rrKyjhWBUU1daXV5dXl9fX2RwjJ6lpqWmqq2usbe7vLajcVlSUFFSVl9yj5N2Wk5NWGtwW0g7NTU6R1xycWVgaIyotr3AwcTK0NTUz8GhVUA3MjE0O0hhl6inmHyEpLnGz9TW1dHJuX9GNzExNTk9QktYb5ywu8C+t6udmJ2jo5ZtUkI4MzM4Qk5YXF9lb3R4hpqrt7q2qIFcUU9NS0pPYpy2wMO+sIlbUVVmk6eusra7wMC7qm9QRkRIUmFucXBsX1BHREphorrDxcG3nFpGQEFKWW+Ch4eFhYyTnKavtrq8vLizraedg2FVVmJ9j39gTkVBQkZNWHGkusXKysa8rplsVkpBOzc0MzQ3PklelrLAyMvKw7WVW01NX6C6w8O9sZ57ZF5hd56vuL3BxMfGv6VONSonKTFBZKm7wcC3nlpFQEqEvMnIuHdIPTo8PkBAQENJVGNxeYCFh4aIlKa2wMTEwb68vL27tKBmT0dIUmmRm5R3YVdXYYSjrrCplGFLQkBFUnKousLCuaBgTktPWGNtb2xtgaCxuLeqhl5VWGaClZiRf25nY2NodYR7YU1BPT5FVHafqKaYalFFQD9DS1lqf4+erLnDytDT1dTQyLViPC4pKjNIjbO5tq6tucjR1tXOwKhxXFteXVNGOjIvLzVDZKm6vrmpfFdKREJBPz9BRk9dbnJnY2yQqba9wcTFxL+2pYRjV1NSVFdZW19rjaStraebkJOfqa+xsbGvqZ+KZ1RIQD0/Rlqfu8bIw7efalpXWFVMQjs4OkFPaJWjpaCbmZmZl4xrVktFRk1dfJKJb2dvhpCCZFFGQ0dcqMXT2tza1c7EtaGIdm9nXlRNSUtTYnmSmpmJaFdOTE5afai5wsXGx8bFwLSRUj82MjQ5PkE/Ozg3OT1ETlx3m6anoJB9gJWjp56BaHSpw9HY2dLCl01AQEpimKmpnHRYS0ZFSFFihJynsLrDyMnFu6JhSkE/QENHSkpIQzw2MS8xN0RjprnAw8PAurGlmZegqbG0tra3t7Wpb0g4MjM7THOiqJ+HbW2KprW9wMC+vL2+v7uvhFBAOTg7RFRuinlZSEBASnCyxMvLycbExcfIw7eXWEdBQENJUl9uc2pdU0xHREJES16cuMTIxbqdWUU+PkJHS01LSkxUaJersrKrmm9UR0NFVI2zvr+5rKChrLa9v7uzpo5oVktFREdPX3+aoqWmqaupoIpqYWR0mKivr6qceF1QSURDREZJTFVomK62t6+cd2h1nrO/xMTBuq+YZVBHRElakLC8wcG9tKSBYlZQS0hGREE+PUFPeau2tq6YaltaYGlpYFpdc6O2vr+5qotlWlZTUE1KSUxXc6O2vsHAurCjl5CKdl5NQz4+RFJ6qba5taiHXlFPU19vfXtvZmeApbfAw8C1oXVkZ4CbpKOXemZhaISgr7e7vb25sJtlTkI8OTg6PkZXg6avsKqinZ+mrK2liFxMRUJESE9XYWpvbmlna4Wktb/ExcTAurGklH9xbGhiWlBHQkBDTGCWr7zDx8jGvq58UURAQ0xbbnZoV0xIS1Zqi5iXkIuLjI6Ke2xjXlxZWFlheKG0vLy1pHFSRT8/QklUZoWVmJmeqrW9wLyrbExCRE9qnaqqo5R6bm97kJufnZeLfoGTpbC0samhnZ+hoZmHal5cZ4+ptrzAw8K8sIxXRTw4NjU3O0FMXoahqaqll3FaT0lHSEpMTE5TYpCsuL6+vLm1r6ecinRtbXmYrLrDx8fFvrOebVZMR0dNWXqisLa2tK+qpZyCX05EPj0+QURJT1hne4eEe3BnXVZRTk9RVVlfZnOKmaKmqq+ztri3sKFzV0xKUGGUr7zDxsfGw72wkVtKRERJVG+drrW3trGlgllKRENIVXSeqKaVcmBbWl1ldI2bn5uMbl1UUE9SV2BtgZaipqKTbVhOSUhKTFBUWmaDnKaqqqutr7CqmnFZTUpKT1dhbYKWo62zuLq4sqaObGNnfZiipKGcmJmfpqqqqKelpqmqp518W0tCP0BFTltqcGZYTUhFRUhMUVhga3uNlpufoJ+bkHRhW11slau2u729u7i1r6WYi4uWn6SknIpyaWp6mKmxsq6mmYh7gIyVlo97ZllRTElISEhISEtSYYajr7Szq5lxX1hXWmFxjp+mp6KUcmFbW2Btg4+MdmRZVlhhdpelqqysra6vrquikW9dVE9MS0pKSkpJS1Fbb5WosbW1squhlY6Qmqawtri5t7OsopBwYFhTUVJUWF1kcIeYoaKekn9ya2dkYF1bXGBod46an6KinpaIdGZgXl9iaXWIl6KrsbS0sKqfj3BfVE5LTFJghKKus7WzrqeflYJtYFlWWFxiZ2loY15XVVZcaoeYnZqRgXBqam5zdnh7g46Vm5+gn5qPemtkZGt/laCin5iMgHl3d3t8eHRycG9ub3Bwc3qIk5ujqKqnnoVlVk5LTVdyoLC4vLy6tKqdjHhvaWVjYF5dYGd2jpuhoJd/ZltVVFdfcpGdoZ+bmJeZnJuSdl9QR0NBQkZMVWFrbmlmZWyBlqGmqKWhnZiTkJCSl5qYkoV2cHN9jJigp6qqqqmmopuTioaHjJKYm5ybmI+DdWxkXVdRTk5QVVpfYWBfYmdzipeeoKOorLCxsKylmodyaWlwhZiho52JZ1hQTE1SXXabq7O2trOwq6ain5qRgnNvb3BwamFZUk9OT1FUW2V3jJaZlo+GfHd1eYGMlZqZj3NhWVVWW2NueoeTnaWrrq2llHFfWVleZGloY15bXWRue392bWpwhZmjpZ6GYVJLS1BegaGssK6qpaGho6Sim5B9b2lmZmdpbHWKmaKmp6akoZ+dm5iVkpGUmJyfoKCeloduXlVPTEpISElNV2yZrbe7urauoYxxZ2dtfpKcoJ6Td2JXU1NXXGNteIiWoaisraqlnJB/b2VeWlZUVFRUVFNUVlpganqOmqCjpaeoqqyvsK+pnH5kWVRSU1dfbo2gq7Cysa2mnZGDdWtjX19lcomXnqGhoZ+YiXBiWlhbZXiQmZqVi3dpYVxaXGJtgpScoaSlpqakn5R8aWBbWFdZXGBla29wbWloa3B6ho2PjYuMkJWZmpmXlpSPg3NnXVVRTk5RWW2YrLa6u7q1r6ecjXZqZGVqc3hwZVtVU1NWWl5kboGTnKGko5+alpWYm5uXkop6bGFaVlZaZH6bqK6wsK2ppJ2TiH96fIOMkpORin5wZmBcWlpdZHGHlZucmI+AdG9tb3N4enp3c3Fzd3t/fnduZmFgZGt1gYqQlJmcnZqTioF+g4uRlZeVkYl7b2hlZWZoa291e4GGi4+QjouHhIOEhYWDfndybmxsbW1sbGxucXd8f4KDgX58enh4eHl7foGHjI6QkI6Jgnp2dXl/houOj5CRkZCMhnx0b2xra2xwdn+JkJOVlZSSkI2IgHhycG9wc3d8gISJjI6OjYqFf3t5enx/goWGh4mLjI2Ni4iFgXx4dnV1dnh6fX+BgoOEg4OBgH9+fn5+f39/f3+AgICAgICA',
  drag:'gIOKjXVlY2uIiG6PkllDQ1FwpLK7xsWpVG6noVRQcaPCrkRMsK1qOjM9RViuwriYoKmWSGG7u7imYXW9wL7AnE1Ib7q0hFZAN0JVUUpZnraoW0paq2JPsMWpnMTOyKdpq6lCM0GNp09Cb4FCMEjCwpJYrMfJvoxgobuvqrG9w7Q/LDNAQEmDn4RZXGRhRzA6udbWyLu4YmS9vp9MSDQoKC9FUlWvtplrXFNWqqlzb7vFv7y0qbSsXz1clkI+X6fApj5Idm9PgczYvTAtVMbVyJVOZLGZO0mxgj5KV1ylPT9lRjlHdbG9utHUsaG/v7FBOkk6S83HVU1Pim00TsauUWxrqMCuw9GyWJycrbR+SFuwwV5BwMlQNjYzNEBRPpPe3c28p0FEtoZDQmvBuC8jV8a9UDA1R0YzICnF3rY8bM/XwUl42djDVWXCwr2zw703Lzw4Myo3oszHUTWy2tSoUqy6eC0re9DAU7zYzYA+OTQkL4rTyFY7SGdQQE69z2AgL6vB0NrXy7dQOWOxYzg1lWw7gdDCUSomLFqnXbjW17mjs8vBVzNexqY2M16ipysij8ydZUlDWYq3ttfhxTkrMj0+OSpr09fNv11AgoSSiU1VTiclQNHk59NLUIWESkRixZw7pNvftqGzOSIpMjhdv9TUya1JP7HDZkZBOWGav76absrDMzVBRj4/SX63tVxwws/j2S0eRKJ1PlzKz7aImHq2SCknKys10ObUsq8zLktIas3e59kxHTK1wIWawbBMKyEoNDFJ19q1Z7C3tlQvKzSt1N7UvmuhZUyq0s1QJyUuXM7Pz5glI0G1sWzGybjHmTlKuL09JicoM6Tc397bdi86e7p5NSQnVbHRzmk3R2ZSoExf0dS9zN7NQyc4V6Koq7JAQzIvQ2LR2eHizicYO9bfxreuakEtOEtfVTYyMVx1lay71sRTx8w0LVmuszVJo0hgysdDIitVLC2d2uPg1Vs4SUM4UFh/u4FWuNLLok9pxLlIKTdmt8bKvrzO2KYuMFdkY8q/PjVDlqKymUJBSzc1f9LdkzrB1IQxMDg3KjvA5OngrjAvXKCeRC4/YFpOTba5mqCPLSVo1d7Ar9C5Kiu92NzMczYpRDI2v2q52o8jJFest7KiOC5ey8VWubugoj8oGyBMyN/dzNm8QkE9MjVIS8jSszg4xLo8QKKqyrlJTmbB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1tnTx76NNiYoKjAyM0u1ztTQsEszKDeQ1N7LXD03QUZSpMPHtIRYZI9iSkxWPDA3UFVwx8yuWkcyKDOXu8Xa4NnJw8zZ3d7LXVBVSzwzLCgwPFJBMDdirJ2DkJ+grrurgJ3BxsOsclBSr7mzvLqmq109PlBOMSQhKTQ+YLTIx8S4eF5djrXS1823Y0E0P63HwaFUibbIysWzTjYvJR4kMmG8vquews7JuLTJ0cO1TCgeHyIkLEu509vTzdje0sO5qKFiMCk4uNzh2c2PMikkISAoRMPX1c7Kt1ZurKyVlVIzMC4tOHLI08ONSTguLES3v59dWU5FPUuhpGRfj6mzydPQw6lPLiEkOZ3H1+Dd0r2TaGidvcO8pJi/x87PwKNWNy8tKiojJSkpN5LP3djFw8SnjLPAv55ZmL3CwYE3LSspKDZ+sU8wN0pPeZhKQmS80dXRxcPKx6BBQViAWEdDQUFASEc6YNLd0bJ8TEi02+Td1cy8oEozLjEqJCczQUE+KyAoTqK/0c+9opm0ztDNzcR4Njhkus7R19rLtbu8trB2T0pDMy4yQprCwp9AKiYwOjliwsnHv5pdVpyopGY9MjNDV3uRcVGdydTLj3a9xbuUQTU1NDQ9NjhTnbi7vbNgUHnE1NC+r62kgHOztrS7tLPIx3Q5LSkxV6y7vrdaOC81SZiyp3VkiWVKV2dnaqjN2NjETzU+U3+oqq+9wbu7vr6ta0c+ODAxOklObbKzjlxoX1OBq6dmQ1axt2U6N0SYsmhIhLyualJPUlBTXqi/vbCObIeqoYGMoJuZVURqwc3IurWkT0hPS1pvoJ1yU0ZJXWhmmMHR1c61f5+xpVhFREZUdJhnVElJVFtgbXVfUF6LrLGld1dTX21rmLq+qHyIdFtgfJSkp620pGpppK2moZBwd4ZeWICcdFVJS2F5eHBhXGNocJOHZVtgY1xVVWmPqbOzq5+XjYp6bW1raW57kZ6WgHN2jJqbj3dudIaPl5CKf3N2iZGYmIt1bGppbnmHk5mbmI5/fYN/cmtvdHF0eH6GiYmJhX11c3V7f4GCgYA=',
  latch:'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',
  rumble:'gH11bWZhXVtZWlxibH+Vo6yzt7u9wMHBwb+7taybdFpMQz05NzY3Oj5ETl6FpbS9w8fKzM7P0dHR0M/MyMO8sqWQbF1UT0tKS05UXnSbrbjAxsrNz8/Pzs3Kx8O+uK6eeFtMQjs1MS8tLCwtLjAzOD5JXJKywcrR1dja2djUz8a3mVlEOTMuLCsrLC4wMzc8QUlSXGh3iJGXm6CmrbO5vb+/vLevo5N4amVlbYKaqLK4vcDBwsLCwL++vLm2sq6ppaSmqq2xs7OxrKWYgmpdVlBMSEVBPTo3NjU3OT5GUmqYq7W5u7u4ta+kk3BcUUlDPTg0MS4tLCwtLjEzNjo9QENFRUNBPjw8PD1ARUpSWmNudnh1cmxpZ2VkY2BbVVBLSUhISk9WY3yZp7C2u8DDxsbFwryyn3FXSkI8OTg5PURPX3ePlJWVmJ6lq7CztLSxrKSYgWxhWlVQS0ZCPTo3NjY3O0BIVGaHnaarraqkmIFmWE9JRkREREVISk5RVFVWVFFNSEM9ODUyMjIzNzxFU3Kis7zAwL66ta6mnJGBcWVbUUpGQ0NFTFh4o7S9wcLAvLSspZ+ZkYBtXlROSklJS05SWGFzk6Kpr7W6v8TJzc/R0dDPzMnEvLCWY09FQD9AQUVKUVpnd42aoqeqrbCztba3uLm7vsHExsnLzdDS1NXW1tTRzMW7r5+Ib2hobHOEmaq2wcnR1trd3+Dg4N7b2NTQzMnFwb22rJt7Y1RKQ0BARExho77M1drd3t7d3NrY1tPQy8S8s6SDYVBDOjMvLi0uMDI1OT1CS1t7nq23vcHDxMbHxcC6tK+qnHpaSDw0LiwtLzU/UYWtvMXKy8vKycW+tq+iglxLQjw5NjQyMTM1OT5GVXGYp6umm4BmXFVSUlNWV1tneJCfp66vrKefknhhVVBNSUdGQz02MCwqKistMDM2ODxARUxUXmyJnqessbe9wcTFxcK7qoBUQzgyLywrKiorKy0vMjQ2Nzk8PkFIUVtmg5ymqKSahGZUSUE8ODYzMTEwMTAwMTI1OD5GWpq4yNPZ3N3c2dTOw7agaEw+NS8sKiwvMzhASFNgdZ2wusDEyMvLy8nHxcTDxcbHx8O8sJtwXFFMSUpOVmWJo7C4v8LDwb+5sKGLeomfrbrDyczMzMzMysjGwLWhg3l4f5WkrbGwq6WdinZ5hI2brLe+wsTHycnGwbmvoYRnWlNQUFNYXGBhYF5eZn+drrm+v7uzqpyFcHB2c2ljYGd4jqGqra6trKuknJaWlpGQkY+LiIGHkZCSmqKqr6+vsbW3uLezqJl0XlZRUVdcYmRxi5GZpKyvs7a1rp56X1BJRUNDQD05ODc4Oz9FTFVge6S3wcjNz83Iwbami2paUk1LSUhLUFZcaoyhrLS7v8C9t6+sq6iknpiTjH9rW1JOTU1MUFpjb3mKlpiYi25hWE5FPz07ODUzLywrLC4wMjIyMjM2Oz9ESkxOU1pqg4qFb15UTUxOT1JQT0xIRENAPTk0MC0rKysrLjA0OUFMW3CQl5SVmp2Zk42Icl9VUExHQ0NGSUlKTFBWW2JyiJWenJaJe3NsbGtsaGBWUE5PUFFVXmlsaWdvhZWkr7a8v7+9vLy7uLSwrq2rp6Shoqmtsbe8v768ubi4t7m8vr27ta6opqepra+urKikoaGjpaSioJZ4YFFIQTw6Oz0/QkdQW2uRp7O6vsHCw8C+urawpIZeTkZCQkVLU2B3l6WwusHHys3Oz8/OzczKycfFxMPCwcC+vLu8wMTIycvLzMzNzs7NzMvIxMC8uLa1sq6oo6CcmpyfnJOGcWVdVEtDPjo5Oj0+Pj5AQ0VKTlJWV1VTUE5OUVdhdZWhqK2vsrS0tLWzsa+vsbOztbe5ubi2tLKvrbCysK2oo5+ViYqRmZ+lqamnp6mrra6spZeAaFlORkE+Ozk5OTo5OTs/RElQV19kZGRmanN8h4Z3Z1lPR0E+PTs6Ojo8PkJITVNXWl1dWFRTUlFPUFRWW19jaGZlZGNqeJCdo6isra6ur6+sqJ+PcV5SS0VDQ0ZKT1ZfbIGUnaKmqKimnYpsW1BIREJBQUA+PT09PT4/QEFAPjw6NzUzMjIyMzQ0Njg7QUpZdZ6rsrS1tra2tbOwrKOTgoKOm6izub2+vby6urq5t7Svp52JbVxRSkVAPjw7Ojo7PT5BRUlOU1hdX19ia3yOkoyFe3Jta2tnYFtYVlZZYGp3jaKutbu/wcLCwsPBv725trOwq6ilo5+cm5ygp6yws7OysK+urq+vsLK0t7m8vsDCw8TEw8LBwL25ta6mmol+en2Jjo+PkZefpaissre7wMPHys3Q0dLS0dDOy8jEwr+8urm5urq6uLazsK2qpqGZlIh0aFxSSkI7NjEuKiclJCMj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Uk9RWWiMoKioopeDcGtxhJilrbKxqJBiUUtMUFZbXl1dX2Z+n6+2trGki2hbVlRTUU9QV2iVrbrAwsG9uLKqoZR7Z1xXVVVVVVRVWF1iYl1XU1Rdd6Cwt7i0raCNcmRcVlVVWFlaWVdYXGZ/nKy3v8bKzMvJxr6vjl9RTU5TW2h4hYh+bVtNREFCSlyPqrGtmmlUTE1VaZipsLCtqJ6Qe25sbnN2cmxnY19eXmWAorC1tbGpmHJbT0hEQkJERklMTU5LRkE9Ozo8QEhTX2ZmY2JldpuxwMrQ09PQzcjDvbawrK6zuLu9vbu5t7e6wMbM0NPT0c3Gu6mFXk1DPDg3OkFReam4v8HBvrm0r62rq6edhWhdWltcWVJJQDk0MTAvLzAxMzQ1NjY3ODo9P0FBPjk0LywrKy41QFSHrLnBxsvQ1NfZ2dnX1dPQzMfAuLGsqqywtbq+wMLDxMPBv7q0qZRpU0Q5MSsnJigsMjtFTFJXX3CZr73GysnGvrCUY1NOT1NYW1lVUU9QU1dcYGNgWVBIQ0FCRUtRWF9lam9ydnyEgW9bTEE6Njc9TXmvwMjNz9DR0NDQ0NDQ0M/NycK2m1xFOC8qKCgrMDhCTlxobGhgVk1EPjw9QUlWeae4wsnO09fZ29rZ1dDJv7Oig2ZdXmmOqLW9wcPExsjKycfCvLCaZU5COzYyLyonJCMjJisyPEVPVlxiaW9vaGFcWFZVV1tgZ3WIkpGCZlRIPzo3Njc5PUJIT1lul6mytre1sq2mmHpgVE5KSUlNU2B7oLK+yM7T1tjZ2NbT0c7MysS5oGNLQj08P0ROW3GRnZ6VfGJRRTw1LywqKissLi8yNz5JWWt7enBoZGdzjp6nrK+wsbO1uLq8vb6+vb2+v8C/u7OkfFhIQDw8QEhYhqq4vb24rpluXVpjhqm7xcvOz87Ny8jFwbu0qZBgSj0zLSgkIR8dGxobHSIpM0JYiKi2wMfN0NLRz8zKyszQ1Nja29rY1M/JwbakeFhJQTw7PEJNYpuzvcLCv7isnIFrZGNma29qYFRIPjczMC8uLzI1ODxDTV+SsMDM1dzg4+Ti3tjOvZFKNiskIB4cHBwdHyIlKjA5SW2vw9DY3uLk5OLe1su2bUU4MjA0PVGavczU2NnZ19XS0dDQz83Jw7mjZEg6Mi0pJiQjIyMkJyovMzc3NjIuKikqLTVDYqvBzdPX2tra2dfTzsa9tK6rq6upo5yQgXZxbmljX11dY3GQpLK7wMG/uKuRY1FGQDw6ODc2NTU3PERUj7jJ09re4OLi4N7Y0MOqYkY6My8sKikoJycpLDA1OkBHTVZfZmpnXFBGPjk2NztFXqjBztTX19XRzMbBvLe0sa+urq+zuL7Eyc7R09PSzsrCuKV3WEtDPjs5Nzc2NjY1MzEwLi4vMjhBUG+hs77FyczOzs7My8nHw72ynGVNQTs3NTU2OT5GVXymtb3Awb+8uLGonIhpWU9KRkRFSE5YaY2hqa2urq6vsLK0tbW2t7i5u7y9vLmyonhWRz87OTk6Ozo4NTIvLi0uMTY8Q0pRV11kboOYpa61uLq6uLWvp5yMd3B2j6SzvsbKy8rHxMLBwsXHyMjGw7+5s6yjlHllWE5GQDw5NjU1NTY4PD9DR0pOUFNXXWNpbG5xc3Jxb25xc3h/ipWcpKqvsbCrnXZaTEM+PDs7Oz0/QkVJTE9TVlZVUlBQVGSUsL/HzdDS09XX2dvb3NvY1M/IwLeupZmDZ1hPSkZFRkhLUVhfYmBYUEhCPjs4NjMxLy0tLS0tLS4vMTQ6QlBpm6+6wcXJzM7P0NHR0M7Kx8O+ubSvqaKWgWpeVlBOTU5PUFBPTk5QU1lgbIOYpq6ztra3uLzAxMjLy8vIxL62rJ2CZVhPSklLU2B8nKqwsa2gfl5QR0E7NjIuKykpKissLS4vMjdAT3CmuMDFx8fGxMLAvr28u7q4t7e4uru8vLu5trCol3ReUkpDPjk3NTMzNDU2ODs/R1V0oK+3ur29vby6uLa0sK2ooZqTjIZ+dm9sb3qUqrnDys3Ny8fBurGnmoNmV01HQ0FCREhNU1tjbHeHlJyjp6uvsrW3uLi2squgjXJkXVtcYm2AkZmamJCIgoOKkZebmZB3ZFhPSUZEQ0RFR0tQV2JxipieoKGjpKSjo6KgnZuZmpucnZ6foaKioaGhoqKioqGfmpOHeG1kXltZWFlcX2NmaW5yd3p6dnJua2psb3R5gIWGhH94dHN0eYONlJmdn5+enJiTjYR6c21pZ2ZmZ2dnZmRkZGdrcXmCio+Sk5OTk5KRkZCOjYuJiIiIiIiHhYOAfnx8fH1/gIGBgoGBgICAgIA=',
 });
 // [duration, mix peak, [recording, onset, playback rate, level][]].
 const recordings=Object.freeze({
  shot:[0+.044,0.085,[['snap',0,1.31,1],['plate',0.01,1.23,0.2]]],
  impact:[0+.066,0.095,[['hit',0,1.09,1]]],
  enemyDown:[.118,.074,[['drag',0,1.69,.54],['snap',.047,1.08,.52]]],
  armorImpact:[.086,.106,[['hit',0,.91,.8],['plate',.012,1.53,.4]]],
  guardImpact:[.142,.128,[['plate',0,1.59,.85],['latch',.041,1.62,.35]]],
  critical:[.003+.103,0.154,[['plate',0,1.1,1],['snap',0.031,1.1,0.35]]],
  towerHit:[0+.16,0.17,[['hull',0,1.0,1],['hit',0.031,0.83,0.44]]],
  wave:[.075+.109,0.073,[['snap',0,1.08,0.6],['latch',0.053,1.22,1]]],
  criticalWave:[.17+.112,0.171,[['rumble',0,1.04,1],['hull',0.13,1.12,0.7]]],
  clear:[.082+.14,0.08,[['latch',0,1.13,1],['plate',0.086,1.2,0.34]]],
  reward:[.105+.145,0.088,[['latch',0,1.25,1],['snap',0.099,1.48,0.6]]],
  boss:[0+.44,0.246,[['hull',0,0.81,1],['rumble',0.071,0.91,1],['drag',0.22,0.87,0.29]]],
  titanLoad:[.236,.110,[['drag',0,1.11,.73],['latch',.126,1.37,.48]]],
  titanImpact:[.268,.193,[['hull',0,1.16,.90],['plate',.023,1.37,.60],['hit',.092,1.32,.21]]],
  bossKill:[.155+.22,0.214,[['hull',0,0.89,1],['drag',0.061,0.82,0.48],['plate',0.168,0.84,0.35]]],
  upgrade:[.075+.126,0.085,[['hit',0,1.37,0.58],['latch',0.064,1.3,1]]],
  ui:[.001+.033,0.036,[['snap',0,1.64,1]]],
  collect:[0+.058,0.044,[['latch',0,1.52,1]]],
  crystal:[0+.118,0.055,[['snap',0,1.26,0.5],['latch',0.031,1.52,0.88]]],
  mekikPulse:[.147,0.107,[['latch',0,1.86,.55],['hit',.038,1.57,.80],['snap',.060,1.60,.44]]],
  consoleConfirm:[.012+.096,0.059,[['snap',0,1.3,0.72],['latch',0.035,1.31,0.56]]],
  consoleWarning:[.077+.134,0.076,[['hit',0,0.8,0.77],['plate',0.081,0.9,1]]],
  radioTap:[.009+.068,0.042,[['snap',0,1.13,1]]],
  radioDiscover:[.079+.067,0.052,[['drag',0,1.33,0.48],['snap',0.079,1.28,1]]],
  radioBoss:[.14+.11,0.087,[['rumble',0,1.17,1],['plate',0.122,0.92,0.54]]],
  radioClear:[.027+.103,0.057,[['drag',0,1.45,0.29],['latch',0.048,1.48,1]]],
  crate:[.183+.23,0.185,[['snap',0,1.01,0.59],['drag',0.071,1.0,0.83],['latch',0.22,0.88,1]]],
  forge:[.29,0.090,[['drag',0,1.3,0.24],['latch',0.119,1.08,0.85],['plate',0.176,1.16,0.42]]],
  crateRare:[.24+.30,0.194,[['snap',0,1.01,0.59],['drag',0.071,1.0,0.83],['latch',0.22,0.88,1],['plate',0.35,1.07,0.38]]],
 });
 const weight={impact:0,shot:0,enemyDown:1,armorImpact:0,guardImpact:1,collect:0,crystal:0,mekikPulse:2,ui:0,wave:1,clear:1,reward:1,upgrade:1,
  consoleConfirm:1,consoleWarning:2,radioTap:0,radioDiscover:1,radioBoss:2,radioClear:1,
  forge:2,towerHit:2,titanLoad:2,titanImpact:3,critical:2,criticalWave:2,boss:3,bossKill:3,lootbox:3,crate:3,crateRare:3};
 const materials=new WeakMap(), foleyVoices=new Set();
 const softBattleTextures=new Set(['shot','impact','armorImpact','collect','crystal']);
 const frontBattleCues=new Set(['boss','bossKill','titanLoad','titanImpact','criticalWave','reward']);
 function textureControl(ctx,source,destination,key,battle){
  if(battle&&softBattleTextures.has(key)&&typeof ctx.createGain==='function'){
   const node=ctx.createGain();
   if(node?.gain&&typeof node.gain.linearRampToValueAtTime==='function'&&
      typeof node.gain.cancelScheduledValues==='function'&&typeof node.gain.setValueAtTime==='function'){
    node.connect(destination);source.connect(node);return node;
   }
  }
  source.connect(destination);
  return null;
 }
 function makeRoomForBattleCue(ctx,key){
  if(!frontBattleCues.has(key))return;
  const now=ctx.currentTime;
  for(const voice of foleyVoices){
   if(voice.ctx!==ctx||!voice.textureGain)continue;
   const gain=voice.textureGain.gain;
   const current=Number.isFinite(gain.value)?gain.value:1;
   gain.cancelScheduledValues(now);
   gain.setValueAtTime(current,now);
   gain.linearRampToValueAtTime(.24,now+.02);
   gain.setValueAtTime(.24,now+.14);
   gain.linearRampToValueAtTime(1,now+.21);
  }
 }
 const decodedRecordings=new Map();
 function decodeRecording(key){
  if(decodedRecordings.has(key))return decodedRecordings.get(key);
  const bytes=atob(recordedBase64[key]);
  const pcm=new Float32Array(bytes.length);
  for(let i=0;i<bytes.length;i++){
   const code=(bytes.charCodeAt(i)-128)/127;
   pcm[i]=Math.sign(code)*Math.expm1(Math.log(64)*Math.abs(code))/63;
  }
  decodedRecordings.set(key,pcm);
  return pcm;
 }
 function makeMaterial(key,sampleRate){
  const resolved=key==='lootbox'?'crate':key;
  if(!Object.hasOwn(recordings,resolved)||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000)return null;
  const [duration,level,layers]=recordings[resolved];
  const out=new Float32Array(Math.ceil(duration*sampleRate));
  for(const [id,at,rate,gain] of layers){
   const source=decodeRecording(id),step=rate*sourceRate/sampleRate;
   for(let i=Math.round(at*sampleRate),j=0;i<out.length&&j<source.length-1;i++,j+=step){
    const n=Math.floor(j);
    out[i]+=gain*(source[n]+(source[n+1]-source[n])*(j-n));
   }
  }
  let peak=0;
  for(let i=0;i<out.length;i++){
   out[i]*=Math.min(1,(out.length-1-i)/(.008*sampleRate));
   peak=Math.max(peak,Math.abs(out[i]));
  }
  if(peak>0)for(let i=0;i<out.length;i++)out[i]*=level/peak;
  out[0]=out[out.length-1]=0; // Canonical silent boundaries, including signed zero.
  return out;
 }
 function evict(voice){
  foleyVoices.delete(voice);
  try{voice.source.stop();}catch{}
  try{voice.source.disconnect();voice.textureGain?.disconnect();}catch{}
 }
 function stopBattleFoley(){for(const voice of foleyVoices)if(voice.battle)evict(voice);}
 function playFoley(ctx,destination,key,battle=false,variation,lane=battle?'battle':'console'){
  if(!ctx||ctx.state!=='running'||!Object.hasOwn(weight,key))return false;
  try{
   const priority=weight[key];
   if(foleyVoices.size>=10){
    const low=[...foleyVoices].find(v=>v.priority<priority);
    if(!low)return false;
    evict(low);
   }
   let bank=materials.get(ctx);
   if(!bank){bank=new Map();materials.set(ctx,bank);}
   let buffer=bank.get(key);
   if(!buffer){
    const data=makeMaterial(key,ctx.sampleRate);
    buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    bank.set(key,buffer);
   }
   const source=ctx.createBufferSource();
   source.buffer=buffer;
   // Rate changes add small mechanical variation without touching the game RNG.
   if(source.playbackRate&&(key==='shot'||key==='impact'||key==='collect')){
    source.playbackRate.value=[1,.973,1.018,.989][(variation??Math.floor(ctx.currentTime*997))%4];
   }
   const textureGain=textureControl(ctx,source,destination,key,battle);
   const voice={source,battle,priority,ctx,lane,textureGain};
   source.onended=()=>{foleyVoices.delete(voice);try{source.disconnect();textureGain?.disconnect();}catch{}};
   source.start();
   if(battle)makeRoomForBattleCue(ctx,key);
   foleyVoices.add(voice);
   return true;
  }catch{return false;}
 }

 const browserBattlePreference=()=>typeof battleSfxEnabled==='undefined'||battleSfxEnabled;
 function createSoundMixer({host=root,now=()=>Date.now(),battleAllowed=browserBattlePreference}={}){
  let enabled=false,radioEnabled=false,unlocked=false,ctx=null,resumePending=false,lastCollect=-Infinity,collectStep=-1;
  let lastQuiet=-Infinity,quietUntil=-Infinity;
  const recent=Object.create(null);
  let lastRadio=-Infinity;
  function resumeContext(){
   if(!ctx||ctx.state!=='suspended'||resumePending)return;
   resumePending=true;
   try{Promise.resolve(ctx.resume()).catch(()=>{}).finally(()=>{resumePending=false;});}
   catch{resumePending=false;}
  }
  const unlock=()=>{
   unlocked=true;
   const Audio=host.AudioContext||host.webkitAudioContext;
   if(Audio&&(enabled||radioEnabled||battleAllowed())){
    // Open from the actual gesture, not from the delayed crate reveal.
    try{ctx=ctx||new Audio();resumeContext();}catch{}
   }
  };
  host.document?.addEventListener('pointerdown',unlock,{once:true,passive:true});
  host.document?.addEventListener('keydown',unlock,{once:true});
  host.document?.addEventListener('visibilitychange',()=>{
   if(!host.document.hidden)return;
   for(const voice of foleyVoices)if(voice.ctx===ctx)evict(voice);
   if(ctx?.state==='running')ctx.suspend?.()?.catch?.(()=>{});
  });
  function stopLane(lane){
   for(const voice of foleyVoices)if(voice.ctx===ctx&&voice.lane===lane)evict(voice);
  }
  function setEnabled(value){
   enabled=Boolean(value);
   if(!enabled)stopLane('console');
   else if(unlocked)unlock();
   return enabled;
  }
  function setRadioEnabled(value){
   radioEnabled=Boolean(value);
   if(!radioEnabled)stopLane('radio');
   else if(unlocked)unlock();
   return radioEnabled;
  }
  function playRadio(kind){
   if(!radioEnabled||!unlocked||host.document?.hidden||!Object.hasOwn(radioCues,kind))return false;
   const stamp=now();
   if(stamp-lastRadio<650||stamp<quietUntil)return false;
   if(!ctx||ctx.state!=='running'){resumeContext();return false;}
   const ok=playFoley(ctx,ctx.destination,radioCues[kind],false,undefined,'radio');
   if(ok)lastRadio=stamp;
   return ok;
  }
  function nextCollectStep(time){
   collectStep=time-lastCollect>=600?0:Math.min(7,collectStep+1);
   lastCollect=time;
   return collectStep;
  }
  function play(name,options={}){
   const cue=Object.prototype.hasOwnProperty.call(cues,name)?cues[name]:null;
   if(!cue||!unlocked||host.document?.hidden) return false;
   if(cue.battle?!battleAllowed():!enabled)return false;
   const stamp=now(),priority=cue.priority||0;
   if(stamp-(recent[name]??-Infinity)<cue.gap||(!priority&&(stamp<quietUntil||stamp-lastQuiet<300)))return false;
   const Audio=host.AudioContext||host.webkitAudioContext;
   if(!Audio)return false;
   try{
    ctx=ctx||new Audio();
    if(ctx.state==='suspended'){
     resumeContext();
     return false; // Do not enqueue on a stopped audio clock.
    }
    if(priority>=2){
     quietUntil=Math.max(quietUntil,stamp+(name==='crate'?410:300));
     for(const voice of foleyVoices)if(voice.ctx===ctx&&voice.priority===0&&!voice.battle)evict(voice);
    }else if(priority)quietUntil=Math.max(quietUntil,stamp+180);
    else if(name==='collect'||name==='crystal')lastQuiet=stamp;
    const ok=playFoley(ctx,ctx.destination,name==='crate'&&options?.rare===true?'crateRare':cue.foley,cue.battle===true,name==='collect'?nextCollectStep(stamp):undefined);
    if(ok)recent[name]=stamp;
    return ok;
   }catch{return false;}
  }
  return Object.freeze({play,setEnabled,isEnabled:()=>enabled,setRadioEnabled,playRadio,nextCollectStep});
 }
 // Standalone previews own their gain and context without installing a second gesture listener.
 if(root.document?.currentScript?.hasAttribute('data-foley-material-only'))return Object.freeze({createSoundMixer,makeMaterial,playFoley,stopBattleFoley});
 const mixer=createSoundMixer();
 return Object.freeze({...mixer,createSoundMixer,makeMaterial,playFoley,stopBattleFoley});
});
