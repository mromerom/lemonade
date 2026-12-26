import type { Text } from '../../../types';
import { loadStory } from '../../../content/story';
import aeropuertoA2 from '../content/texts/viaje-aeropuerto-a2.txt?raw';
import aeropuertoB1 from '../content/texts/viaje-aeropuerto-b1.txt?raw';
import metroA2 from '../content/texts/viaje-metro-a2.txt?raw';
import metroB1 from '../content/texts/viaje-metro-b1.txt?raw';
import toledoA2 from '../content/texts/viaje-toledo-a2.txt?raw';
import toledoB1 from '../content/texts/viaje-toledo-b1.txt?raw';

/**
 * The Travel topic: Elena's trip from Bilbao to Madrid and Toledo, in three
 * parts, each at A2 and B1. The stories live in src/content/texts/viaje-*.txt;
 * this file holds the questions. Option-writing guidelines are in mercado.ts.
 */

// ---------- Part 1: the airport and the plane ----------

export const viajeAeropuertoA2: Text = {
  ...loadStory(aeropuertoA2, 'texts/viaje-aeropuerto-a2.txt'),
  targets: [
    {
      id: 'facturar',
      kind: 'meaning',
      word: 'factura',
      gloss: 'checks in (luggage)',
      pre: {
        prompt: '«Primero factura la maleta.» ¿Qué significa «factura»?',
        promptEn: '“First she factura her suitcase.” What does “factura” mean?',
        options: [
          { id: 'a', text: 'opens', note: '“Opens” is *abre*, from *abrir*.' },
          {
            id: 'b', text: 'checks in',
            note: '*Facturar la maleta* is to check your suitcase in at the airport, so it travels in the hold.',
          },
          { id: 'c', text: 'invoices', note: '*Facturar* can mean “to invoice” in business, and *una factura* is a bill. At the airport, it’s checking in luggage.' },
          { id: 'd', text: 'packs', note: '“To pack” is *hacer la maleta*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to check in» (a suitcase) en español?',
        promptEn: 'How do you say “to check in” (a suitcase) in Spanish? (the infinitive)',
        accept: ['facturar'],
      },
      match: ['factura', 'facturo'],
    },
    {
      id: 'puerta-de-embarque',
      kind: 'meaning',
      word: 'puerta de embarque',
      gloss: 'boarding gate',
      pre: {
        prompt: '«Busca la puerta de embarque en las pantallas.» ¿Qué es «la puerta de embarque»?',
        promptEn: '“She looks for the puerta de embarque on the screens.” What is “la puerta de embarque”?',
        options: [
          { id: 'a', text: 'the exit', note: '“The exit” is *la salida*.' },
          { id: 'b', text: 'the check-in desk', note: 'That’s *el mostrador de facturación*.' },
          {
            id: 'c', text: 'the boarding gate',
            note: '*Embarcar* is to board, so *la puerta de embarque* is the gate where you get on the plane.',
          },
          { id: 'd', text: 'the shop', note: '“The shop” is *la tienda*.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: '¿Cómo se dice «the boarding gate» en español?',
        promptEn: 'How do you say “the boarding gate” in Spanish?',
        accept: ['la puerta de embarque', 'puerta de embarque'],
      },
      match: ['puerta'],
      evidenceHint: 'embarque',
    },
    {
      id: 'vuelo',
      kind: 'meaning',
      word: 'vuelo',
      gloss: 'flight',
      pre: {
        prompt: '¿Cómo se dice «flight» en español?',
        promptEn: 'How do you say “flight” in Spanish?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'vuelta', note: '*La vuelta* is the return, or a turn: *billete de ida y vuelta* is a return ticket.' },
          { id: 'b', text: 'vuelo', note: '*El vuelo* is the flight, from *volar*, to fly.' },
          { id: 'c', text: 'vuelvo', note: '*Vuelvo* is “I come back”, from *volver*.' },
          { id: 'd', text: 'velo', note: '*El velo* is a veil.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «the flight» en español?',
        promptEn: 'How do you say “the flight” in Spanish?',
        accept: ['el vuelo', 'vuelo'],
      },
      match: ['vuelo'],
    },
    {
      id: 'asiento',
      kind: 'meaning',
      word: 'asiento',
      gloss: 'seat',
      pre: {
        prompt: '«Elena tiene un asiento al lado de la ventana.» ¿Qué es «un asiento»?',
        promptEn: '“Elena has an asiento next to the window.” What is “un asiento”?',
        options: [
          { id: 'a', text: 'a ticket', note: '“A ticket” is *un billete*.' },
          { id: 'b', text: 'a seat', note: '*Un asiento* is a seat, from *sentarse*, to sit down.' },
          { id: 'c', text: 'an accent', note: '“An accent” is *un acento*. It sounds close.' },
          { id: 'd', text: 'a bag', note: '“A bag” is *una bolsa*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «a seat» (on a plane) en español?',
        promptEn: 'How do you say “a seat” (on a plane) in Spanish?',
        accept: ['un asiento', 'asiento', 'el asiento'],
      },
      match: ['asiento'],
    },
    {
      id: 'salir-el',
      kind: 'form',
      verb: 'salir',
      person: 'él/ella',
      tense: 'present',
      forms: { yo: 'salgo', tú: 'sales', 'él/ella': 'sale', nosotros: 'salimos', 'ellos/ellas': 'salen' },
      pre: {
        prompt: 'El avión ___ a las diez.',
        promptEn: 'The plane leaves at ten. (salir = to leave)',
        options: [
          { id: 'a', text: 'salgo', note: '*Salgo* is the *yo* form, and it’s irregular. The plane is *él*: *sale*.' },
          { id: 'b', text: 'sale', note: '*Sale* is the *él/ella* form of *salir*. Only *yo* is irregular: *salgo*.' },
          { id: 'c', text: 'salen', note: '*Salen* is plural. *El avión* is one plane.' },
          { id: 'd', text: 'salió', note: '*Salió* is the past: “it left”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'El avión ___ a las diez. (salir)',
        promptEn: 'The plane leaves at ten.',
        accept: ['sale'],
      },
      match: ['sale'],
    },
    {
      id: 'ver-yo',
      kind: 'form',
      verb: 'ver',
      person: 'yo',
      tense: 'present',
      forms: { yo: 'veo', tú: 'ves', 'él/ella': 've', nosotros: 'vemos', 'ellos/ellas': 'ven' },
      pre: {
        prompt: 'Desde el avión, (yo) ___ las montañas.',
        promptEn: 'From the plane, I see the mountains. (ver = to see)',
        options: [
          { id: 'a', text: 've' },
          { id: 'b', text: 'vi', note: '*Vi* is the past: “I saw”.' },
          { id: 'c', text: 'veo', note: '*Veo* is the *yo* form of *ver*: it keeps the *e* of the stem.' },
          { id: 'd', text: 'vengo', note: '*Vengo* is “I come”, from *venir*.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Desde el avión, (yo) ___ las montañas. (ver)',
        promptEn: 'From the plane, I see the mountains.',
        accept: ['veo'],
      },
      match: ['ve', 'veo'],
      evidenceHint: 'montañas',
    },
  ],
};

export const viajeAeropuertoB1: Text = {
  ...loadStory(aeropuertoB1, 'texts/viaje-aeropuerto-b1.txt'),
  targets: [
    {
      id: 'acabar-de',
      kind: 'meaning',
      word: 'acababa de',
      gloss: 'had just',
      pre: {
        prompt: '«Su hermano acababa de mudarse a Madrid.» ¿Qué significa «acababa de»?',
        promptEn: '“Her brother acababa de move to Madrid.” What does “acababa de” mean?',
        options: [
          { id: 'a', text: 'was about to', note: '“Was about to” is *estaba a punto de*.' },
          {
            id: 'b', text: 'had just',
            note: '*Acabar de* + infinitive is “to have just done something”. In the *imperfecto*, *acababa de* is “had just”.',
          },
          { id: 'c', text: 'refused to', note: '“Refused to” is *se negó a*.' },
          { id: 'd', text: 'finally', note: '*Acabar* alone can mean “to finish”, but *acabar de* + infinitive means “to have just”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to have just (done something)» en español?',
        promptEn: 'How do you say “to have just (done something)” in Spanish? (the infinitive)',
        accept: ['acabar de'],
      },
      match: ['acababa'],
    },
    {
      id: 'llegar-pret',
      kind: 'form',
      verb: 'llegar',
      person: 'yo',
      tense: 'pretérito indefinido',
      forms: { yo: 'llegué', tú: 'llegaste', 'él/ella': 'llegó', nosotros: 'llegamos', 'ellos/ellas': 'llegaron' },
      wrongForms: {
        llegaba: '*imperfecto*, for background. Getting to the airport is one finished event, so the *indefinido*',
        llegé: 'misspelled. Before *e*, the *g* needs a *u* to keep its sound: *llegué*',
      },
      pre: {
        prompt: 'Aquel viernes ___ al aeropuerto dos horas antes.',
        promptEn: 'That Friday I got to the airport two hours early. (llegar = to arrive)',
        options: [
          { id: 'a', text: 'llegaba', note: '*Llegaba* is the *imperfecto*, for background or habits. Getting there that Friday is one finished event: *llegué*.' },
          {
            id: 'b', text: 'llegué',
            note: '*Llegué* is the *indefinido* for *yo*. The *u* keeps the hard *g* sound before *e*.',
          },
          { id: 'c', text: 'llegó', note: '*Llegó* is *él/ella*. In the retelling, Elena is talking: *yo llegué*.' },
          { id: 'd', text: 'llegue', note: '*Llegue*, without the accent, is the present subjunctive.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Aquel viernes (yo) ___ al aeropuerto dos horas antes. (llegar)',
        promptEn: 'That Friday I got to the airport two hours early.',
        accept: ['llegué'],
        traps: { llege: 'Before *e*, the *g* needs a *u*: *llegué*.', llegé: 'Before *e*, the *g* needs a *u*: *llegué*.' },
      },
      match: ['llegó', 'llegué'],
      evidenceHint: 'aeropuerto',
    },
    {
      id: 'esperar-impf',
      kind: 'form',
      verb: 'esperar',
      person: 'él/ella',
      tense: 'pretérito imperfecto',
      forms: { yo: 'esperaba', tú: 'esperabas', 'él/ella': 'esperaba', nosotros: 'esperábamos', 'ellos/ellas': 'esperaban' },
      wrongForms: {
        esperó: '*indefinido*. After *mientras*, for something in progress, use the *imperfecto*',
      },
      pre: {
        prompt: 'Mientras ___, miraba los aviones por la ventana.',
        promptEn: 'While she was waiting, she watched the planes through the window. (esperar = to wait)',
        options: [
          { id: 'a', text: 'esperó', note: '*Esperó* is the *indefinido*, for a finished event. After *mientras* (“while”), for something in progress, use the *imperfecto*.' },
          { id: 'b', text: 'espera', note: '*Espera* is the present. The story is in the past.' },
          {
            id: 'c', text: 'esperaba',
            note: '*Esperaba* is the *imperfecto*: what was going on in the background while something else happened.',
          },
          { id: 'd', text: 'esperaría', note: '*Esperaría* is the conditional: “would wait”.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Mientras ___, miraba los aviones por la ventana. (esperar)',
        promptEn: 'While she was waiting, she watched the planes through the window.',
        accept: ['esperaba'],
      },
      match: ['esperaba'],
      evidenceHint: 'mientras',
    },
    {
      id: 'despegar',
      kind: 'meaning',
      word: 'despegó',
      gloss: 'took off',
      pre: {
        prompt: '«Cuando el avión despegó, Elena cerró los ojos.» ¿Qué significa «despegó»?',
        promptEn: '“When the plane despegó, Elena closed her eyes.” What does “despegó” mean?',
        options: [
          { id: 'a', text: 'landed', note: '“Landed” is *aterrizó*, from *aterrizar*.' },
          { id: 'b', text: 'took off', note: '*Despegar* is for a plane taking off. Literally it’s “to unstick”: the plane comes unstuck from the ground.' },
          { id: 'c', text: 'shook', note: '“Shook” is *se movió* or *tembló*.' },
          { id: 'd', text: 'was delayed', note: '“Was delayed” is *se retrasó*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to take off» (a plane) en español?',
        promptEn: 'How do you say “to take off” (a plane) in Spanish? (the infinitive)',
        accept: ['despegar'],
        traps: { aterrizar: '*Aterrizar* is the opposite: to land.' },
      },
      match: ['despegó'],
    },
    {
      id: 'cubiertas',
      kind: 'meaning',
      word: 'cubiertas de nieve',
      gloss: 'covered in snow',
      pre: {
        prompt: '«Vio las montañas cubiertas de nieve.» ¿Qué significa «cubiertas de nieve»?',
        promptEn: '“She saw the mountains cubiertas de nieve.” What does “cubiertas de nieve” mean?',
        options: [
          { id: 'a', text: 'hidden by clouds', note: '“Hidden by clouds” is *escondidas entre las nubes*.' },
          { id: 'b', text: 'covered in snow', note: '*Cubierto* is the participle of *cubrir*, to cover. It agrees with *las montañas*: *cubiertas*.' },
          { id: 'c', text: 'far away', note: '“Far away” is *lejos*.' },
          { id: 'd', text: 'lit by the sun', note: '“Lit by the sun” is *iluminadas por el sol*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «snow» en español?',
        promptEn: 'How do you say “snow” in Spanish?',
        accept: ['nieve', 'la nieve'],
      },
      match: ['cubiertas'],
    },
    {
      id: 'volver-cond',
      kind: 'form',
      verb: 'volver',
      person: 'yo',
      tense: 'conditional',
      forms: { yo: 'volvería', tú: 'volverías', 'él/ella': 'volvería', nosotros: 'volveríamos', 'ellos/ellas': 'volverían' },
      wrongForms: {
        volviera: 'imperfect subjunctive. That goes in the *si* half; the other half takes the conditional',
        volveré: 'future. After *si tuviera*, the result is the conditional',
      },
      pre: {
        prompt: 'Si tuviera que elegir otra vez, ___ a viajar en avión.',
        promptEn: 'If I had to choose again, I would travel by plane again. (volver a = to do again)',
        options: [
          { id: 'a', text: 'volviera', note: '*Volviera* is the imperfect subjunctive. It goes in the *si* half (*si tuviera*); the result is the conditional.' },
          { id: 'b', text: 'volveré', note: '*Volveré* is the future: “I will”. For something imagined after *si tuviera*, use the conditional.' },
          {
            id: 'c', text: 'volvería',
            note: '*Volvería* is the conditional: “I would”. *Si* + imperfect subjunctive, then the conditional.',
          },
          { id: 'd', text: 'vuelvo', note: '*Vuelvo* is the present.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Si tuviera que elegir otra vez, ___ a viajar en avión. (volver)',
        promptEn: 'If I had to choose again, I would travel by plane again.',
        accept: ['volvería'],
      },
      match: ['volvería'],
    },
  ],
};

// ---------- Part 2: the metro, the train and renting a car ----------

export const viajeMetroA2: Text = {
  ...loadStory(metroA2, 'texts/viaje-metro-a2.txt'),
  targets: [
    {
      id: 'coger',
      kind: 'meaning',
      word: 'coger',
      gloss: 'to take (transport)',
      pre: {
        prompt: '«Va a coger el metro.» ¿Qué significa «coger» aquí?',
        promptEn: '“She’s going to coger the metro.” What does “coger” mean here?',
        options: [
          { id: 'a', text: 'to take', note: 'In Spain, *coger* is everyday for taking transport: *coger el metro*, *coger un taxi*. In much of Latin America, people say *tomar*.' },
          { id: 'b', text: 'to wait for', note: '“To wait for” is *esperar*.' },
          { id: 'c', text: 'to look for', note: '“To look for” is *buscar*.' },
          { id: 'd', text: 'to pay for', note: '“To pay for” is *pagar*.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «to take» (the metro) en España?',
        promptEn: 'How do you say “to take” (the metro) in Spain? (the infinitive)',
        accept: ['coger'],
        variants: { tomar: '*Tomar el metro* is right too, and it’s what most of Latin America says. In Spain, *coger* is more common.' },
      },
      match: ['coger', 'coge', 'cojo'],
    },
    {
      id: 'billete',
      kind: 'meaning',
      word: 'billete',
      gloss: 'ticket',
      pre: {
        prompt: '¿Cómo se dice «ticket» (for a train or the metro) en español de España?',
        promptEn: 'How do you say “ticket” (for a train or the metro) in Spain?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'billetera', note: '*La billetera* is a wallet.' },
          { id: 'b', text: 'billete', note: '*El billete* is a ticket in Spain. It’s also a banknote: *un billete de diez euros*.' },
          { id: 'c', text: 'tique', note: '*Tique* exists, but it’s for receipts and some tickets; for transport, Spain says *billete*.' },
          { id: 'd', text: 'boleta', note: '*Boleta* is a receipt or a ballot in some countries.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «a ticket» (for the train) en España?',
        promptEn: 'How do you say “a ticket” (for the train) in Spain?',
        accept: ['un billete', 'billete', 'el billete'],
        variants: { boleto: '*Boleto* is right in much of Latin America. In Spain, it’s *billete*.' },
      },
      match: ['billete'],
    },
    {
      id: 'anden',
      kind: 'meaning',
      word: 'andén',
      gloss: 'platform',
      pre: {
        prompt: '«En el andén hay mucha gente.» ¿Qué es «el andén»?',
        promptEn: '“There are a lot of people on the andén.” What is “el andén”?',
        options: [
          { id: 'a', text: 'the platform', note: '*El andén* is the platform where you wait for the train or the metro.' },
          { id: 'b', text: 'the ticket office', note: '“The ticket office” is *la taquilla*.' },
          { id: 'c', text: 'the carriage', note: '“The carriage” is *el vagón*.' },
          { id: 'd', text: 'they walk', note: '*Anden*, without the accent, is a form of *andar* (to walk).' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «the platform» (in a station) en español?',
        promptEn: 'How do you say “the platform” (in a station) in Spanish?',
        accept: ['el andén', 'andén'],
        traps: { anden: '*Andén* needs the accent: without it, it’s a form of *andar*.', 'el anden': '*Andén* needs the accent: without it, it’s a form of *andar*.' },
      },
      match: ['andén'],
    },
    {
      id: 'bajar',
      kind: 'meaning',
      word: 'baja',
      gloss: 'gets off',
      pre: {
        prompt: '«Elena baja en Sol.» ¿Qué significa «baja» aquí?',
        promptEn: '“Elena baja at Sol.” What does “baja” mean here?',
        options: [
          { id: 'a', text: 'is short', note: '*Baja* can be the adjective “short” (*Elena es baja*). Here it’s the verb *bajar*.' },
          { id: 'b', text: 'gets off', note: '*Bajar* is to go down, and to get off a train, bus or metro: *bajo en Sol*.' },
          { id: 'c', text: 'changes', note: '“Changes” (lines) is *cambia*.' },
          { id: 'd', text: 'gets on', note: '“Gets on” is *sube*, from *subir*: the opposite.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to get off» (the metro) en español?',
        promptEn: 'How do you say “to get off” (the metro) in Spanish? (the infinitive)',
        accept: ['bajar', 'bajarse'],
        traps: { subir: '*Subir* is the opposite: to get on.' },
      },
      match: ['baja', 'bajo'],
    },
    {
      id: 'alquilar',
      kind: 'meaning',
      word: 'alquilar',
      gloss: 'to rent',
      pre: {
        prompt: '«Diego quiere alquilar un coche.» ¿Qué significa «alquilar»?',
        promptEn: '“Diego wants to alquilar a car.” What does “alquilar” mean?',
        options: [
          { id: 'a', text: 'to buy', note: '“To buy” is *comprar*.' },
          { id: 'b', text: 'to drive', note: '“To drive” is *conducir* in Spain (*manejar* in much of Latin America).' },
          { id: 'c', text: 'to rent', note: '*Alquilar* is to rent: a car, a flat, a bike. The rent itself is *el alquiler*.' },
          { id: 'd', text: 'to fix', note: '“To fix” is *arreglar*.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: '¿Cómo se dice «to rent» en español?',
        promptEn: 'How do you say “to rent” in Spanish? (the infinitive)',
        accept: ['alquilar'],
        variants: { rentar: '*Rentar* is used in Mexico and some other countries. In Spain, it’s *alquilar*.' },
      },
      match: ['alquilar'],
    },
    {
      id: 'preferir-ella',
      kind: 'form',
      verb: 'preferir',
      person: 'él/ella',
      tense: 'present',
      forms: { yo: 'prefiero', tú: 'prefieres', 'él/ella': 'prefiere', nosotros: 'preferimos', 'ellos/ellas': 'prefieren' },
      pre: {
        prompt: 'Diego quiere alquilar un coche, pero Elena ___ el tren.',
        promptEn: 'Diego wants to rent a car, but Elena prefers the train. (preferir = to prefer)',
        options: [
          { id: 'a', text: 'prefere', note: '*Preferir* changes *e* to *ie* in the stressed syllable: *prefiere*.' },
          { id: 'b', text: 'prefiere', note: '*Prefiere*: the second *e* becomes *ie*, like *quiere* from *querer*.' },
          { id: 'c', text: 'prefiero', note: '*Prefiero* is the *yo* form.' },
          { id: 'd', text: 'preferimos', note: '*Preferimos* is *nosotros*, and keeps the *e*: the stress isn’t on it.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Diego quiere alquilar un coche, pero Elena ___ el tren. (preferir)',
        promptEn: 'Diego wants to rent a car, but Elena prefers the train.',
        accept: ['prefiere'],
        traps: { prefere: '*Preferir* changes *e* to *ie*: *prefiere*.' },
      },
      match: ['prefiere', 'prefiero'],
    },
  ],
};

export const viajeMetroB1: Text = {
  ...loadStory(metroB1, 'texts/viaje-metro-b1.txt'),
  targets: [
    {
      id: 'prestar-atencion',
      kind: 'meaning',
      word: 'prestó atención',
      gloss: 'paid attention',
      pre: {
        prompt: '«No le prestó atención.» ¿Qué significa «prestar atención»?',
        promptEn: '“She didn’t prestó atención to him.” What does “prestar atención” mean?',
        options: [
          { id: 'a', text: 'to lend money', note: '*Prestar* alone is to lend. With *atención*, it’s to pay attention.' },
          { id: 'b', text: 'to pay attention', note: 'English pays attention; Spanish lends it: *prestar atención*.' },
          { id: 'c', text: 'to say thank you', note: '“To say thank you” is *dar las gracias*.' },
          { id: 'd', text: 'to get angry', note: '“To get angry” is *enfadarse*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to pay attention» en español?',
        promptEn: 'How do you say “to pay attention” in Spanish?',
        accept: ['prestar atención'],
        traps: { 'pagar atención': 'In Spanish you lend attention: *prestar atención*.' },
      },
      match: ['prestó', 'presté'],
    },
    {
      id: 'darse-cuenta',
      kind: 'meaning',
      word: 'se dio cuenta de',
      gloss: 'realized',
      pre: {
        prompt: '«Se dio cuenta de que iba en la dirección contraria.» ¿Qué significa «se dio cuenta de»?',
        promptEn: '“Se dio cuenta de that she was going the wrong way.” What does “se dio cuenta de” mean?',
        options: [
          { id: 'a', text: 'she counted', note: '“She counted” is *contó*.' },
          { id: 'b', text: 'she realized', note: '*Darse cuenta de* is to realize, to notice. *Me di cuenta*, *se dio cuenta*.' },
          { id: 'c', text: 'she complained', note: '“She complained” is *se quejó*.' },
          { id: 'd', text: 'she gave an account', note: 'Word for word it looks like that, but *darse cuenta* is “to realize”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to realize» en español?',
        promptEn: 'How do you say “to realize” (to notice) in Spanish? (the infinitive)',
        accept: ['darse cuenta', 'darse cuenta de'],
        traps: { realizar: '*Realizar* is a false friend: it means to carry out. “To realize” is *darse cuenta*.' },
      },
      match: ['dio', 'di'],
      evidenceHint: 'cuenta',
    },
    {
      id: 'contraria',
      kind: 'meaning',
      word: 'dirección contraria',
      gloss: 'opposite direction',
      pre: {
        prompt: '«Iba en la dirección contraria.» ¿Qué significa «la dirección contraria»?',
        promptEn: '“She was going in the dirección contraria.” What does it mean?',
        options: [
          { id: 'a', text: 'the right address', note: '*Dirección* can be an address, but here it’s a direction. “The right one” would be *la correcta*.' },
          { id: 'b', text: 'the opposite direction', note: '*Contrario* is opposite. *Dirección* agrees with it: *la dirección contraria*.' },
          { id: 'c', text: 'the same direction', note: '“The same direction” is *la misma dirección*.' },
          { id: 'd', text: 'the fast train', note: '“The fast train” is *el tren rápido*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «the opposite direction» en español?',
        promptEn: 'How do you say “the opposite direction” in Spanish?',
        accept: ['la dirección contraria', 'dirección contraria', 'la dirección opuesta', 'dirección opuesta'],
      },
      match: ['contraria'],
    },
    {
      id: 'coger-pret',
      kind: 'form',
      verb: 'coger',
      person: 'yo',
      tense: 'pretérito indefinido',
      forms: { yo: 'cogí', tú: 'cogiste', 'él/ella': 'cogió', nosotros: 'cogimos', 'ellos/ellas': 'cogieron' },
      wrongForms: { cogía: '*imperfecto*. Taking the train is one finished event, so the *indefinido*' },
      pre: {
        prompt: '(Yo) ___ el primer tren que llegó.',
        promptEn: 'I took the first train that came. (coger = to take)',
        options: [
          { id: 'a', text: 'cogía', note: '*Cogía* is the *imperfecto*. Taking that train is one finished event: *cogí*.' },
          { id: 'b', text: 'cogí', note: '*Cogí* is the *indefinido* for *yo*: one finished action.' },
          { id: 'c', text: 'cojo', note: '*Cojo* is the present. Note the *j*: *g* becomes *j* before *o*.' },
          { id: 'd', text: 'cogió', note: '*Cogió* is *él/ella*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '(Yo) ___ el primer tren que llegó. (coger)',
        promptEn: 'I took the first train that came.',
        accept: ['cogí'],
      },
      match: ['cogió', 'cogí'],
      evidenceHint: 'tren',
    },
    {
      id: 'cambiar-subj',
      kind: 'form',
      verb: 'cambiar',
      person: 'él/ella',
      tense: 'imperfect subjunctive',
      unit: 'b1-subjunctive',
      forms: { yo: 'cambiara', tú: 'cambiaras', 'él/ella': 'cambiara', nosotros: 'cambiáramos', 'ellos/ellas': 'cambiaran' },
      wrongForms: {
        cambiaba: '*imperfecto* (indicative). After *le dijo que* for an order, use the subjunctive',
        cambie: 'present subjunctive. *Dijo* is in the past, so the subjunctive moves to the past too: *cambiara*',
      },
      pre: {
        prompt: 'La señora le dijo que ___ a la línea uno.',
        promptEn: 'The woman told her to change to line one. (cambiar = to change)',
        options: [
          { id: 'a', text: 'cambiaba', note: '*Cambiaba* reports what she used to do. For an order (“told her to”), use the subjunctive.' },
          { id: 'b', text: 'cambie', note: '*Cambie* is the present subjunctive. After a past verb (*dijo*), it moves to the past: *cambiara*.' },
          { id: 'c', text: 'cambiara', note: '*Cambiara* is the imperfect subjunctive: reported orders in the past (*le dijo que cambiara*).' },
          { id: 'd', text: 'cambió', note: '*Cambió* says she did change, not that she was told to.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'La señora le dijo que ___ a la línea uno. (cambiar)',
        promptEn: 'The woman told her to change to line one.',
        accept: ['cambiara'],
        variants: { cambiase: '*Cambiase* is the other form of the imperfect subjunctive. Both are right; *cambiara* is more common.' },
      },
      match: ['cambiara'],
    },
    {
      id: 'perderse-cond',
      kind: 'form',
      verb: 'perderse',
      person: 'nosotros',
      tense: 'conditional',
      forms: { yo: 'perdería', tú: 'perderías', 'él/ella': 'perdería', nosotros: 'perderíamos', 'ellos/ellas': 'perderían' },
      wrongForms: { perdiéramos: 'imperfect subjunctive. That goes in the *si* half; the result is the conditional' },
      pre: {
        prompt: 'Si alquiláramos un coche, nos ___ los dos.',
        promptEn: 'If we rented a car, we would both get lost. (perderse = to get lost)',
        options: [
          { id: 'a', text: 'perdiéramos', note: '*Perdiéramos* is the imperfect subjunctive, for the *si* half. The result takes the conditional.' },
          { id: 'b', text: 'perderemos', note: '*Perderemos* is the future: “we will”. After *si alquiláramos*, it’s the conditional.' },
          { id: 'c', text: 'perderíamos', note: '*Perderíamos* is the conditional: “we would get lost”.' },
          { id: 'd', text: 'perdemos', note: '*Perdemos* is the present.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Si alquiláramos un coche, nos ___ los dos. (perderse)',
        promptEn: 'If we rented a car, we would both get lost.',
        accept: ['perderíamos'],
      },
      match: ['perderíamos'],
    },
  ],
};

// ---------- Part 3: the hotel, the cathedral and a museum ----------

export const viajeToledoA2: Text = {
  ...loadStory(toledoA2, 'texts/viaje-toledo-a2.txt'),
  targets: [
    {
      id: 'reservar',
      kind: 'meaning',
      word: 'reserva',
      gloss: 'books',
      pre: {
        prompt: '«Elena reserva una habitación.» ¿Qué significa «reserva»?',
        promptEn: '“Elena reserva a room.” What does “reserva” mean?',
        options: [
          { id: 'a', text: 'books', note: '*Reservar* is to book: a room, a table, a ticket. *Una reserva* is a booking.' },
          { id: 'b', text: 'cleans', note: '“Cleans” is *limpia*.' },
          { id: 'c', text: 'keeps back', note: '*Reservar* can mean to save something for later, but with *una habitación* it’s booking.' },
          { id: 'd', text: 'pays for', note: '“Pays for” is *paga*.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «to book» (a room) en español?',
        promptEn: 'How do you say “to book” (a room) in Spanish? (the infinitive)',
        accept: ['reservar'],
      },
      match: ['reserva', 'reservo'],
    },
    {
      id: 'habitacion',
      kind: 'meaning',
      word: 'habitación',
      gloss: 'room',
      pre: {
        prompt: '¿Cómo se dice «a room» (in a hotel) en español?',
        promptEn: 'How do you say “a room” (in a hotel) in Spanish?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'una habitación', note: '*Una habitación* is a room, in a hotel or a home. It’s feminine, like most words in *-ción*.' },
          { id: 'b', text: 'un hábito', note: '*Un hábito* is a habit.' },
          { id: 'c', text: 'un cuarto', note: '*Un cuarto* can also be a room, but in a hotel, Spain says *habitación*. It’s also “a quarter”.' },
          { id: 'd', text: 'una sala', note: '*Una sala* is a large room or hall, like in a museum.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «a double room» en español?',
        promptEn: 'How do you say “a double room” in Spanish?',
        accept: ['una habitación doble', 'habitación doble'],
        traps: { 'un habitación doble': '*Habitación* is feminine: *una habitación*.' },
      },
      match: ['habitación'],
    },
    {
      id: 'llave',
      kind: 'meaning',
      word: 'llave',
      gloss: 'key',
      pre: {
        prompt: '«El recepcionista les da la llave.» ¿Qué es «la llave»?',
        promptEn: '“The receptionist gives them the llave.” What is “la llave”?',
        options: [
          { id: 'a', text: 'the bill', note: '“The bill” is *la cuenta*, or *la factura*.' },
          { id: 'b', text: 'the map', note: '“The map” is *el mapa*. Masculine, even though it ends in *-a*.' },
          { id: 'c', text: 'the key', note: '*La llave* is the key. It’s also a tap or a wrench in some places.' },
          { id: 'd', text: 'the rain', note: '“The rain” is *la lluvia*. It starts the same way.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: '¿Cómo se dice «the key» en español?',
        promptEn: 'How do you say “the key” in Spanish?',
        accept: ['la llave', 'llave'],
        traps: { 'la yave': 'It’s spelled with *ll*: *llave*.' },
      },
      match: ['llave'],
    },
    {
      id: 'ascensor',
      kind: 'meaning',
      word: 'ascensor',
      gloss: 'lift, elevator',
      pre: {
        prompt: '«La habitación está en el tercer piso, y no hay ascensor.» ¿Qué es «un ascensor»?',
        promptEn: '“The room is on the third floor, and there’s no ascensor.” What is “un ascensor”?',
        options: [
          { id: 'a', text: 'a lift', note: '*El ascensor* is the lift (elevator). It goes up: *ascender*.' },
          { id: 'b', text: 'a balcony', note: '“A balcony” is *un balcón*.' },
          { id: 'c', text: 'a promotion', note: '“A promotion” at work is *un ascenso*. Close, but no *r*.' },
          { id: 'd', text: 'a staircase', note: '“Stairs” are *las escaleras*.' },
        ],
        correctOptionId: 'a',
      },
      post: {
        prompt: '¿Cómo se dice «the lift» (the elevator) en español?',
        promptEn: 'How do you say “the lift” (the elevator) in Spanish?',
        accept: ['el ascensor', 'ascensor'],
      },
      match: ['ascensor'],
    },
    {
      id: 'hacer-fotos',
      kind: 'form',
      verb: 'hacer',
      person: 'yo',
      tense: 'present',
      forms: { yo: 'hago', tú: 'haces', 'él/ella': 'hace', nosotros: 'hacemos', 'ellos/ellas': 'hacen' },
      pre: {
        prompt: '(Yo) ___ muchas fotos de las ventanas de colores.',
        promptEn: 'I take lots of photos of the coloured windows. (hacer fotos = to take photos)',
        options: [
          { id: 'a', text: 'hace' },
          { id: 'b', text: 'hago', note: '*Hago* is the *yo* form of *hacer*, and it’s irregular. In Spain, you *hacer* photos; in much of Latin America, you *tomar* them.' },
          { id: 'c', text: 'haco', note: '*Haco* doesn’t exist: the *yo* form of *hacer* is irregular, *hago*.' },
          { id: 'd', text: 'hice', note: '*Hice* is the past: “I did”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '(Yo) ___ muchas fotos de las ventanas de colores. (hacer)',
        promptEn: 'I take lots of photos of the coloured windows.',
        accept: ['hago'],
        traps: { haco: 'The *yo* form of *hacer* is irregular: *hago*.' },
      },
      match: ['hace', 'hago'],
      evidenceHint: 'fotos',
    },
    {
      id: 'encantar',
      kind: 'form',
      verb: 'encantar',
      person: 'ellos/ellas',
      tense: 'present',
      unit: 'a1-gustar',
      forms: { 'él/ella': 'encanta', 'ellos/ellas': 'encantan' },
      pre: {
        prompt: 'A mí me ___ los cuadros.',
        promptEn: 'I love the paintings. (encantar works like gustar)',
        options: [
          { id: 'a', text: 'encanto', note: 'With *encantar*, like *gustar*, the verb agrees with what’s loved, not the person: *los cuadros* → *encantan*.' },
          { id: 'b', text: 'encanta', note: '*Encanta* is singular. *Los cuadros* is plural: *encantan*.' },
          { id: 'c', text: 'encantan', note: '*Encantar* works like *gustar*: the verb agrees with what you love. *Los cuadros* → *encantan*.' },
          { id: 'd', text: 'encantamos', note: '*Encantamos* means “we delight”.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'A mí me ___ los cuadros. (encantar)',
        promptEn: 'I love the paintings.',
        accept: ['encantan'],
      },
      match: ['encantan'],
    },
  ],
};

export const viajeToledoB1: Text = {
  ...loadStory(toledoB1, 'texts/viaje-toledo-b1.txt'),
  targets: [
    {
      id: 'reservar-plusc',
      kind: 'form',
      verb: 'reservar',
      person: 'yo',
      tense: 'pluperfect',
      unit: 'a2-perfect',
      forms: { yo: 'había reservado', tú: 'habías reservado', 'él/ella': 'había reservado', nosotros: 'habíamos reservado', 'ellos/ellas': 'habían reservado' },
      wrongForms: {
        'he reservado': '*pretérito perfecto*: “I have booked”. The booking was before the trip, which is already in the past',
        reservaba: '*imperfecto*. For something done before another past event, use *había* + participle',
      },
      pre: {
        prompt: 'Yo ___ una habitación en un hotel pequeño.',
        promptEn: 'I had booked a room in a small hotel. (reservar = to book)',
        options: [
          { id: 'a', text: 'he reservado', note: '*He reservado* is “I have booked”. The booking came before a trip that’s already past: *había reservado*.' },
          { id: 'b', text: 'había reservado', note: '*Había reservado* is the *pluscuamperfecto*, “had booked”: something done before another past event.' },
          { id: 'c', text: 'reservaba', note: '*Reservaba* is the *imperfecto*, for habits or background.' },
          { id: 'd', text: 'reservaría', note: '*Reservaría* is the conditional: “would book”.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Yo ___ una habitación en un hotel pequeño. (reservar, “had booked”)',
        promptEn: 'I had booked a room in a small hotel.',
        accept: ['había reservado'],
      },
      match: ['había'],
      evidenceHint: 'reservado',
    },
    {
      id: 'pesada',
      kind: 'meaning',
      word: 'pesada',
      gloss: 'heavy',
      pre: {
        prompt: '«Diego llevaba la maleta más pesada.» ¿Qué significa «pesada»?',
        promptEn: '“Diego was carrying the most pesada suitcase.” What does “pesada” mean?',
        options: [
          { id: 'a', text: 'expensive', note: '“Expensive” is *cara*.' },
          { id: 'b', text: 'heavy', note: '*Pesado* is heavy, from *pesar*, to weigh. It agrees with *la maleta*: *pesada*. Said of a person, it means annoying.' },
          { id: 'c', text: 'full', note: '“Full” is *llena*.' },
          { id: 'd', text: 'old', note: '“Old” is *vieja*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «heavy» en español?',
        promptEn: 'How do you say “heavy” in Spanish? (any form)',
        accept: ['pesado', 'pesada', 'pesados', 'pesadas'],
      },
      match: ['pesada'],
    },
    {
      id: 'escaleras',
      kind: 'meaning',
      word: 'escaleras',
      gloss: 'stairs',
      pre: {
        prompt: '¿Cómo se dice «the stairs» en español?',
        promptEn: 'How do you say “the stairs” in Spanish?',
        optionsLang: 'language',
        options: [
          { id: 'a', text: 'las escuelas', note: '*Las escuelas* are schools.' },
          { id: 'b', text: 'las escaleras', note: '*Las escaleras* are the stairs. *La escalera* (singular) is also a ladder.' },
          { id: 'c', text: 'las escalas', note: '*Las escalas* are stopovers on a flight, or scales.' },
          { id: 'd', text: 'los pisos', note: '*Los pisos* are floors, or flats.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «the stairs» en español?',
        promptEn: 'How do you say “the stairs” in Spanish?',
        accept: ['las escaleras', 'escaleras', 'la escalera', 'escalera'],
      },
      match: ['escaleras'],
    },
    {
      id: 'leer-impf',
      kind: 'form',
      verb: 'leer',
      person: 'él/ella',
      tense: 'pretérito imperfecto',
      forms: { yo: 'leía', tú: 'leías', 'él/ella': 'leía', nosotros: 'leíamos', 'ellos/ellas': 'leían' },
      wrongForms: { leyó: '*indefinido*. After *mientras*, for something in progress, use the *imperfecto*' },
      pre: {
        prompt: 'Mientras Diego ___ la guía, yo miraba las ventanas de colores.',
        promptEn: 'While Diego was reading the guidebook, I was looking at the coloured windows. (leer = to read)',
        options: [
          { id: 'a', text: 'leyó', note: '*Leyó* is the *indefinido*. With *mientras*, two things going on at once take the *imperfecto*.' },
          { id: 'b', text: 'leía', note: '*Leía* is the *imperfecto*: what was going on at the same time as *miraba*. It needs the accent on the *í*.' },
          { id: 'c', text: 'lee', note: '*Lee* is the present.' },
          { id: 'd', text: 'leia', note: 'Without the accent, the *i* and *a* would run together: the *imperfecto* is *leía*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: 'Mientras Diego ___ la guía, yo miraba las ventanas de colores. (leer)',
        promptEn: 'While Diego was reading the guidebook, I was looking at the coloured windows.',
        accept: ['leía'],
      },
      match: ['leía'],
    },
    {
      id: 'subir',
      kind: 'meaning',
      word: 'subir',
      gloss: 'to go up, to climb',
      pre: {
        prompt: '«Tuvo que subir tres pisos por las escaleras.» ¿Qué significa «subir»?',
        promptEn: '“He had to subir three floors by the stairs.” What does “subir” mean?',
        options: [
          { id: 'a', text: 'to go down', note: '“To go down” is *bajar*: the opposite.' },
          { id: 'b', text: 'to go up', note: '*Subir* is to go up: stairs, a mountain, or onto a bus or train.' },
          { id: 'c', text: 'to carry', note: '“To carry” is *llevar*.' },
          { id: 'd', text: 'to rest', note: '“To rest” is *descansar*.' },
        ],
        correctOptionId: 'b',
      },
      post: {
        prompt: '¿Cómo se dice «to go up» (the stairs) en español?',
        promptEn: 'How do you say “to go up” (the stairs) in Spanish? (the infinitive)',
        accept: ['subir'],
        traps: { bajar: '*Bajar* is the opposite: to go down.' },
      },
      match: ['subir'],
    },
    {
      id: 'ir-cond',
      kind: 'form',
      verb: 'ir',
      person: 'él/ella',
      tense: 'conditional',
      forms: { yo: 'iría', tú: 'irías', 'él/ella': 'iría', nosotros: 'iríamos', 'ellos/ellas': 'irían' },
      wrongForms: {
        fuera: 'imperfect subjunctive. That goes in the *si* half; the result takes the conditional',
        irá: 'future. After *si viviera*, the result is the conditional',
      },
      pre: {
        prompt: 'Diego dijo que, si viviera en Toledo, ___ a ese museo todas las semanas.',
        promptEn: 'Diego said that if he lived in Toledo, he would go to that museum every week. (ir = to go)',
        options: [
          { id: 'a', text: 'fuera', note: '*Fuera* is the imperfect subjunctive, for the *si* half. The result takes the conditional.' },
          { id: 'b', text: 'irá', note: '*Irá* is the future: “will go”. After *si viviera*, it’s the conditional.' },
          { id: 'c', text: 'iría', note: '*Iría* is the conditional of *ir*: “would go”. It’s regular, built on the infinitive: *ir* + *-ía*.' },
          { id: 'd', text: 'iba', note: '*Iba* is the *imperfecto*: “was going” or “used to go”.' },
        ],
        correctOptionId: 'c',
      },
      post: {
        prompt: 'Diego dijo que, si viviera en Toledo, ___ a ese museo todas las semanas. (ir)',
        promptEn: 'Diego said that if he lived in Toledo, he would go to that museum every week.',
        accept: ['iría'],
      },
      match: ['iría'],
    },
  ],
};

export const travelTexts: Text[] = [
  viajeAeropuertoA2,
  viajeAeropuertoB1,
  viajeMetroA2,
  viajeMetroB1,
  viajeToledoA2,
  viajeToledoB1,
];
