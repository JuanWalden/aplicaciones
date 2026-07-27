import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    Sparkles, Loader, Copy, Check, RefreshCw, Youtube, Type, FileText,
    MessageSquare, Briefcase, Camera, Video, AtSign, Flame, AlertCircle,
    ClipboardList, Lightbulb, Wand2
} from 'lucide-react';

// --- Configuración de plataformas ---
// Cada plataforma define su propio formato, límites e instrucciones para la IA.
const PLATFORMS = [
    {
        id: 'x',
        name: 'X / Twitter',
        icon: MessageSquare,
        formato: 'Hilo con gancho + hashtags',
        etiquetaBloque: 'Tuit',
        limite: 280,
        limiteTexto: '280 caracteres por tuit',
        maxHashtags: 3,
        usaEmojis: false,
        accent: 'text-sky-400',
        borde: 'border-sky-500/30',
        fondo: 'bg-sky-500/10',
        barra: 'bg-sky-400',
        boton: 'bg-sky-500 hover:bg-sky-600',
        instrucciones: `Escribe un HILO de 5 a 7 tuits.
- El primer tuit es el gancho: una frase corta que genere tensión, curiosidad o una afirmación contraintuitiva. Nunca empieces con "Hoy quiero hablarte de".
- Cada tuit debe poder leerse solo y encadenar con el siguiente.
- La etiqueta de cada bloque es la numeración del hilo: "1/6", "2/6", etc.
- Máximo 280 caracteres por tuit (cuéntalos: es un límite duro).
- Sin hashtags dentro de los tuits; van aparte, máximo 3.
- El último tuit cierra con la llamada a la acción (retuit, guardar o responder).`
    },
    {
        id: 'linkedin',
        name: 'LinkedIn',
        icon: Briefcase,
        formato: 'Artículo profesional con bullets',
        etiquetaBloque: 'Sección',
        limite: 3000,
        limiteTexto: '3.000 caracteres en total',
        maxHashtags: 5,
        usaEmojis: false,
        accent: 'text-blue-400',
        borde: 'border-blue-500/30',
        fondo: 'bg-blue-500/10',
        barra: 'bg-blue-400',
        boton: 'bg-blue-500 hover:bg-blue-600',
        instrucciones: `Escribe una publicación PROFESIONAL tipo artículo breve.
- Empieza con 1 o 2 líneas de apertura potentes (es lo único visible antes del "ver más").
- Desarrolla en 4 o 5 bloques. Al menos dos bloques deben ser listas de bullets usando "• " al inicio de cada línea.
- Tono de autoridad y experiencia, sin jerga vacía ni frases de coach genérico.
- Incluye un dato, una cifra o un aprendizaje concreto.
- Deja las líneas cortas y con espacio entre ideas: se lee en móvil.
- Máximo 5 hashtags profesionales.
- Cierra con una pregunta abierta al lector.`
    },
    {
        id: 'instagram',
        name: 'Instagram',
        icon: Camera,
        formato: 'Caption con emojis, CTA y hashtags',
        etiquetaBloque: 'Párrafo',
        limite: 2200,
        limiteTexto: '2.200 caracteres',
        maxHashtags: 12,
        usaEmojis: true,
        accent: 'text-pink-400',
        borde: 'border-pink-500/30',
        fondo: 'bg-pink-500/10',
        barra: 'bg-pink-400',
        boton: 'bg-pink-500 hover:bg-pink-600',
        instrucciones: `Escribe un CAPTION para Instagram.
- Primera línea = gancho visual que corte el scroll.
- 4 o 5 párrafos cortos, separados y fáciles de escanear.
- Usa emojis con criterio (1 o 2 por párrafo, nunca decorativos por relleno).
- Puedes usar bloques con "→" o "✔" para enumerar ideas.
- Llamada a la acción explícita: guardar, comentar una palabra concreta o compartir.
- Entre 8 y 12 hashtags mezclando alcance amplio y nicho.`
    },
    {
        id: 'tiktok',
        name: 'TikTok',
        icon: Video,
        formato: 'Script con marcas de tiempo',
        etiquetaBloque: 'Marca',
        limite: 1000,
        limiteTexto: '~45 segundos de guion',
        maxHashtags: 5,
        usaEmojis: true,
        accent: 'text-teal-400',
        borde: 'border-teal-500/30',
        fondo: 'bg-teal-500/10',
        barra: 'bg-teal-400',
        boton: 'bg-teal-500 hover:bg-teal-600',
        instrucciones: `Escribe un GUION para grabar un vídeo de 30 a 45 segundos.
- Cada bloque es un tramo del vídeo. La etiqueta es SIEMPRE la marca de tiempo en formato "0:00-0:03", "0:03-0:10", etc., cubriendo el vídeo entero sin huecos.
- El texto de cada bloque incluye lo que se dice a cámara y, entre corchetes, la indicación visual: [plano cenital], [texto en pantalla: ...], [corte rápido].
- Los primeros 3 segundos son el gancho: frase directa, sin presentaciones.
- Lenguaje hablado, frases cortas, tuteo.
- Cierra con CTA hablada (seguir, comentar, ver la parte 2).
- Máximo 5 hashtags.`
    },
    {
        id: 'threads',
        name: 'Threads',
        icon: AtSign,
        formato: 'Post conversacional y directo',
        etiquetaBloque: 'Post',
        limite: 500,
        limiteTexto: '500 caracteres por post',
        maxHashtags: 2,
        usaEmojis: true,
        accent: 'text-violet-400',
        borde: 'border-violet-500/30',
        fondo: 'bg-violet-500/10',
        barra: 'bg-violet-400',
        boton: 'bg-violet-500 hover:bg-violet-600',
        instrucciones: `Escribe de 2 a 3 posts encadenados, conversacionales.
- Tono de conversación entre personas, no de marca. Como si lo contaras en un mensaje a un amigo.
- Sin estructura de "artículo": nada de listas numeradas ni titulares.
- Máximo 500 caracteres por post.
- La etiqueta de cada bloque es "Post 1", "Post 2"...
- Termina invitando a la respuesta con una pregunta genuina, no retórica.
- Como mucho 2 hashtags, o ninguno.`
    }
];

