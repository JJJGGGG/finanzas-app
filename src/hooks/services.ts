import { createContext, useContext } from 'react';
import type { Services } from '../container';

/** Features import from this file, not from ServicesProvider, to avoid a container → feature → provider → container cycle. */
export const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside ServicesProvider');
  return services;
}
