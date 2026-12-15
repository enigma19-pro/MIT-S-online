(function(window){\n'use strict';\n    const MIT_ROSTER = [
      {
        id: 'evasivo',
        name: 'EVASIVO',
        role: 'Interceptor Hipersónico',
        hp: 10,
        atk: 2,
        def: 4,
        primaryColor: '#38bdf8',
        secondaryColor: '#e0f2fe',
        glowColor: 'rgba(56, 189, 248, 0.55)',
        personality: 'Calculador, impaciente y burlón. Opera milisegundos por delante de la percepción enemiga.',
        lore: 'Cuando un núcleo de navegación orbital fue insertado en la Esfera estándar, la plataforma expulsó todo blindaje superfluo y desplegó alerones giroscópicos de plasma frío. Evasivo convierte la energía cinética rozada en sobrecarga ofensiva imparable.',
        passiveName: 'Ultra Impulso',
        passiveDesc: 'Carga +1 al recibir 0 o 1 de daño final. Al alcanzar 3 cargas, su siguiente ataque impacta automáticamente usando dos caras aleatorias del dado de ataque +1. No puede esquivarse, bloquearse, reducirse ni neutralizarse mediante invulnerabilidad (la bonificación de Muralla sigue aplicándose).',
        specialName: 'Ruptura Mach-Zero',
        specialDesc: 'Ejecuta un impacto de fase hiperveloz que ignora defensa estándar y otorga +1 carga de Ultra Impulso.',
        unlockCondition: 'Esquivar un ataque o recibir 0 de daño',
        minigameType: 'timing_ring',
        minigameTitle: 'SINCRONÍA HIPERSÓNICA',
        minigameHint: 'Detén el pulso orbital dentro de la zona cian brillante'
      },
      {
        id: 'movil',
        name: 'MÓVIL',
        role: 'Espectro de Desfase',
        hp: 15,
        atk: 2,
        def: 3,
        primaryColor: '#a855f7',
        secondaryColor: '#f3e8ff',
        glowColor: 'rgba(168, 85, 247, 0.55)',
        personality: 'Silencioso, impredecible y oportunista. Nunca permanece en el mismo plano espacial.',
        lore: 'Forjado a partir de núcleos cuánticos experimentales, Móvil fragmenta la geometría de su Esfera en tres anillos desfasados. Cuando un proyectil atraviesa su silueta ilusoria, emerge desde las sombras con letalidad amplificada.',
        passiveName: 'Sombra',
        passiveDesc: 'Al esquivar completamente un ataque, obtiene invulnerabilidad hasta su siguiente turno y +2 de daño durante sus dos siguientes ataques. Después entra en enfriamiento de 1 turno propio.',
        specialName: 'Salto Dimensional',
        specialDesc: 'Golpea desde el plano etéreo y activa evasión táctica mejorada para el próximo turno.',
        unlockCondition: 'Sacar 5 o 6 en cualquier dado',
        minigameType: 'phase_nodes',
        minigameTitle: 'ANCLAJE DE FASE',
        minigameHint: 'Pulsa los 3 nodos espectrales antes de que se desvanezcan'
      },
      {
        id: 'tecnico',
        name: 'TÉCNICO',
        role: 'Arquitecto de Precisión',
        hp: 15,
        atk: 2,
        def: 2,
        primaryColor: '#10b981',
        secondaryColor: '#d1fae5',
        glowColor: 'rgba(16, 185, 129, 0.55)',
        personality: 'Metódico, analítico y perfeccionista. Cada turno es una variable optimizada.',
        lore: 'Al acoplarse a la Esfera, este núcleo desplegó seis calibradores hexagonales y micro-drones de ensamblaje. Técnico reconfigura sus propios circuitos en pleno combate, apilando mejoras ofensivas y barreras modulares.',
        passiveName: 'Útil',
        passiveDesc: 'Puede acumular mejoras de ataque y defensa durante sus turnos (hasta 3 acumulaciones por atributo). Su defensa acumulada se conserva hasta recibir el siguiente ataque, reduciendo el daño en 1 por acumulación.',
        specialName: 'Sobrecarga Modular',
        specialDesc: 'Descarga energía calibrada y otorga +1 acumulación inmediata de Ataque y Defensa.',
        unlockCondition: 'Acumular 2 mejoras o acertar 2 golpes',
        minigameType: 'circuit_slider',
        minigameTitle: 'CALIBRACIÓN DE FRECUENCIA',
        minigameHint: 'Alinea el calibrador en el núcleo verde central'
      },
      {
        id: 'versatil',
        name: 'VERSÁTIL',
        role: 'Núcleo Dual Adaptativo',
        hp: 20,
        atk: 2,
        def: 1,
        primaryColor: '#f59e0b',
        secondaryColor: '#fef3c7',
        glowColor: 'rgba(245, 158, 11, 0.55)',
        personality: 'Equilibrado, astuto y camaleónico. Cambia de postura según la amenaza.',
        lore: 'Diseñado con polaridad magnética reversible, Versátil invierte la arquitectura física de su Esfera en décimas de segundo: de una lanza carmesí perforante a un prisma defensivo de cobalto.',
        passiveName: 'Adaptabilidad',
        passiveDesc: 'Puede intercambiar sus estadísticas de ataque y defensa en cualquier momento de su turno mediante mutación estructural.',
        specialName: 'Inversión Polar',
        specialDesc: 'Ejecuta un ataque híbrido que suma tanto su Ataque como su Defensa actuales.',
        unlockCondition: 'Intercambiar polaridad o empatar una tirada',
        minigameType: 'polarity_hold',
        minigameTitle: 'ESTABILIDAD BIPOLAR',
        minigameHint: 'Mantén o pulsa el núcleo dentro de la franja dorada'
      },
      {
        id: 'berserker',
        name: 'BERSERKER',
        role: 'Reactor de Furia Desatada',
        hp: 20,
        atk: 3,
        def: 1,
        primaryColor: '#ef4444',
        secondaryColor: '#fee2e2',
        glowColor: 'rgba(239, 68, 68, 0.6)',
        personality: 'Feróz, indomable y temerario. Se niega a apagarse incluso con el núcleo fracturado.',
        lore: 'El núcleo de Berserker sobrecalienta la Esfera hasta agrietar su carcasa, expulsando cuchillas de plasma dentado. Cuando sus sistemas colapsan por completo, su instinto primario fuerza una ignición terminal.',
        passiveName: 'Último Instinto',
        passiveDesc: 'Al morir por primera vez, activa una segunda fase con nueva distribución de dados, animación especial y el mensaje «una vez más...». Elimina estados que impidan su reactivación.',
        specialName: 'Cataclismo Carmesí',
        specialDesc: 'Sacrifica estabilidad térmica para desatar un impacto devastador con bonificación crítica.',
        unlockCondition: 'Recibir daño o bajar del 50% de vida',
        minigameType: 'rage_mash',
        minigameTitle: 'IGNICIÓN DE NÚCLEO',
        minigameHint: 'Pulsa repetidamente el reactor para llenar la sobrecarga'
      },
      {
        id: 'muralla',
        name: 'MURALLA',
        role: 'Bastión Tectónico',
        hp: 30,
        atk: 2,
        def: 1,
        primaryColor: '#6366f1',
        secondaryColor: '#e0e7ff',
        glowColor: 'rgba(99, 102, 241, 0.55)',
        personality: 'Estoico, inamovible y protector. Una fortaleza viviente de aleación densa.',
        lore: 'Al reconocer este núcleo pesado, la Esfera condensó toda su masa en cuatro placas tectónicas entrelazadas. Cuanto más castigo soporta Muralla, más se compacta su revestimiento reactivo.',
        passiveName: 'Revestimiento',
        passiveDesc: 'Comienza reduciendo 2 puntos de daño recibido. Puede mejorar progresivamente hasta +3 al recibir golpes. Las acumulaciones disminuyen tras 3 turnos del oponente sin recibir daño.',
        specialName: 'Impacto Sísmico',
        specialDesc: 'Golpea con el peso de su blindaje, infligiendo daño adicional igual a su Revestimiento actual.',
        unlockCondition: 'Bloquear o reducir daño con Revestimiento',
        minigameType: 'bastion_lock',
        minigameTitle: 'SELLADO TECTÓNICO',
        minigameHint: 'Haz clic en las 3 placas de blindaje para sellarlas'
      },
      {
        id: 'destructor',
        name: 'DESTRUCTOR',
        role: 'Artillería de Asedio',
        hp: 15,
        atk: 4,
        def: 1,
        primaryColor: '#f97316',
        secondaryColor: '#ffedd5',
        glowColor: 'rgba(249, 115, 22, 0.6)',
        personality: 'Implacable, creciente y abrumador. Cada impacto alimenta su cañón de riel.',
        lore: 'La Esfera se abre en horquillas electromagnéticas alrededor de un reactor inestable. Aunque inicia calibrando su potencia base en 1, cada impacto efectivo amplifica permanentemente su salida energética sin límite.',
        passiveName: 'Enfurecimiento',
        passiveDesc: 'Comienza causando 1 de daño base. Cada ataque exitoso que quite al menos 1 punto de vida incrementa permanentemente su daño en +1 (sin límite artificial de acumulaciones).',
        specialName: 'Descarga de Riel Orbital',
        specialDesc: 'Dispara un haz concentrado que aplica Enfurecimiento doble si logra herir al rival.',
        unlockCondition: 'Infligir daño al oponente con éxito',
        minigameType: 'reactor_bar',
        minigameTitle: 'SOBRECARGA DE CAÑÓN',
        minigameHint: 'Detén la barra en la zona naranja máxima sin pasar el límite'
      },
      {
        id: 'duelista',
        name: 'DUELISTA',
        role: 'Maestro de Esgrima Láser',
        hp: 20,
        atk: 3,
        def: 2,
        primaryColor: '#ec4899',
        secondaryColor: '#fce7f3',
        glowColor: 'rgba(236, 72, 153, 0.55)',
        personality: 'Honorable, elegante y letal al límite. Convierte la derrota inminente en victoria.',
        lore: 'Equilibrado por un contrapeso pendular perfecto, Duelista transforma la Esfera en dos estoques de plasma coherente. Su programación de combate brilla cuando su integridad cae al borde del abismo.',
        passiveName: 'Contraataque',
        passiveDesc: 'Cuando recibe un golpe que lo deja con 0 o 1 de vida (sobreviviendo a 1 PV), puede contraatacar. El 1er contraataque no puede defenderse y hace perder el siguiente ataque rival. El 2do se defiende normal. Enfriamiento de 1 turno propio.',
        specialName: 'Estocada Real',
        specialDesc: 'Un corte quirúrgico de alta precisión con probabilidad crítica aumentada.',
        unlockCondition: 'Impactar un golpe o activar Contraataque',
        minigameType: 'parry_slash',
        minigameTitle: 'ESTOQUE PERFECTO',
        minigameHint: 'Pulsa justo cuando el destello cruce el centro de la hoja'
      }
    ];

    /* ============================================================================
       3. RENDERIZADOR PROCEDURAL DE MITs (CANVAS 2D DE ALTA CALIDAD CON ANIMACIONES)
       ============================================================================ */
    const MitRenderer = {
      drawMit(ctx, mitId, x, y, radius, time, animState = 'idle', facing = 1, extra = {}) {
        const mit = MIT_ROSTER.find(m => m.id === mitId) || MIT_ROSTER[0];
        ctx.save();
        ctx.translate(x, y);

        // Animaciones de estado (idle, attack, hit, passive, berserk)
        let offsetX = 0;
        let offsetY = Math.sin(time * 2.8) * (radius * 0.08);
        let scaleX = 1;
        let scaleY = 1;
        let rot = 0;

        if (animState === 'attack') {
          const p = Math.sin((time * 14) % Math.PI);
          offsetX = facing * radius * 0.65 * p;
          scaleX = 1 + 0.14 * p;
          scaleY = 1 - 0.08 * p;
        } else if (animState === 'hit') {
          offsetX = -facing * Math.sin(time * 45) * (radius * 0.18);
          scaleX = 0.88;
          scaleY = 1.12;
        } else if (animState === 'passive' || animState === 'berserk') {
          const pulse = Math.sin(time * 10) * 0.12;
          scaleX = 1 + pulse;
          scaleY = 1 + pulse;
          rot = time * 1.5;
        }

        ctx.translate(offsetX, offsetY);
        ctx.scale(facing * scaleX, scaleY);

        const isBerserkP2 = mitId === 'berserker' && extra.berserkPhase2;
        const primary = isBerserkP2 ? '#ff2a55' : (mitId === 'versatil' && extra.swapped ? '#38bdf8' : mit.primaryColor);
        const secondary = isBerserkP2 ? '#fde047' : mit.secondaryColor;

        // Aura ambiental bajo la Esfera
        const auraGrad = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.45);
        auraGrad.addColorStop(0, primary + '55');
        auraGrad.addColorStop(0.6, primary + '18');
        auraGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Sombra proyectada en la plataforma
        ctx.save();
        ctx.translate(0, radius * 1.18 - offsetY * 0.4);
        ctx.scale(1, 0.24);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Silueta física específica de cada MIT alrededor de su plataforma Esfera
        ctx.strokeStyle = primary;
        ctx.fillStyle = '#0b1224';
        ctx.lineWidth = Math.max(2, radius * 0.055);

        switch (mitId) {
          case 'evasivo': {
            // Alerones aerodinámicos dobles barridos hacia atrás + estela giroscópica
            for (let i = 1; i <= 2; i++) {
              ctx.save();
              ctx.globalAlpha = 0.22 / i;
              ctx.translate(-i * radius * 0.22, 0);
              this.drawBaseSphere(ctx, radius * 0.62, primary, secondary, time);
              ctx.restore();
            }
            ctx.save();
            ctx.rotate(Math.sin(time * 4) * 0.08);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(radius * 0.4, -radius * 0.18);
            ctx.lineTo(-radius * 1.15, -radius * 0.85);
            ctx.lineTo(-radius * 0.65, -radius * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(radius * 0.4, radius * 0.18);
            ctx.lineTo(-radius * 1.15, radius * 0.85);
            ctx.lineTo(-radius * 0.65, radius * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            this.drawBaseSphere(ctx, radius * 0.64, primary, secondary, time);
            break;
          }

          case 'movil': {
            // Tres anillos orbitales desfasados flotando alrededor de un núcleo etéreo
            for (let r = 0; r < 3; r++) {
              ctx.save();
              ctx.rotate(time * (1.8 + r * 0.6) + (r * Math.PI) / 3);
              ctx.scale(1, 0.38);
              ctx.strokeStyle = r === 1 ? secondary : primary;
              ctx.lineWidth = radius * 0.05;
              ctx.beginPath();
              ctx.arc(0, 0, radius * (0.95 - r * 0.08), 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            this.drawBaseSphere(ctx, radius * 0.56, primary, secondary, time * 1.5);
            break;
          }

          case 'tecnico': {
            // Chasis hexagonal con 3 micro-drones calibradores orbitando
            ctx.save();
            ctx.rotate(time * 0.5);
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const ang = (i * Math.PI) / 3;
              const px = Math.cos(ang) * radius * 0.88;
              const py = Math.sin(ang) * radius * 0.88;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = '#09151e';
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            for (let d = 0; d < 3; d++) {
              const a = time * 2.4 + (d * Math.PI * 2) / 3;
              const dx = Math.cos(a) * radius * 1.05;
              const dy = Math.sin(a) * radius * 1.05;
              ctx.fillStyle = secondary;
              ctx.beginPath();
              ctx.arc(dx, dy, radius * 0.1, 0, Math.PI * 2);
              ctx.fill();
            }
            this.drawBaseSphere(ctx, radius * 0.6, primary, secondary, time);
            break;
          }

          case 'versatil': {
            // Esfera bipolar: mitad cuchilla angular ofensiva, mitad escudo curvo
            const swapped = !!extra.swapped;
            ctx.save();
            if (swapped) ctx.rotate(Math.PI);
            // Ala cuchilla frontal
            ctx.fillStyle = '#1e1b2e';
            ctx.beginPath();
            ctx.moveTo(radius * 0.2, -radius * 0.78);
            ctx.lineTo(radius * 1.15, 0);
            ctx.lineTo(radius * 0.2, radius * 0.78);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Arco escudo posterior
            ctx.strokeStyle = swapped ? '#f59e0b' : '#38bdf8';
            ctx.lineWidth = radius * 0.11;
            ctx.beginPath();
            ctx.arc(-radius * 0.1, 0, radius * 0.86, Math.PI * 0.65, Math.PI * 1.35);
            ctx.stroke();
            ctx.restore();
            this.drawBaseSphere(ctx, radius * 0.64, primary, secondary, time);
            break;
          }

          case 'berserker': {
            // Placas dentadas agresivas y respiraderos de magma / Fase 2 ígnea
            const spikes = isBerserkP2 ? 8 : 6;
            ctx.save();
            ctx.rotate(rot + Math.sin(time * 6) * 0.06);
            for (let i = 0; i < spikes; i++) {
              const a = (i * Math.PI * 2) / spikes;
              ctx.save();
              ctx.rotate(a);
              ctx.fillStyle = isBerserkP2 ? '#450a0a' : '#1f1018';
              ctx.beginPath();
              ctx.moveTo(radius * 0.55, -radius * 0.18);
              ctx.lineTo(radius * (isBerserkP2 ? 1.22 : 1.06), 0);
              ctx.lineTo(radius * 0.55, radius * 0.18);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
            this.drawBaseSphere(ctx, radius * 0.68, primary, secondary, time * 2);
            break;
          }

          case 'muralla': {
            // Bastión masivo con 4 escudos tectónicos entrelazados
            ctx.fillStyle = '#111633';
            const shieldOffsets = [
              [-radius * 0.55, -radius * 0.55],
              [radius * 0.2, -radius * 0.62],
              [-radius * 0.55, radius * 0.15],
              [radius * 0.2, radius * 0.15]
            ];
            shieldOffsets.forEach(([sx, sy], idx) => {
              const pulse = Math.sin(time * 2 + idx) * 2;
              ctx.beginPath();
              ctx.roundRect(sx + pulse, sy, radius * 0.58, radius * 0.52, 6);
              ctx.fill();
              ctx.stroke();
            });
            this.drawBaseSphere(ctx, radius * 0.66, primary, secondary, time * 0.7);
            break;
          }

          case 'destructor': {
            // Horquillas de cañón de riel pesado apuntando al frente + reactor inestable
            ctx.fillStyle = '#1c1410';
            // Riel superior
            ctx.beginPath();
            ctx.rect(-radius * 0.35, -radius * 0.68, radius * 1.48, radius * 0.24);
            ctx.fill();
            ctx.stroke();
            // Riel inferior
            ctx.beginPath();
            ctx.rect(-radius * 0.35, radius * 0.44, radius * 1.48, radius * 0.24);
            ctx.fill();
            ctx.stroke();
            // Haz energético entre rieles
            const beamAlpha = 0.35 + Math.sin(time * 8) * 0.2;
            ctx.fillStyle = `rgba(249, 115, 22, ${beamAlpha})`;
            ctx.fillRect(radius * 0.3, -radius * 0.16, radius * 0.85, radius * 0.32);

            this.drawBaseSphere(ctx, radius * 0.68, primary, secondary, time * 1.8);
            break;
          }

          case 'duelista': {
            // Estoques gemelos de plasma elegante y contrapeso pendular
            ctx.save();
            ctx.rotate(Math.sin(time * 3.2) * 0.12);
            // Estoque principal
            ctx.strokeStyle = secondary;
            ctx.lineWidth = radius * 0.07;
            ctx.beginPath();
            ctx.moveTo(radius * 0.2, -radius * 0.22);
            ctx.lineTo(radius * 1.32, -radius * 0.34);
            ctx.stroke();

            ctx.strokeStyle = primary;
            ctx.beginPath();
            ctx.moveTo(radius * 0.15, radius * 0.25);
            ctx.lineTo(radius * 1.15, radius * 0.42);
            ctx.stroke();

            // Guarda de esgrima
            ctx.beginPath();
            ctx.arc(radius * 0.35, 0, radius * 0.55, -Math.PI * 0.4, Math.PI * 0.4);
            ctx.stroke();
            ctx.restore();

            this.drawBaseSphere(ctx, radius * 0.62, primary, secondary, time);
            break;
          }
        }

        ctx.restore();
      },

      drawBaseSphere(ctx, r, primary, secondary, time) {
        // Plataforma Esfera universal con núcleo luminoso interno
        const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.75, '#090d1a');
        grad.addColorStop(1, primary);

        ctx.fillStyle = grad;
        ctx.strokeStyle = primary;
        ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Anillo ecuador de la Esfera
        ctx.strokeStyle = secondary + '88';
        ctx.lineWidth = Math.max(1.5, r * 0.045);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.92, r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Núcleo interior pulsante
        const corePulse = r * (0.32 + Math.sin(time * 5) * 0.04);
        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, corePulse * 1.4);
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.45, secondary);
        coreGrad.addColorStop(1, primary + '00');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, corePulse * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };\n
root.MITSProcedural={MIT_ROSTER,MitRenderer};
function MITBattleArena({p1Mit,p2Mit,p1Name,p2Name,turn}){
 const canvasRef=React.useRef(null);
 React.useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  let raf=0,width=0,height=0,dpr=1;
  const resize=()=>{const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);width=Math.max(1,r.width);height=Math.max(1,r.height);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;observer?.observe(canvas);resize();
  const particles=Array.from({length:42},(_,i)=>({x:(i*73.7)%1,y:(i*37.1)%1,r:1+i%3,v:.12+(i%5)*.035}));
  const draw=now=>{
   const t=now/1000;ctx.clearRect(0,0,width,height);
   const bg=ctx.createLinearGradient(0,0,0,height);bg.addColorStop(0,'#101c31');bg.addColorStop(1,'#050a16');ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
   ctx.strokeStyle='rgba(86,190,220,.10)';ctx.lineWidth=1;const grid=34,off=t*5%grid;
   for(let x=0;x<width;x+=grid){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
   for(let y=-grid;y<height+grid;y+=grid){ctx.beginPath();ctx.moveTo(0,y+off);ctx.lineTo(width,y+off);ctx.stroke();}
   particles.forEach(p=>{const y=((p.y*height-t*p.v*12)%height+height)%height;ctx.fillStyle='rgba(111,225,245,.42)';ctx.beginPath();ctx.arc(p.x*width,y,p.r,0,Math.PI*2);ctx.fill();});
   const ground=height*.78,radius=Math.min(height*.25,width*.13,92);
   ctx.strokeStyle='rgba(65,210,226,.24)';ctx.beginPath();ctx.ellipse(width/2,ground,width*.39,18,0,0,Math.PI*2);ctx.stroke();
   const classMap={Agil1:'evasivo',Agil2:'movil',Normal1:'tecnico',Normal2:'versatil',Resistente1:'berserker',Resistente2:'muralla',Dano1:'destructor',Dano2:'duelista'};\n   const a=classMap[p1Mit?.classData?.id]||p1Mit?.id||p1Mit?.classId||'evasivo',b=classMap[p2Mit?.classData?.id]||p2Mit?.id||p2Mit?.classId||'muralla';
   MitRenderer.drawMit(ctx,a,width*.27,ground-radius*.65,radius,t,'idle',1,{berserkPhase2:p1Mit?.passiveState?.berserkerPhase===2});
   MitRenderer.drawMit(ctx,b,width*.73,ground-radius*.65,radius,t+1.3,'idle',-1,{berserkPhase2:p2Mit?.passiveState?.berserkerPhase===2});
   ctx.font='700 10px Inter,sans-serif';ctx.textAlign='center';ctx.fillStyle='#9bdce9';ctx.fillText((p1Name||'OPERADOR 01').toUpperCase(),width*.27,height-13);ctx.fillText((p2Name||'OPERADOR 02').toUpperCase(),width*.73,height-13);
   ctx.font='700 9px "JetBrains Mono",monospace';ctx.fillStyle='#67e8f9';ctx.fillText('ARENA LINK · '+(turn===1?'TURNO 01':'TURNO 02'),width/2,18);
   raf=requestAnimationFrame(draw);
  };
  raf=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(raf);observer?.disconnect();};
 },[p1Mit?.id,p1Mit?.classId,p2Mit?.id,p2Mit?.classId,p1Name,p2Name,turn]);
 return React.createElement('section',{className:'mits-procedural-arena tactical-panel','aria-label':'Arena de combate procedural'},React.createElement('canvas',{ref:canvasRef,className:'mits-procedural-canvas'}));
}
window.MITBattleArena=MITBattleArena;
})(window);
