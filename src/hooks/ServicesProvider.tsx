import { useState, type ReactNode } from 'react';
import { createServices, type Services } from '../container';
import { db } from '../db/client';
import { ServicesContext } from './services';

type Props = { children: ReactNode; services?: Services };

/** `services` lets tests pass fakes instead of the real container. */
export function ServicesProvider({ children, services }: Props) {
  const [value] = useState(() => services ?? createServices(db));
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}