// --- Tonos disponibles ---
const TONOS = [
    { id: 'profesional', name: 'Profesional', emoji: '🎯', instruccion: 'Tono profesional: preciso, con autoridad, sin adornos ni exageraciones. Vocabulario cuidado, afirmaciones respaldadas.' },
    { id: 'casual', name: 'Casual', emoji: '💬', instruccion: 'Tono casual: cercano, tuteo, frases cortas, como una conversación normal. Puedes usar expresiones coloquiales sin caer en lo vulgar.' },
    { id: 'humoristico', name: 'Humorístico', emoji: '😄', instruccion: 'Tono humorístico: ironía ligera, comparaciones absurdas y autocrítica amable. El chiste nunca puede tapar la idea útil.' },
    { id: 'inspirador', name: 'Inspirador', emoji: '🔥', instruccion: 'Tono inspirador: energía, segunda persona, foco en la posibilidad y el cambio. Evita el vacío motivacional: cada frase debe apoyarse en algo concreto.' },
    { id: 'educativo', name: 'Educativo', emoji: '📚', instruccion: 'Tono educativo: explica paso a paso, define lo que introduces, usa ejemplos y analogías. Prioriza que se entienda sobre que suene bien.' }
];

// --- Detección del tipo de entrada ---
const YOUTUBE_RE = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/i;

function detectarEntrada(texto) {
    const limpio = texto.trim();
    if (!limpio) return { tipo: 'vacio', etiqueta: '', detalle: '' };

    const yt = limpio.match(YOUTUBE_RE);
    if (yt) {
        return { tipo: 'youtube', etiqueta: 'Vídeo de YouTube', detalle: `ID ${yt[1]}`, videoId: yt[1] };
    }
    const palabras = limpio.split(/\s+/).length;
    if (palabras <= 25 && !limpio.includes('\n')) {
        return { tipo: 'tema', etiqueta: 'Tema suelto', detalle: `${palabras} palabras` };
    }
    return { tipo: 'texto', etiqueta: 'Texto largo', detalle: `${palabras} palabras` };
}

// --- Puntuación de viralidad ---
// Heurística local y explicable: mide preguntas, ganchos emocionales, estructura,
// concreción, CTA y ajuste de longitud sobre el texto ya generado.
const PALABRAS_GANCHO = [
    'nadie', 'nunca', 'siempre', 'error', 'errores', 'secreto', 'verdad', 'deja de',
    'para de', 'no hagas', 'antes de', 'descubre', 'esto cambia', 'la clave', 'el problema',
    'lo que', 'realmente', 'en realidad', 'gratis', 'ahora', 'hoy', 'nadie te dice',
    'aprendí', 'aprendi', 'me costó', 'me costo', 'increíble', 'increible', 'peor',
    'mejor', 'rápido', 'rapido', 'evita', 'cuidado', 'atención', 'atencion', 'olvídate',
    'olvidate', 'mito', 'mentira', 'por qué', 'por que', 'cómo', 'como'
];

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

function contarOcurrencias(texto, agujas) {
    const bajo = texto.toLowerCase();
    return agujas.reduce((total, aguja) => (bajo.includes(aguja) ? total + 1 : total), 0);
}

