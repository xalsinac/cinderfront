export type BanterEvent =
  | 'miss'
  | 'hit_enemy'
  | 'got_hit'
  | 'kill'
  | 'eliminated'
  | 'out_of_bounds'
  | 'taunt'
  | 'self_hit'
  | 'nuke_fire';

export interface SpeechBubble {
  tankId: number;
  x: number;
  y: number;
  color: string;
  text: string;
  age: number;
  duration: number;
  followTank: boolean;
}

const BANTER_LINES: Record<BanterEvent, string[]> = {
  miss: [
    '¡Era un disparo de advertencia!',
    'El viento me la ha jugado...',
    '¡Ups! Calibrando la mira...',
    'Quería decorar esa montaña.',
    '¡Casi! Te has librado por los pelos.',
    'Maldito cálculo balístico...',
    '¿Quién movió la colina?',
    'Eso era solo para medir la distancia.',
    '¡Tierra mala, tierra mala!',
    'Prometo que el siguiente va dentro.',
    'Un pequeño error de redondeo.',
    '¡Estaba apuntando a un mosquito!',
    'Mi artillero necesita gafas.',
    '¡Demasiado polvo en el periscopio!',
    'Bueno, al menos hice un bonito cráter.',
    '¡No te rías, estaba probando el viento!',
    'El cañón estaba frío, ya verás ahora.',
    '¡Fallo táctico controlado!',
    'Esa piedra me miraba mal.',
    'Por milímetros... bueno, por metros.',
    '¡Maldita gravedad!',
    '¡Relájate, solo te estaba asustando!',
  ],

  hit_enemy: [
    '¡En toda la escotilla!',
    '¡Toma ya! ¡Directo al blindaje!',
    '¡Chúpate esa!',
    '¿Te ha dolido? ¡Aún queda más!',
    '¡Pura precisión quirúrgica!',
    '¡Bum! ¡Física aplicada!',
    '¡Te voy a dejar como un colador!',
    '¡Impacto confirmado! ¡Qué belleza!',
    '¿Necesitas un mecánico?',
    '¡Eso te va a costar chapa y pintura!',
    '¡Sabía que el viento me quería!',
    '¡Siente el calor de mi cañón!',
    '¡Dale saludos a tu blindaje!',
    '¡Dianaaa! ¡Menudo pepinazo!',
    '¡Apunta ese golpe en tu factura!',
    '¡Ni con escudo te salvas!',
    '¡Un regalito explosivo para ti!',
    '¡Eso sí que es puntería fina!',
    '¡Huele a metal chamuscado por ahí!',
    '¡A comer metralla!',
    '¡Sigue quieto, que el próximo te remata!',
    '¡Booom! ¡Me encanta este trabajo!',
  ],

  got_hit: [
    '¡Oye! ¡Acababa de pintar el chasis!',
    '¡Ay! ¡Eso ha escocido!',
    '¡Cobarde, ven aquí y dilo a la cara!',
    '¡Me las vas a pagar muy caro!',
    '¡Solo es un rasguño!',
    '¡Eh, cuidado con la antena!',
    '¡Te tengo en mi lista negra!',
    '¡Suerte de principiante!',
    '¡Mi café se ha derramado por tu culpa!',
    '¡Ahora sí que me has enfadado!',
    '¡No me toques las orugas!',
    '¡Alarma de casco! ¡Aguanta, chatarra!',
    '¡Qué mala educación disparar así!',
    '¡Eso fue un golpe bajo!',
    '¡Aún sigo en pie, listo!',
    '¡Pura potra! ¡Inténtalo otra vez!',
    '¡Me has dejado los oídos pitando!',
    '¡Te voy a devolver el favor por triplicado!',
    '¡Mi blindaje aguanta cosas peores!',
    '¡Ojo, que se me ha soltado un tornillo!',
    '¡Prepárate para mi venganza!',
    '¡Uf, casi me desmontas la torreta!',
  ],

  kill: [
    '¡Uno menos! ¿Quién es el siguiente?',
    '¡Hasta la vista, chatarra!',
    '¡Directo al desguace!',
    '¡Bum! ¡Recoge tus piezas!',
    '¡A dormir con los peces metálicos!',
    '¡Limpieza total en el horizonte!',
    '¡Ese ya no molesta más!',
    '¡Fuegos artificiales gratis!',
    '¡Victoria parcial, estilo total!',
    '¡Que pasen la escoba por ahí!',
    '¡Te mandé a la edad de piedra!',
    '¡Otro trofeo para mi torreta!',
    '¡Demasiado fácil!',
    '¡Eso te pasa por cruzarte en mi mira!',
    '¡Kaboom! ¡Fin de la transmisión!',
    '¡Adiós, amigo, fue divertido!',
    '¡El campo de batalla es mío!',
    '¡Te convertí en confeti metálico!',
    '¡Un minuto de silencio... ya pasó!',
    '¡Siguiente víctima, por favor!',
    '¡Nada sobrevive a mi artillería!',
    '¡Misión cumplida, sin despeinarme!',
  ],

  eliminated: [
    '¡Nooo! ¡Me quedaba una cuota del tanque!',
    '¡Volveré... en la siguiente ronda!',
    '¡Me han reventado la transmisión!',
    '¡Abandonen el tanque!',
    '¡Esto... no... quedará... así!',
    '¡Agh! ¡Maldita sea tu puntería!',
    '¡Ey, eso era trampa!',
    '¡Mi hermoso tanque... hecho cenizas!',
    '¡Nos vemos en el taller!',
    '¡Me rindo... bueno, no tengo opción!',
    '¡Quién apagó las luces?!',
    '¡Vengadme... o no, qué más da!',
    '¡Adiós mundo cruel y pixelado!',
    '¡Se acabó el combustible... y todo lo demás!',
    '¡Dejadme mis piezas intactas!',
    '¡Esto me pasa por no comprar escudo!',
    '¡Puf! ¡A volar tornillos!',
    '¡Me voy por todo lo alto!',
    '¡Recuérdenme como un héroe!',
    '¡La próxima vez llevo una Nuke!',
    '¡Chatarra soy y en chatarra me convertiré!',
    '¡Oye, al menos morí con estilo!',
  ],

  out_of_bounds: [
    '¡Hasta el infinito y más allá!',
    '¡Creo que le he dado a un satélite!',
    '¡Ops! ¡Se fue a la provincia de al lado!',
    '¡Eso ya es problema de la NASA!',
    '¡Demasiada pólvora!',
    '¡Adiós misil, escríbenos desde Marte!',
    '¡Un disparo para la órbita baja!',
    '¡Se me fue un poquito la mano!',
    '¡Alguien en el mapa vecino va a flipar!',
    '¡Estaba saludando a la luna!',
    '¡Fuera del estadio! ¡Home run!',
    '¡Ese proyectil no vuelve nunca!',
    '¡Me pasé tres pueblos!',
    '¡Creo que rompí la barrera del mapa!',
    '¡Potencia al 1000%, puntería al 0%!',
    '¡Vaya desperdicio de munición!',
    '¡Lo mandé directo al espacio exterior!',
    '¡Ups, se me resbaló el dedo en el gatillo!',
    '¡Eso cuenta como exploración espacial!',
    '¡Menos mal que los proyectiles son baratos!',
    '¡Houston, tenemos un problema de ángulo!',
    '¡Se fue de vacaciones fuera de pantalla!',
  ],

  taunt: [
    '¡Agarraos bien, que allá voy!',
    '¿Quién quiere probar mi cañón?',
    '¡Hora del espectáculo!',
    '¡Espero que tengáis paracaídas!',
    '¡A ver quién aguanta este pepinazo!',
    '¡Id rezando a vuestros mecánicos!',
    '¡Mi turno! ¡Empieza la fiesta!',
    '¡No os mováis, que os quiero dar bien!',
    '¡El viento sopla a mi favor!',
    '¿Quién dijo miedo teniendo pólvora?',
    '¡Mirad bien, así es como se apunta!',
    '¡Vuestro blindaje parece de papel!',
    '¡Hoy nadie sale entero de aquí!',
    '¡Calentando motores y cañones!',
    '¡Tengo un regalito para vosotros!',
    '¡A ver cuánto duráis en pie!',
    '¡Preparaos para comer tierra!',
    '¡Silencio, habla la artillería pesada!',
    '¡Esto va a ser rápido y ruidoso!',
    '¡El rey de la colina entra en acción!',
    '¡Os voy a dejar sin montañas!',
    '¡Abran paso al campeón!',
  ],

  self_hit: [
    '¡Me he dado a mí mismo! ¡Qué genio!',
    '¡Ay! ¡Quién puso ese muro ahí?!',
    '¡Fuego amigo... demasiado amigo!',
    '¡No miren, nadie ha visto nada!',
    '¡Eso era una prueba de mi propio blindaje!',
    '¡Maldito viento en contra!',
    '¡Me acabo de sabotear!',
    '¡Qué vergüenza más grande!',
    '¡Olvidé quitar el seguro... o apuntar lejos!',
    '¡Autogol en toda regla!',
    '¡Vale, eso definitivamente NO era el plan!',
    '¡Mi propio cañón me odia!',
    '¡Confirmado: mis armas hacen daño!',
    '¡Al menos sé que la pólvora funciona!',
    '¡Me he despeinado solo!',
    '¡Ups! ¡Rebote traicionero!',
    '¡Quería hacerme un agujero para esconderme!',
    '¡Qué manera más tonta de perder vida!',
    '¡Pido repetir el turno!',
    '¡Si sobrevivo a mí mismo, gano seguro!',
  ],

  nuke_fire: [
    '¡Poneos gafas de sol!',
    '¡Adiós, paisaje bonito!',
    '¡Que empiece el invierno nuclear!',
    '¡A cubierto todo el mundo!',
    '¡Esto va a iluminar el cielo!',
    '¡Borrando montañas en 3, 2, 1...!',
    '¡El botón rojo nunca falla!',
    '¡Va un sol en miniatura para vosotros!',
    '¡Espero que os guste el brillo cegador!',
    '¡Hora de rediseñar el mapa!',
    '¡Nos vemos tras la onda expansiva!',
    '¡Esto sí que es artillería seria!',
    '¡Sujetaos las torretas!',
    '¡Un pequeño regalo radiactivo!',
    '¡La madre de todas las bombas!',
    '¡A ver qué queda de esa colina!',
    '¡Cuidado con las quemaduras solares!',
    '¡Preparando un cráter tamaño XXL!',
    '¡Adiós árboles, adiós rocas, adiós todo!',
    '¡Que tiemble el planeta entero!',
  ],
};

const recentLines: string[] = [];
const MAX_RECENT = 14;

export function pickBanterLine(event: BanterEvent): string {
  const pool = BANTER_LINES[event];
  const candidates = pool.filter((line) => !recentLines.includes(line));
  const list = candidates.length > 0 ? candidates : pool;
  const chosen = list[Math.floor(Math.random() * list.length)];

  recentLines.push(chosen);
  if (recentLines.length > MAX_RECENT) {
    recentLines.shift();
  }
  return chosen;
}
