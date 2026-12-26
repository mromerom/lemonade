import type { Text } from '../../../types';
import { andres } from './andres';
import { andresA2 } from './andresA2';
import { mercado } from './mercado';
import { mercadoB1 } from './mercadoB1';
import { travelTexts } from './travel';

/** The Spanish readings, in the order the library lists them. */
export const texts: Text[] = [mercado, andresA2, mercadoB1, andres, ...travelTexts];