function calcularViralidad(post, platform) {
    const bloques = post.bloques || [];
    const cuerpo = bloques.map(b => b.texto || '').join('\n');
    const gancho = post.gancho || (bloques[0] && bloques[0].texto) || '';
    const completo = `${gancho}\n${cuerpo}\n${post.cta || ''}`;
    const hashtags = post.hashtags || [];
    const factores = [];

    // 1. Preguntas: enganchan porque abren un bucle mental.
    const preguntas = (completo.match(/\?/g) || []).length;
    const puntosPregunta = Math.min(preguntas * 7, 18);
    factores.push({
        label: preguntas === 0 ? 'Sin preguntas al lector' : `${preguntas} pregunta${preguntas > 1 ? 's' : ''} al lector`,
        puntos: puntosPregunta,
        max: 18
    });

    // 2. Gancho emocional en las primeras líneas.
    const cabecera = `${gancho} ${bloques[0] ? bloques[0].texto : ''}`;
    const ganchosCabecera = contarOcurrencias(cabecera, PALABRAS_GANCHO);
    const ganchosCuerpo = contarOcurrencias(cuerpo, PALABRAS_GANCHO);
    const puntosGancho = Math.min(ganchosCabecera * 8 + ganchosCuerpo * 2, 22);
    factores.push({
        label: ganchosCabecera > 0 ? 'Gancho emocional en la apertura' : 'Apertura sin disparador emocional',
        puntos: puntosGancho,
        max: 22
    });

    // 3. Estructura: bloques bien segmentados y etiquetados.
    let puntosEstructura = 0;
    if (bloques.length >= 3) puntosEstructura += 8;
    else if (bloques.length === 2) puntosEstructura += 4;
    if (bloques.every(b => (b.etiqueta || '').trim().length > 0)) puntosEstructura += 5;
    if (/(^|\n)\s*[•\-→✔\d]/.test(cuerpo)) puntosEstructura += 4;
    const mediaBloque = bloques.length ? cuerpo.length / bloques.length : 0;
    if (mediaBloque > 0 && mediaBloque < platform.limite * 0.85) puntosEstructura += 3;
    factores.push({
        label: bloques.length >= 3 ? 'Estructura segmentada y escaneable' : 'Estructura poco segmentada',
        puntos: Math.min(puntosEstructura, 20),
        max: 20
    });

    // 4. Concreción: números y datos.
    const numeros = (completo.match(/\d+([.,]\d+)?\s*(%|€|\$|min|h|k|x)?/gi) || []).length;
    const puntosNumeros = Math.min(numeros * 4, 12);
    factores.push({
        label: numeros > 0 ? `${numeros} dato${numeros > 1 ? 's' : ''} concreto${numeros > 1 ? 's' : ''}` : 'Sin datos concretos',
        puntos: puntosNumeros,
        max: 12
    });

    // 5. Llamada a la acción.
    const cta = (post.cta || '').trim();
    const ctaAccionable = /(comenta|guarda|comparte|sígueme|sigueme|responde|escribe|dime|cuéntame|cuentame|descarga|suscríb|suscrib|retuit|dale|mira|prueba)/i.test(cta);
    const puntosCta = cta ? (ctaAccionable ? 10 : 5) : 0;
    factores.push({
        label: ctaAccionable ? 'CTA clara y accionable' : cta ? 'CTA presente pero difusa' : 'Sin llamada a la acción',
        puntos: puntosCta,
        max: 10
    });

    // 6. Hashtags dentro del rango razonable de la plataforma.
    const minHashtags = platform.maxHashtags <= 2 ? 0 : 2;
    const enRango = hashtags.length >= minHashtags && hashtags.length <= platform.maxHashtags;
    factores.push({
        label: enRango ? `${hashtags.length} hashtags en rango` : `${hashtags.length} hashtags fuera de rango`,
        puntos: enRango ? 8 : 3,
        max: 8
    });

    // 7. Ajuste de longitud al formato de la plataforma.
    const excesos = bloques.filter(b => (b.texto || '').length > platform.limite).length;
    const puntosLongitud = excesos === 0 ? 10 : Math.max(10 - excesos * 5, 0);
    factores.push({
        label: excesos === 0 ? 'Longitud ajustada al formato' : `${excesos} bloque${excesos > 1 ? 's' : ''} pasado${excesos > 1 ? 's' : ''} de límite`,
        puntos: puntosLongitud,
        max: 10
    });

    // 8. Emojis, solo en las redes donde suman.
    if (platform.usaEmojis) {
        const tieneEmojis = EMOJI_RE.test(completo);
        factores.push({
            label: tieneEmojis ? 'Emojis que apoyan la lectura' : 'Sin emojis en una red visual',
            puntos: tieneEmojis ? 5 : 0,
            max: 5
        });
    }

    const obtenidos = factores.reduce((t, f) => t + f.puntos, 0);
    const posibles = factores.reduce((t, f) => t + f.max, 0);
    const score = Math.round((obtenidos / posibles) * 100);

    return { score, factores };
}

