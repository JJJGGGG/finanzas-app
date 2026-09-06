import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true, 
      refetchInterval: 1000,
      staleTime: 0,
    },
  },
});

type TanstackQueryClientProviderProps = {
  children: ReactNode
}

export default function TanstackQueryClientProvider({children}: TanstackQueryClientProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}