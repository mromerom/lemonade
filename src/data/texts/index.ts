import type { Text } from '../../types';
import { andres } from './andres';
import { andresA2 } from './andresA2';
import { mercado } from './mercado';
import { mercadoB1 } from './mercadoB1';
import { travelTexts } from './travel';

export const texts: Text[] = [mercado, andresA2, mercadoB1, andres, ...travelTexts];

export function getText(id: string): Text | undefined {
  return texts.find((t) => t.id === id);
}