function colorViralidad(score) {
    if (score >= 75) return { texto: 'text-emerald-400', barra: 'bg-emerald-400', etiqueta: 'Alto potencial' };
    if (score >= 55) return { texto: 'text-amber-400', barra: 'bg-amber-400', etiqueta: 'Potencial medio' };
    return { texto: 'text-rose-400', barra: 'bg-rose-400', etiqueta: 'Potencial bajo' };
}

// --- Utilidades de texto y portapapeles ---
function normalizarHashtag(h) {
    const limpio = String(h).trim().replace(/^#+/, '').replace(/\s+/g, '');
    return limpio ? `#${limpio}` : '';
}

function postATexto(post, platform) {
    const partes = (post.bloques || []).map(b => {
        const etiqueta = (b.etiqueta || '').trim();
        return etiqueta ? `${etiqueta}\n${b.texto}` : b.texto;
    });
    const cta = (post.cta || '').trim();
    if (cta) partes.push(cta);
    const hashtags = (post.hashtags || []).map(normalizarHashtag).filter(Boolean);
    if (hashtags.length) partes.push(hashtags.join(' '));
    return partes.join('\n\n');
}

// El portapapeles moderno falla en iframes sin permisos, así que dejamos una vía alternativa.
async function copiarAlPortapapeles(texto) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(texto);
            return true;
        }
    } catch (e) {
        // Continuamos con el método alternativo.
    }
    try {
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        return ok;
    } catch (e) {
        console.error('No se pudo copiar:', e);
        return false;
    }
}

// --- Llamada a la IA ---
async function llamarIA(prompt, responseSchema) {
    const apiKey = ""; // Will be handled by the environment
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
    const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.9,
            responseMimeType: "application/json",
            responseSchema
        }
    };

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`Error de la API (${response.status})`);
    }

    const result = await response.json();
    if (!result.candidates || result.candidates.length === 0) {
        throw new Error('La IA no devolvió ninguna respuesta.');
    }
    return JSON.parse(result.candidates[0].content.parts[0].text);
}

const ESQUEMA_IDEAS = {
    type: "OBJECT",
    properties: {
        tema: { type: "STRING" },
        publico: { type: "STRING" },
        ideas: { type: "ARRAY", items: { type: "STRING" } }
    },
    required: ["tema", "ideas"]
};

const ESQUEMA_POST = {
    type: "OBJECT",
    properties: {
        gancho: { type: "STRING" },
        bloques: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    etiqueta: { type: "STRING" },
                    texto: { type: "STRING" }
                },
                required: ["texto"]
            }
        },
        cta: { type: "STRING" },
        hashtags: { type: "ARRAY", items: { type: "STRING" } }
    },
    required: ["gancho", "bloques", "cta", "hashtags"]
};

function promptIdeas(entrada, deteccion) {
    const contexto = deteccion.tipo === 'youtube'
        ? `El usuario ha pegado la URL de un vídeo de YouTube: "${entrada}". No puedes verlo, así que trabaja en modo simulación: deduce del identificador y de cualquier texto que acompañe a la URL de qué puede tratar, y plantea el contenido típico de un vídeo divulgativo sobre ese tema. Indícalo con naturalidad, sin inventar cifras ni citas atribuidas al vídeo.`
        : deteccion.tipo === 'tema'
            ? `El usuario ha escrito solo un tema: "${entrada}". Desarróllalo tú y propón los ángulos más publicables.`
            : `El usuario ha pegado un texto largo. Extrae de él las ideas principales, sin añadir nada que no esté insinuado en el texto:\n\n"""${entrada}"""`;

    return `Eres un estratega de contenido para redes sociales.

${contexto}

Devuelve un JSON con:
- "tema": el tema central en una frase de menos de 12 palabras.
- "publico": a quién le interesa esto, en una frase corta.
- "ideas": entre 4 y 6 ideas clave, cada una en una frase de menos de 20 palabras, concretas y accionables. Nada de generalidades tipo "es importante ser constante".

Responde en español.`;
}

function promptPost(platform, tono, ideas, deteccion, entrada, variacion) {
    const listaIdeas = ideas.ideas.map((i, n) => `${n + 1}. ${i}`).join('\n');
    const extra = variacion > 0
        ? `\n\nIMPORTANTE: esta es la regeneración número ${variacion} de esta publicación. Cambia el ángulo, el gancho y los ejemplos respecto a cualquier versión anterior previsible. No repitas la misma estructura de apertura.`
        : '';
    const origen = deteccion.tipo === 'youtube'
        ? `El material de partida es un vídeo de YouTube (${entrada}), así que puedes referirte a "el vídeo" de forma natural.`
        : '';

    return `Eres un redactor especializado en contenido para ${platform.name}.

TEMA: ${ideas.tema}
PÚBLICO: ${ideas.publico || 'audiencia general interesada en el tema'}
IDEAS CLAVE A CUBRIR:
${listaIdeas}
${origen}

TONO OBLIGATORIO — ${TONOS.find(t => t.id === tono).name}: ${TONOS.find(t => t.id === tono).instruccion}

FORMATO DE ${platform.name.toUpperCase()}:
${platform.instrucciones}

REGLAS GENERALES:
- Escribe en español de España.
- Contenido nativo de la plataforma: no traduzcas el mismo texto de una red a otra, reescríbelo desde cero para esta.
- Nada de frases de relleno, ni "en el mundo actual", ni "en un mundo donde".
- No inventes estadísticas ni las atribuyas a fuentes concretas. Si usas cifras, que sean ilustrativas y evidentes por contexto.${extra}

Devuelve un JSON con:
- "gancho": la primera frase o titular, tal como abrirá la publicación.
- "bloques": array de partes de la publicación. Cada una con "etiqueta" (${platform.etiquetaBloque} correspondiente, siguiendo el formato indicado arriba) y "texto".
- "cta": la llamada a la acción final, en una frase.
- "hashtags": array de hashtags sin la almohadilla, máximo ${platform.maxHashtags}.`;
}

// --- Componente principal ---
export default function App() {
    const [entrada, setEntrada] = useState('');
    const [tono, setTono] = useState('profesional');
    const [seleccionadas, setSeleccionadas] = useState(() => PLATFORMS.map(p => p.id));
    const [ideas, setIdeas] = useState(null);
    const [posts, setPosts] = useState({});
    const [generando, setGenerando] = useState(false);
    const [fase, setFase] = useState('');
    const [cargandoPlataforma, setCargandoPlataforma] = useState({});
    const [errorGlobal, setErrorGlobal] = useState('');
    const [erroresPlataforma, setErroresPlataforma] = useState({});
    const [copiadoTodo, setCopiadoTodo] = useState(false);
    const regeneraciones = useRef({});

    const deteccion = useMemo(() => detectarEntrada(entrada), [entrada]);
    const puedeGenerar = entrada.trim().length > 0 && seleccionadas.length > 0 && !generando;

    const togglePlataforma = (id) => {
        setSeleccionadas(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
    };

    const generarPostPlataforma = useCallback(async (platform, ideasBase, tonoActual, variacion) => {
        const prompt = promptPost(platform, tonoActual, ideasBase, deteccion, entrada, variacion);
        const post = await llamarIA(prompt, ESQUEMA_POST);
        return {
            ...post,
            bloques: (post.bloques || []).filter(b => b && b.texto),
            hashtags: (post.hashtags || []).map(normalizarHashtag).filter(Boolean),
            generadoEn: new Date()
        };
    }, [deteccion, entrada]);

    const handleGenerar = useCallback(async () => {
        if (entrada.trim().length === 0 || seleccionadas.length === 0) return;

        setGenerando(true);
        setErrorGlobal('');
        setErroresPlataforma({});
        setPosts({});
        setIdeas(null);
        regeneraciones.current = {};

        try {
            setFase('Extrayendo las ideas principales...');
            const ideasBase = await llamarIA(promptIdeas(entrada, deteccion), ESQUEMA_IDEAS);
            if (!ideasBase.ideas || ideasBase.ideas.length === 0) {
                throw new Error('No se pudieron extraer ideas de esta entrada. Prueba a dar algo más de contexto.');
            }
            setIdeas(ideasBase);

            setFase(`Adaptando el contenido a ${seleccionadas.length} red${seleccionadas.length > 1 ? 'es' : ''}...`);
            const plataformas = PLATFORMS.filter(p => seleccionadas.includes(p.id));
            const resultados = await Promise.allSettled(
                plataformas.map(p => generarPostPlataforma(p, ideasBase, tono, 0))
            );

            const nuevosPosts = {};
            const nuevosErrores = {};
            resultados.forEach((res, i) => {
                const p = plataformas[i];
                if (res.status === 'fulfilled') {
                    nuevosPosts[p.id] = res.value;
                } else {
                    console.error(`Error generando ${p.name}:`, res.reason);
                    nuevosErrores[p.id] = 'No se pudo generar esta publicación.';
                }
            });
            setPosts(nuevosPosts);
            setErroresPlataforma(nuevosErrores);

            if (Object.keys(nuevosPosts).length === 0) {
                setErrorGlobal('No se pudo generar ninguna publicación. Revisa tu conexión e inténtalo de nuevo.');
            }
        } catch (e) {
            console.error('Error en la generación:', e);
            setErrorGlobal(e.message || 'Hubo un error al generar el contenido. Inténtalo de nuevo.');
        } finally {
            setGenerando(false);
            setFase('');
        }
    }, [entrada, seleccionadas, tono, deteccion, generarPostPlataforma]);

    const handleRegenerar = useCallback(async (platform) => {
        if (!ideas) return;
        setCargandoPlataforma(prev => ({ ...prev, [platform.id]: true }));
        setErroresPlataforma(prev => ({ ...prev, [platform.id]: '' }));
        const variacion = (regeneraciones.current[platform.id] || 0) + 1;
        regeneraciones.current[platform.id] = variacion;

        try {
            const post = await generarPostPlataforma(platform, ideas, tono, variacion);
            setPosts(prev => ({ ...prev, [platform.id]: post }));
        } catch (e) {
            console.error(`Error regenerando ${platform.name}:`, e);
            setErroresPlataforma(prev => ({ ...prev, [platform.id]: 'No se pudo regenerar. Inténtalo otra vez.' }));
        } finally {
            setCargandoPlataforma(prev => ({ ...prev, [platform.id]: false }));
        }
    }, [ideas, tono, generarPostPlataforma]);

    // Atajo de teclado: Ctrl + Enter (o Cmd + Enter en Mac).
    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                if (puedeGenerar) handleGenerar();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [puedeGenerar, handleGenerar]);

    const postsGenerados = PLATFORMS.filter(p => posts[p.id]);

    const handleCopiarTodo = async () => {
        const bloques = postsGenerados.map(p => {
            const separador = '─'.repeat(32);
            return `${separador}\n${p.name.toUpperCase()}\n${separador}\n\n${postATexto(posts[p.id], p)}`;
        });
        const ok = await copiarAlPortapapeles(bloques.join('\n\n\n'));
        if (ok) {
            setCopiadoTodo(true);
            setTimeout(() => setCopiadoTodo(false), 2000);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white font-sans">
            <Navbar />
            <main className="container mx-auto p-4 sm:p-6 md:p-8 max-w-6xl">
                <div className="grid gap-6 lg:grid-cols-5">
                    <section className="lg:col-span-2 space-y-6">
                        <EntradaContenido
                            entrada={entrada}
                            setEntrada={setEntrada}
                            deteccion={deteccion}
                            disabled={generando}
                        />
                        <SelectorTono tono={tono} setTono={setTono} disabled={generando} />
                        <SelectorPlataformas
                            seleccionadas={seleccionadas}
                            onToggle={togglePlataforma}
                            disabled={generando}
                        />
                        <div>
                            <button
                                onClick={handleGenerar}
                                disabled={!puedeGenerar}
                                className="w-full flex items-center justify-center bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-slate-400 text-white font-bold py-3 px-4 rounded-lg transition-all transform hover:scale-[1.02] disabled:scale-100"
                            >
                                {generando ? <Loader className="animate-spin h-5 w-5 mr-2" /> : <Sparkles className="h-5 w-5 mr-2" />}
                                {generando ? 'Generando...' : 'Generar contenido'}
                            </button>
                            <p className="text-xs text-slate-500 mt-2 text-center">
                                Atajo: <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">Ctrl</kbd>
                                {' + '}
                                <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">Enter</kbd>
                                {' '}(⌘ + Enter en Mac)
                            </p>
                            {fase && <p className="text-sm text-cyan-400 mt-3 text-center animate-pulse">{fase}</p>}
                            {errorGlobal && (
                                <div className="mt-4 flex items-start space-x-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-md p-3">
                                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                    <span>{errorGlobal}</span>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="lg:col-span-3 space-y-6">
                        {ideas && <PanelIdeas ideas={ideas} />}

                        {postsGenerados.length > 0 && (
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold text-white">
                                    Publicaciones ({postsGenerados.length})
                                </h2>
                                <button
                                    onClick={handleCopiarTodo}
                                    className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors"
                                >
                                    {copiadoTodo ? <Check className="h-4 w-4 text-emerald-400" /> : <ClipboardList className="h-4 w-4" />}
                                    <span>{copiadoTodo ? '¡Copiado!' : 'Copiar todo'}</span>
                                </button>
                            </div>
                        )}

                        {PLATFORMS.filter(p => posts[p.id] || erroresPlataforma[p.id]).map(platform => (
                            <TarjetaPost
                                key={platform.id}
                                platform={platform}
                                post={posts[platform.id]}
                                error={erroresPlataforma[platform.id]}
                                cargando={!!cargandoPlataforma[platform.id]}
                                onRegenerar={() => handleRegenerar(platform)}
                            />
                        ))}

                        {postsGenerados.length === 0 && !generando && !errorGlobal && <EstadoVacio />}
                    </section>
                </div>
            </main>
        </div>
    );
}

// --- Componentes ---

function Navbar() {
    return (
        <header className="bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50 border-b border-slate-700">
            <div className="container mx-auto px-4 sm:px-6 md:px-8 max-w-6xl">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center space-x-4">
                        <Wand2 className="h-8 w-8 text-cyan-400" />
                        <div>
                            <h1 className="text-xl font-bold text-white">Adaptador de Contenido</h1>
                            <p className="text-xs text-slate-400">Una idea, cinco redes, cero copiar y pegar</p>
                        </div>
                    </div>
                    <p className="text-sm text-slate-400 hidden sm:block">Centro_Rol Huelva</p>
                </div>
            </div>
        </header>
    );
}

function EntradaContenido({ entrada, setEntrada, deteccion, disabled }) {
    const iconos = {
        youtube: Youtube,
        tema: Type,
        texto: FileText
    };
    const Icono = iconos[deteccion.tipo] || FileText;

    return (
        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-white">Tu idea</h2>
                {deteccion.tipo !== 'vacio' && (
                    <span className="flex items-center space-x-1.5 text-xs px-2 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
                        <Icono className="h-3.5 w-3.5 text-cyan-400" />
                        <span>{deteccion.etiqueta}</span>
                        {deteccion.detalle && <span className="text-slate-500">· {deteccion.detalle}</span>}
                    </span>
                )}
            </div>
            <textarea
                className="w-full h-44 p-3 bg-slate-900 border border-slate-700 rounded-md text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-colors resize-none placeholder:text-slate-600"
                placeholder={'Pega un texto largo, escribe solo un tema ("cómo gestionar la incertidumbre") o pega la URL de un vídeo de YouTube.'}
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
                disabled={disabled}
            />
            <p className="text-xs text-slate-500 mt-2">
                Con una URL de YouTube el contenido se genera en modo simulación: se deduce el tema, no se transcribe el vídeo.
            </p>
        </div>
    );
}

function SelectorTono({ tono, setTono, disabled }) {
    return (
        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h2 className="font-bold text-white mb-3">Tono</h2>
            <div className="flex flex-wrap gap-2">
                {TONOS.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setTono(t.id)}
                        disabled={disabled}
                        className={`px-3 py-2 rounded-md text-sm font-medium border transition-colors disabled:opacity-50 ${
                            tono === t.id
                                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                    >
                        <span className="mr-1.5">{t.emoji}</span>{t.name}
                    </button>
                ))}
            </div>
        </div>
    );
}

function SelectorPlataformas({ seleccionadas, onToggle, disabled }) {
    return (
        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <h2 className="font-bold text-white mb-3">Redes</h2>
            <div className="space-y-2">
                {PLATFORMS.map(p => {
                    const activa = seleccionadas.includes(p.id);
                    const Icono = p.icon;
                    return (
                        <button
                            key={p.id}
                            onClick={() => onToggle(p.id)}
                            disabled={disabled}
                            className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-md border text-left transition-colors disabled:opacity-50 ${
                                activa ? `${p.fondo} ${p.borde}` : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                            }`}
                        >
                            <Icono className={`h-5 w-5 flex-shrink-0 ${activa ? p.accent : 'text-slate-500'}`} />
                            <div className="min-w-0">
                                <p className={`text-sm font-medium ${activa ? 'text-white' : 'text-slate-400'}`}>{p.name}</p>
                                <p className="text-xs text-slate-500 truncate">{p.formato}</p>
                            </div>
                            {activa && <Check className={`h-4 w-4 ml-auto flex-shrink-0 ${p.accent}`} />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function PanelIdeas({ ideas }) {
    return (
        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700">
            <div className="flex items-center space-x-2 mb-3">
                <Lightbulb className="h-5 w-5 text-amber-400" />
                <h2 className="font-bold text-white">Ideas principales</h2>
            </div>
            <p className="text-sm text-slate-200 font-medium">{ideas.tema}</p>
            {ideas.publico && <p className="text-xs text-slate-400 mt-1">Para: {ideas.publico}</p>}
            <ul className="mt-3 space-y-1.5">
                {ideas.ideas.map((idea, i) => (
                    <li key={i} className="flex items-start space-x-2 text-sm text-slate-300">
                        <span className="text-cyan-400 mt-0.5">·</span>
                        <span>{idea}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function TarjetaPost({ platform, post, error, cargando, onRegenerar }) {
    const [copiado, setCopiado] = useState(false);
    const [verDetalle, setVerDetalle] = useState(false);
    const Icono = platform.icon;

    const viralidad = useMemo(() => (post ? calcularViralidad(post, platform) : null), [post, platform]);
    const color = viralidad ? colorViralidad(viralidad.score) : null;

    const handleCopiar = async () => {
        const ok = await copiarAlPortapapeles(postATexto(post, platform));
        if (ok) {
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        }
    };

    return (
        <article className={`bg-slate-800 rounded-lg border ${platform.borde} overflow-hidden`}>
            <header className={`flex items-center justify-between px-5 py-3 ${platform.fondo} border-b ${platform.borde}`}>
                <div className="flex items-center space-x-3 min-w-0">
                    <Icono className={`h-5 w-5 flex-shrink-0 ${platform.accent}`} />
                    <div className="min-w-0">
                        <h3 className="font-bold text-white text-sm">{platform.name}</h3>
                        <p className="text-xs text-slate-400 truncate">{platform.limiteTexto}</p>
                    </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                    <button
                        onClick={onRegenerar}
                        disabled={cargando || !post}
                        title="Regenerar esta publicación"
                        className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-900/60 hover:bg-slate-900 border border-slate-700 text-slate-300 transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${cargando ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:inline">Regenerar</span>
                    </button>
                    <button
                        onClick={handleCopiar}
                        disabled={!post || cargando}
                        title="Copiar esta publicación"
                        className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-900/60 hover:bg-slate-900 border border-slate-700 text-slate-300 transition-colors disabled:opacity-50"
                    >
                        {copiado ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        <span className="hidden sm:inline">{copiado ? 'Copiado' : 'Copiar'}</span>
                    </button>
                </div>
            </header>

            {error && !cargando && (
                <div className="px-5 py-4 flex items-start space-x-2 text-sm text-red-400">
                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {cargando && (
                <div className="px-5 py-10 flex items-center justify-center text-slate-400">
                    <Loader className="animate-spin h-5 w-5 mr-2" />
                    <span className="text-sm">Reescribiendo para {platform.name}...</span>
                </div>
            )}

            {post && !cargando && (
                <>
                    <div className="px-5 py-4 space-y-4">
                        {post.bloques.map((bloque, i) => {
                            const largo = (bloque.texto || '').length;
                            const excede = largo > platform.limite;
                            return (
                                <div key={i}>
                                    {bloque.etiqueta && (
                                        <p className={`text-xs font-mono font-medium mb-1 ${platform.accent}`}>{bloque.etiqueta}</p>
                                    )}
                                    <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{bloque.texto}</p>
                                    <p className={`text-[11px] mt-1 ${excede ? 'text-red-400' : 'text-slate-600'}`}>
                                        {largo} caracteres{excede ? ` · pasa del límite de ${platform.limite}` : ''}
                                    </p>
                                </div>
                            );
                        })}

                        {post.cta && (
                            <div className="pt-3 border-t border-slate-700">
                                <p className="text-xs font-medium text-slate-500 mb-1">Llamada a la acción</p>
                                <p className="text-sm text-slate-200">{post.cta}</p>
                            </div>
                        )}

                        {post.hashtags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {post.hashtags.map((h, i) => (
                                    <span key={i} className={`text-xs px-2 py-0.5 rounded-full ${platform.fondo} ${platform.accent} border ${platform.borde}`}>
                                        {h}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <footer className="px-5 py-3 bg-slate-900/50 border-t border-slate-700">
                        <button
                            onClick={() => setVerDetalle(v => !v)}
                            className="w-full flex items-center space-x-3 text-left"
                        >
                            <Flame className={`h-4 w-4 flex-shrink-0 ${color.texto}`} />
                            <span className="text-xs text-slate-400 flex-shrink-0">Viralidad</span>
                            <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                <div
                                    className={`h-full ${color.barra} transition-all duration-500`}
                                    style={{ width: `${viralidad.score}%` }}
                                />
                            </div>
                            <span className={`text-sm font-bold flex-shrink-0 ${color.texto}`}>{viralidad.score}%</span>
                        </button>
                        {verDetalle && (
                            <ul className="mt-3 space-y-1">
                                {viralidad.factores.map((f, i) => (
                                    <li key={i} className="flex items-center justify-between text-xs">
                                        <span className={f.puntos > 0 ? 'text-slate-300' : 'text-slate-500'}>{f.label}</span>
                                        <span className="text-slate-500 font-mono ml-3 flex-shrink-0">{f.puntos}/{f.max}</span>
                                    </li>
                                ))}
                                <li className="pt-2 mt-1 border-t border-slate-700 text-xs text-slate-500">
                                    {color.etiqueta}. Estimación basada en preguntas, ganchos emocionales, estructura y ajuste al formato.
                                </li>
                            </ul>
                        )}
                    </footer>
                </>
            )}
        </article>
    );
}

function EstadoVacio() {
    return (
        <div className="bg-slate-800/50 border border-dashed border-slate-700 rounded-lg p-10 text-center">
            <Sparkles className="h-10 w-10 text-slate-600 mx-auto mb-4" />
            <h2 className="font-bold text-slate-300">Aquí aparecerán tus publicaciones</h2>
            <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
                Escribe una idea, elige el tono y las redes, y cada plataforma recibirá su propia versión:
                hilo en X, artículo en LinkedIn, caption en Instagram, guion en TikTok y conversación en Threads.
            </p>
        </div>
    );
}
